/**
 * CyberLearn — Services système partagés (Electron main & serveur web local).
 *
 * Responsabilités :
 *  - Informations système (distribution, shell, sudo/pkexec disponibles…)
 *  - Détection des logiciels installés (dpkg + which)
 *  - Installation de paquets Debian/Ubuntu avec élévation de privilèges :
 *      root direct > pkexec (agent graphique) > sudo (via le terminal PTY)
 *  - Exécution des vérifications pédagogiques (checks des étapes)
 *  - Sauvegarde/chargement de la progression (JSON dans ~/.cyberlearn/)
 *  - Gestion du terminal PTY via lib/pty-bridge.py (stdlib Python)
 */
"use strict";

const { execFile, spawn, exec } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");
const readline = require("readline");
const { SOFTWARE, byId } = require("./software");

const DATA_DIR = process.env.CYBERLEARN_HOME || path.join(os.homedir(), ".cyberlearn");
const PROGRESS_FILE = path.join(DATA_DIR, "progress.json");

function ensureDataDir() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function execFileP(cmd, args, opts = {}) {
  return new Promise((resolve) => {
    execFile(cmd, args, { timeout: opts.timeout || 20000, maxBuffer: 4 * 1024 * 1024, cwd: opts.cwd, env: opts.env },
      (err, stdout, stderr) => {
        resolve({
          ok: !err,
          code: err ? (typeof err.code === "number" ? err.code : 1) : 0,
          stdout: String(stdout || ""),
          stderr: String(stderr || ""),
        });
      });
  });
}

function which(binary) {
  return execFileP("which", [binary]).then((r) => (r.ok ? r.stdout.trim().split("\n")[0] : null));
}

