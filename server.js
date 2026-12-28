/**
 * CyberLearn — Serveur web local (mode navigateur, zéro dépendance).
 *
 * Sert exactement la même interface que l'app Electron (renderer/) :
 *  - terminal PTY réel via SSE (sortie) + POST (entrée/redimensionnement)
 *  - API logiciels (détection dpkg/which, installation pkexec/sudo-terminal)
 *  - vérifications pédagogiques, progression persistée (~/.cyberlearn)
 *
 * Usage :  node server.js            (port 4173 par défaut, PORT/HOST réglables)
 * ⚠ Le terminal donne un shell à qui accède au serveur : ne l'exposer que
 *   sur votre machine (défaut 0.0.0.0 pour la prévisualisation Arena ;
 *   en usage local, préférez HOST=127.0.0.1).
 */
"use strict";

const http = require("http");
const fs = require("fs");
const os = require("os");
const path = require("path");
const services = require("./lib/services");

const PORT = Number(process.env.PORT || 4173);
const HOST = process.env.HOST || "0.0.0.0";
const ROOT = __dirname;

// ---------------------------------------------------------------- terminal SSE
const termListeners = new Set();
let termBuffer = "";
let terminal = null;

function broadcastTerm(data) {
  termBuffer = (termBuffer + data).slice(-60000);
  const frame = `event: data\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of termListeners) { try { res.write(frame); } catch (_) {} }
}

function ensureTerminal() {
  if (terminal) return;
  terminal = new services.TerminalSession(broadcastTerm, (code) => {
    broadcastTerm(`\r\n[CyberLearn] Le shell s'est terminé (code ${code}). Cliquez « Redémarrer » dans le terminal.\r\n`);
    terminal = null;
  });
  terminal.start(os.homedir());
}

ensureTerminal();

// ---------------------------------------------------------------- helpers HTTP
const MIME = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon",
};

function sendJson(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, { "Content-Type": MIME[".json"], "Content-Length": Buffer.byteLength(body), "Cache-Control": "no-store" });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve) => {
    let data = "";
    req.on("data", (c) => { data += c; if (data.length > 2_000_000) req.destroy(); });
    req.on("end", () => {
      if (!data) return resolve({});
      try { resolve(JSON.parse(data)); } catch (_) { resolve({}); }
    });
  });
}

function serveStatic(res, urlPath) {
  // La page vit dans renderer/ : on redirige la racine vers /renderer/index.html
  // pour que les chemins relatifs de la page (styles.css, app.js, api.js,
  // ../lib/…, ../node_modules/…) se résolvent correctement — exactement comme
  // en mode Electron (file://). Servir la page à "/" casserait ces chemins.
  if (urlPath === "/" || urlPath === "/index.html") {
    res.writeHead(302, { Location: "/renderer/index.html" });
    return res.end();
  }
  let rel = null;
  if (urlPath === "/styles.css") rel = "renderer/styles.css";
  else if (urlPath === "/app.js") rel = "renderer/app.js";
  else if (urlPath === "/api.js") rel = "renderer/api.js";
  else if (urlPath.startsWith("/renderer/")) rel = urlPath.slice(1);
  else if (urlPath.startsWith("/lib/")) rel = urlPath.slice(1);
  else if (urlPath.startsWith("/node_modules/@xterm/")) rel = urlPath.slice(1);
  else if (urlPath === "/favicon.ico") { res.writeHead(204); return res.end(); }
  if (!rel) { res.writeHead(404); return res.end("404"); }

  const filePath = path.normalize(path.join(ROOT, rel));
  if (!filePath.startsWith(ROOT)) { res.writeHead(403); return res.end("403"); }
  fs.readFile(filePath, (err, buf) => {
    if (err) { res.writeHead(404); return res.end("404 — " + rel); }
    res.writeHead(200, { "Content-Type": MIME[path.extname(filePath)] || "application/octet-stream" });
    res.end(buf);
  });
}

let installRunning = false;

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const p = u.pathname;

  try {
    // ---------------- API ----------------
    if (p === "/api/system" && req.method === "GET") return sendJson(res, 200, await services.getSystemInfo());
    if (p === "/api/software" && req.method === "GET") return sendJson(res, 200, await services.scanSoftware());
    if (p === "/api/check" && req.method === "POST") { const b = await readBody(req); return sendJson(res, 200, await services.runCheck(b.check || {})); }
    if (p === "/api/progress" && req.method === "GET") return sendJson(res, 200, services.loadProgress());
    if (p === "/api/progress" && req.method === "PUT") { const b = await readBody(req); return sendJson(res, 200, services.saveProgress(b)); }
    if (p === "/api/progress/reset" && req.method === "POST") return sendJson(res, 200, services.resetProgress());

    if (p === "/api/terminal/start" && req.method === "POST") { ensureTerminal(); return sendJson(res, 200, { ok: true }); }
    if (p === "/api/terminal/input" && req.method === "POST") {
      const b = await readBody(req); ensureTerminal(); terminal.write(String(b.data || ""));
      return sendJson(res, 200, { ok: true });
    }
    if (p === "/api/terminal/resize" && req.method === "POST") {
      const b = await readBody(req); if (terminal) terminal.resize(Math.max(20, b.cols | 0), Math.max(5, b.rows | 0));
      return sendJson(res, 200, { ok: true });
    }
    if (p === "/api/terminal/stream" && req.method === "GET") {
      res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive" });
      termListeners.add(res);
      if (termBuffer) res.write(`event: data\ndata: ${JSON.stringify(termBuffer)}\n\n`);
      req.on("close", () => termListeners.delete(res));
      return;
    }

    if (p === "/api/install/stream" && req.method === "GET") {
      const tools = (u.searchParams.get("tools") || "").split(",").filter(Boolean);
      res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive" });
      const send = (obj) => { try { res.write(`event: msg\ndata: ${JSON.stringify(obj)}\n\n`); } catch (_) {} };
      if (installRunning) { send({ type: "log", data: "Une installation est déjà en cours.\n" }); send({ type: "done", result: { ok: false } }); return res.end(); }
      installRunning = true;
      req.on("close", () => { /* l'installation continue côté serveur */ });
      (async () => {
        try {
          const result = await services.installTools(tools, (chunk) => send({ type: "log", data: chunk }));
          const scan = await services.scanSoftware();
          send({ type: "done", result: { ok: Boolean(result.ok), needsTerminal: Boolean(result.needsTerminal), command: result.command || null, packages: result.packages || [], scan } });
        } catch (err) {
          send({ type: "log", data: `Erreur : ${err.message}\n` });
          send({ type: "done", result: { ok: false, error: err.message } });
        } finally { installRunning = false; res.end(); }
      })();
      return;
    }

    // ---------------- Statique ----------------
    if (req.method === "GET") return serveStatic(res, p);
    res.writeHead(404); res.end("404");
  } catch (err) {
    try { sendJson(res, 500, { error: err.message }); } catch (_) {}
  }
});

server.listen(PORT, HOST, async () => {
  const info = await services.getSystemInfo().catch(() => ({}));
  console.log(`\nCyberLearn (mode web) : http://${HOST}:${PORT}`);
  console.log(`Distribution détectée : ${info.distro || "?"} · Utilisateur : ${info.user || "?"} · sudo : ${info.hasSudo ? "oui" : "non"} · pkexec : ${info.hasPkexec ? "oui" : "non"}`);
  console.log(`Dossier de données : ${services.DATA_DIR}`);
  console.log("\nLaissez ce serveur tourner et ouvrez l'URL ci-dessus dans votre navigateur.");
});
