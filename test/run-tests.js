/**
 * CyberLearn — Tests non interactifs.
 * Usage : npm test
 * Valide : structure du curriculum, graphe de prérequis, services
 * (détection, checks, progression) et le pont PTY réel.
 */
"use strict";

process.env.CYBERLEARN_HOME = require("path").join(require("os").tmpdir(), "cyberlearn-test-" + Date.now());

const assert = require("assert");
const { spawn } = require("child_process");
const path = require("path");

let passed = 0;
function ok(name, cond) {
  assert(cond, `ÉCHEC : ${name}`);
  passed++;
  console.log(`  ✓ ${name}`);
}

(async function main() {
  console.log("== Curriculum ==");
  const CL = require("../lib/curriculum");
  const stats = CL.stats();
  console.log("   ", stats);
  ok("au moins 8 modules", stats.modules >= 8);
  ok("au moins 30 leçons", stats.lessons >= 30);
  ok("au moins 120 étapes", stats.steps >= 120);
  ok("au moins 80 vérifications automatiques", stats.checks >= 80);
  ok("des quiz présents", stats.quizzes >= 15);
  const problems = CL.validatePrereqs();
  ok("graphe de prérequis valide (" + (problems[0] || "aucun problème") + ")", problems.length === 0);
  const ids = new Set(CL.flattenLessons().map((f) => f.lesson.id));
  ok("identifiants de leçons uniques", ids.size === CL.flattenLessons().length);
  for (const need of ["l00", "l51", "l100"]) ok(`leçon ${need} présente`, ids.has(need));

  console.log("== Catalogue logiciels ==");
  const { SOFTWARE, byId } = require("../lib/software");
  ok("catalogue non vide (" + SOFTWARE.length + " outils)", SOFTWARE.length >= 25);
  const swIds = new Set();
  for (const s of SOFTWARE) { assert(!swIds.has(s.id), "doublon " + s.id); swIds.add(s.id); }
  ok("identifiants logiciels uniques", true);
  // Chaque leçon qui exige un logiciel le trouve dans le catalogue
  let missingReq = [];
  for (const f of CL.flattenLessons()) {
    for (const r of f.lesson.requires || []) if (!byId(r)) missingReq.push(`${f.lesson.id}:${r}`);
  }
  ok("tous les 'requires' existent dans le catalogue" + (missingReq.length ? " — manquants: " + missingReq.join(",") : ""), missingReq.length === 0);

  console.log("== Services système ==");
  const services = require("../lib/services");
  const info = await services.getSystemInfo();
  ok("getSystemInfo retourne un utilisateur", typeof info.user === "string" && info.user.length > 0);
  ok("plateforme linux", info.platform === "linux");
  const scan = await services.scanSoftware();
  ok("scanSoftware couvre tout le catalogue", Object.keys(scan).length === SOFTWARE.length);
  ok("détection curl cohérente (binaire ou apt)", scan.curl && typeof scan.curl.installed === "boolean");
  const curlTool = await services.detectTool(byId("curl"));
  ok("detectTool(curl) fonctionne", typeof curlTool.installed === "boolean");

  console.log("== Checks pédagogiques ==");
  const c1 = await services.runCheck({ cmd: "echo bonjour-lab", expectContains: "bonjour" });
  ok("check positif passe", c1.ok === true);
  const c2 = await services.runCheck({ cmd: "echo autre-chose", expectContains: "bonjour" });
  ok("check négatif échoue proprement", c2.ok === false);
  const c3 = await services.runCheck({ cmd: "exit 3" });
  ok("check sur code de sortie non nul", c3.ok === false);

  console.log("== Progression ==");
  let p = services.loadProgress();
  ok("progression initiale vide", Object.keys(p.doneSteps).length === 0);
  p.doneSteps["l00:0"] = true; p.xp = 42;
  services.saveProgress(p);
  const p2 = services.loadProgress();
  ok("progression sauvegardée/rechargée", p2.doneSteps["l00:0"] === true && p2.xp === 42);
  services.resetProgress();
  const p3 = services.loadProgress();
  ok("progression réinitialisable", Object.keys(p3.doneSteps).length === 0);

  console.log("== Pont PTY (terminal réel) ==");
  await new Promise((resolve, reject) => {
    const bridge = path.join(__dirname, "..", "lib", "pty-bridge.py");
    const proc = spawn("python3", [bridge, require("os").homedir()], { env: { ...process.env, SHELL: "/bin/bash" } });
    let out = "";
    const timer = setTimeout(() => { proc.kill("SIGKILL"); reject(new Error("timeout PTY — sortie: " + out)); }, 15000);
    proc.stdout.on("data", (d) => {
      out += d.toString();
      // La sortie du PTY voyage en Base64 : on décode pour vérifier.
      let decoded = "";
      for (const line of out.split("\n")) {
        try { const m = JSON.parse(line); if (m.type === "data") decoded += Buffer.from(m.data, "base64").toString("utf8"); } catch (_) {}
      }
      if (decoded.includes("PTY-TEST-OK") && out.includes('"ready"')) {
        clearTimeout(timer);
        proc.kill("SIGTERM");
        console.log("  ✓ PTY : shell lancé, commande exécutée, sortie reçue");
        passed++;
        resolve();
      }
    });
    proc.on("error", (e) => { clearTimeout(timer); reject(e); });
    setTimeout(() => {
      proc.stdin.write(JSON.stringify({ type: "input", data: "echo PTY-TEST-OK\n" }) + "\n");
    }, 800);
  });

  console.log(`\n🎉 ${passed} tests réussis.`);
})().catch((e) => {
  console.error("\n" + e.stack);
  process.exit(1);
});