/** ----- Informations système ----- */
async function getSystemInfo() {
  let osRelease = {};
  try {
    const txt = fs.readFileSync("/etc/os-release", "utf8");
    for (const line of txt.split("\n")) {
      const m = line.match(/^([A-Z_]+)=\"?(.*?)\"?$/);
      if (m) osRelease[m[1]] = m[2];
    }
  } catch (_) { /* os-release illisible : on continue avec des valeurs par défaut */ }

  const [sudoPath, pkexecPath, aptPath, pythonPath, dpkgPath] = await Promise.all([
    which("sudo"), which("pkexec"), which("apt-get"), which("python3"), which("dpkg"),
  ]);

  return {
    distro: osRelease.PRETTY_NAME || "Linux",
    distroId: osRelease.ID || "unknown",
    kernel: os.release(),
    arch: os.arch(),
    user: os.userInfo().username,
    home: os.homedir(),
    shell: process.env.SHELL || "/bin/bash",
    uid: typeof process.getuid === "function" ? process.getuid() : -1,
    isRoot: typeof process.getuid === "function" ? process.getuid() === 0 : false,
    hasSudo: Boolean(sudoPath),
    hasPkexec: Boolean(pkexecPath),
    hasApt: Boolean(aptPath),
    hasDpkg: Boolean(dpkgPath),
    python3: pythonPath,
    dataDir: DATA_DIR,
    platform: process.platform,
  };
}

/** ----- Détection de logiciels ----- */
async function detectTool(entry) {
  const checks = [];
  // 1) Paquet dpkg installé ?
  let aptInstalled = false;
  if (entry.apt && entry.apt.length) {
    const r = await execFileP("dpkg-query", ["-W", "-f=${db:Status-abbrev}", entry.apt[0]]);
    aptInstalled = r.ok && r.stdout.trim().startsWith("ii");
    checks.push(`dpkg ${entry.apt[0]}: ${aptInstalled ? "installé" : "absent"}`);
  }
  // 2) Au moins un binaire trouvé dans le PATH ?
  let foundBinary = null;
  for (const bin of entry.binaries || []) {
    const p = await which(bin);
    if (p) { foundBinary = bin; checks.push(`binaire ${bin}: ${p}`); break; }
  }
  if (!aptInstalled && !foundBinary && entry.binaries && entry.binaries.length) {
    checks.push(`binaire ${entry.binaries[0]}: introuvable`);
  }
  return {
    id: entry.id,
    installed: Boolean(aptInstalled || foundBinary),
    viaApt: aptInstalled,
    viaBinary: foundBinary,
    detail: checks.join(" · "),
  };
}

async function scanSoftware() {
  const results = await Promise.all(SOFTWARE.map((e) => detectTool(e)));
  const map = {};
  for (const r of results) map[r.id] = r;
  return map;
}

/** ----- Installation avec élévation ----- */
/**
 * Installe les paquets apt des outils demandés.
 * Stratégie d'élévation (dans l'ordre) :
 *   1. déjà root → apt-get direct
 *   2. pkexec présent → fenêtre d'authentification graphique (environnement de bureau)
 *   3. sinon → retourne { needsTerminal: true } : l'UI lancera la commande
 *      dans le terminal PTY avec sudo (l'utilisateur saisit son mot de passe
 *      directement dans le terminal, jamais transmis à l'application).
 * @param {string[]} toolIds
 * @param {(chunk:string)=>void} onLog
 */
async function installTools(toolIds, onLog) {
  const log = (s) => { try { onLog(String(s)); } catch (_) {} };
  const packages = [];
  for (const id of toolIds) {
    const t = byId(id);
    if (t && t.apt && t.apt.length) packages.push(...t.apt);
    else if (t) log(`ℹ ${t.name} : pas de paquet apt, installation manuelle (voir la fiche).\n`);
  }
  let uniq = [...new Set(packages)];
  if (!uniq.length) return { ok: true, installed: [], skipped: true };

  // Robustesse : ne demander à apt que les paquets réellement présents dans
  // les dépôts configurés (un paquet absent ferait échouer tout le lot).
  const availChecks = await Promise.all(uniq.map((p) => execFileP("apt-cache", ["show", p], { timeout: 15000 })));
  const unavailable = uniq.filter((_, i) => !availChecks[i].ok);
  if (unavailable.length) {
    log(`⚠️ Paquets introuvables dans vos dépôts actuels (ignorés, installez-les manuellement si besoin) : ${unavailable.join(", ")}\n`);
    uniq = uniq.filter((p) => !unavailable.includes(p));
  }
  if (!uniq.length) return { ok: false, error: "Aucun paquet disponible dans vos dépôts apt pour ces outils.", packages: [] };

  const info = await getSystemInfo();
  if (!info.hasApt) throw new Error("apt-get introuvable : cette application cible Debian/Ubuntu.");

  const aptArgs = ["install", "-y", "--no-install-recommends", ...uniq];
  const runStreaming = (cmd, args) => new Promise((resolve) => {
    log(`$ ${cmd} ${args.join(" ")}\n`);
    const child = spawn(cmd, args, { env: { ...process.env, DEBIAN_FRONTEND: "noninteractive" } });
    child.stdout.on("data", (d) => log(d.toString()));
    child.stderr.on("data", (d) => log(d.toString()));
    child.on("error", (e) => { log(`Erreur de lancement : ${e.message}\n`); resolve(1); });
    child.on("close", (code) => resolve(code == null ? 1 : code));
  });

  let code;
  if (info.isRoot) {
    log("Session root détectée : installation directe.\n");
    code = await runStreaming("apt-get", ["update"]);
    if (code === 0) code = await runStreaming("apt-get", aptArgs);
  } else if (info.hasPkexec) {
    log("Demande d'autorisation administrateur via pkexec (fenêtre d'authentification)…\n");
    code = await runStreaming("pkexec", ["apt-get", "install", "-y", "--no-install-recommends", ...uniq]);
    if (code === 126 || code === 127) {
      log("Authentification refusée/annulée. Réessayez ou installez depuis le terminal avec sudo.\n");
    }
  } else if (info.hasSudo) {
    const command = `sudo apt-get update && sudo apt-get install -y --no-install-recommends ${uniq.join(" ")}`;
    log("REC_TERMINAL:" + command + "\n");
    return { ok: false, needsTerminal: true, command, packages: uniq };
  } else {
    throw new Error("Ni root, ni pkexec, ni sudo : impossible d'installer. Connectez-vous avec un compte administrateur.");
  }

  const scan = await scanSoftware();
  const stillMissing = toolIds.filter((id) => byId(id) && byId(id).apt.length && !(scan[id] && scan[id].installed));
  return { ok: code === 0 && stillMissing.length === 0, code, packages: uniq, stillMissing };
}

/** Commande shell prête à coller dans le terminal (repli sudo). */
async function buildTerminalInstallCommand(toolIds) {
  const packages = [];
  for (const id of toolIds) {
    const t = byId(id);
    if (t && t.apt.length) packages.push(...t.apt);
  }
  const uniq = [...new Set(packages)];
  return `sudo apt-get update && sudo apt-get install -y --no-install-recommends ${uniq.join(" ")}`;
}

/** ----- Vérifications pédagogiques ----- */
/**
 * check = { cmd, expectContains?, expectNotContains?, timeout? }
 * Exécuté via bash -c, ~ et $HOME développés, cwd = dossier de l'utilisateur.
 */
function runCheck(check) {
  return new Promise((resolve) => {
    if (!check || !check.cmd) return resolve({ ok: false, output: "Vérification mal définie." });
    exec(check.cmd, {
      timeout: (check.timeout || 20) * 1000,
      maxBuffer: 2 * 1024 * 1024,
      cwd: os.homedir(),
      env: { ...process.env, HOME: os.homedir() },
      shell: "/bin/bash",
    }, (err, stdout, stderr) => {
      const out = String(stdout || "");
      let ok = !err;
      if (check.expectContains && !out.includes(check.expectContains)) ok = false;
      if (check.expectNotContains && out.includes(check.expectNotContains)) ok = false;
      resolve({ ok, output: (out + String(stderr || "")).trim().slice(0, 4000), code: err ? 1 : 0 });
    });
  });
}

async function runShellCommand(cmd, timeoutSec = 60) {
  return new Promise((resolve) => {
    exec(cmd, { timeout: timeoutSec * 1000, maxBuffer: 4 * 1024 * 1024, cwd: os.homedir(), env: { ...process.env }, shell: "/bin/bash" },
      (err, stdout, stderr) => resolve({ ok: !err, stdout: String(stdout || ""), stderr: String(stderr || "") }));
  });
}

/** ----- Progression ----- */
function loadProgress() {
  ensureDataDir();
  try {
    const raw = fs.readFileSync(PROGRESS_FILE, "utf8");
    return JSON.parse(raw);
  } catch (_) {
    return { doneSteps: {}, doneLessons: {}, quizScore: {}, xp: 0, startedAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  }
}

function saveProgress(data) {
  ensureDataDir();
  const clean = {
    doneSteps: data.doneSteps || {},
    doneLessons: data.doneLessons || {},
    quizScore: data.quizScore || {},
    xp: data.xp || 0,
    startedAt: data.startedAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  const tmp = PROGRESS_FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(clean, null, 2), "utf8");
  fs.renameSync(tmp, PROGRESS_FILE);
  return clean;
}

function resetProgress() {
  try { fs.unlinkSync(PROGRESS_FILE); } catch (_) {}
  return loadProgress();
}

/** ----- Terminal PTY (pont Python) ----- */
class TerminalSession {
  constructor(onData, onExit) {
    this.onData = onData;
    this.onExit = onExit;
    this.proc = null;
    this.rl = null;
  }

  start(cwd) {
    if (this.proc) return;
    const bridge = path.join(__dirname, "pty-bridge.py");
    const shell = process.env.SHELL || "/bin/bash";
    this.proc = spawn("python3", [bridge, cwd || os.homedir()], {
      env: { ...process.env, SHELL: shell },
      stdio: ["pipe", "pipe", "pipe"],
    });
    this.rl = readline.createInterface({ input: this.proc.stdout });
    this.rl.on("line", (line) => {
      let msg;
      try { msg = JSON.parse(line); } catch (_) { return; }
      if (msg.type === "data") {
        const buf = Buffer.from(msg.data, "base64");
        this.onData(buf.toString("utf8"));
      } else if (msg.type === "exit") {
        this.proc = null;
        if (this.onExit) this.onExit(msg.code);
      } else if (msg.type === "error") {
        this.onData(`\r\n[CyberLearn] Erreur du terminal : ${msg.message}\r\n`);
      }
    });
    this.proc.stderr.on("data", (d) => this.onData(d.toString("utf8")));
    this.proc.on("error", (e) => {
      this.onData(`\r\n[CyberLearn] Impossible de lancer le terminal : ${e.message}\r\n` +
        "[CyberLearn] python3 est requis (sudo apt-get install python3).\r\n");
    });
    this.proc.on("close", () => { this.proc = null; });
  }

  write(data) {
    if (this.proc && this.proc.stdin.writable) {
      this.proc.stdin.write(JSON.stringify({ type: "input", data }) + "\n");
    }
  }

  resize(cols, rows) {
    if (this.proc && this.proc.stdin.writable) {
      this.proc.stdin.write(JSON.stringify({ type: "resize", cols, rows }) + "\n");
    }
  }

  stop() {
    if (this.proc) {
      try { this.proc.stdin.write(JSON.stringify({ type: "exit" }) + "\n"); } catch (_) {}
      setTimeout(() => { try { this.proc && this.proc.kill("SIGTERM"); } catch (_) {} }, 400);
      this.proc = null;
    }
  }
}

module.exports = {
  DATA_DIR, PROGRESS_FILE,
  getSystemInfo, detectTool, scanSoftware, byId,
  installTools, buildTerminalInstallCommand,
  runCheck, runShellCommand,
  loadProgress, saveProgress, resetProgress,
  TerminalSession, ensureDataDir,
};
