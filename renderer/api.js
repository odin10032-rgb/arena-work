/**
 * CyberLearn — Adaptateur d'API unifié du renderer.
 * - Mode Electron : utilise window.CyberAPI (preload, IPC sécurisé).
 * - Mode web local : parle au serveur Node (server.js) en HTTP + SSE.
 * L'application (app.js) ne dépend que de cette interface.
 */
"use strict";

(function () {
  if (window.CyberAPI && window.CyberAPI.mode === "electron") {
    window.CyberAPI_READY = Promise.resolve(window.CyberAPI);
    return;
  }

  const base = ""; // même origine que la page

  async function jget(path) {
    const r = await fetch(base + path, { cache: "no-store" });
    if (!r.ok) throw new Error(`HTTP ${r.status} sur ${path}`);
    return r.json();
  }
  async function jpost(path, body, method = "POST") {
    const r = await fetch(base + path, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!r.ok) throw new Error(`HTTP ${r.status} sur ${path}`);
    return r.json();
  }

  const api = {
    mode: "web",
    getSystemInfo: () => jget("/api/system"),
    scanSoftware: () => jget("/api/software"),
    runCheck: (check) => jpost("/api/check", { check }),
    loadProgress: () => jget("/api/progress"),
    saveProgress: (data) => jpost("/api/progress", data, "PUT"),
    resetProgress: () => jpost("/api/progress/reset", {}),

    /** Installation en flux (SSE) : onLog(chunk) en direct, promesse = résultat final. */
    installTools(toolIds, onLog) {
      return new Promise((resolve) => {
        const qs = encodeURIComponent((toolIds || []).join(","));
        const es = new EventSource(`${base}/api/install/stream?tools=${qs}`);
        const cleanup = () => { try { es.close(); } catch (_) {} };
        es.addEventListener("msg", (ev) => {
          let msg;
          try { msg = JSON.parse(ev.data); } catch (_) { return; }
          if (msg.type === "log") {
            if (onLog) onLog(msg.data);
          } else if (msg.type === "done") {
            cleanup();
            resolve(msg.result || { ok: false });
          }
        });
        es.onerror = () => { cleanup(); resolve({ ok: false, error: "Connexion au flux d'installation interrompue." }); };
      });
    },

    async buildInstallCommand(toolIds) {
      const { SOFTWARE } = window.SOFTWARE_CATALOGUE ? { SOFTWARE: window.SOFTWARE_CATALOGUE } : { SOFTWARE: [] };
      const pkgs = [];
      for (const id of toolIds || []) {
        const t = (SOFTWARE || []).find((s) => s.id === id);
        if (t && t.apt && t.apt.length) pkgs.push(...t.apt);
      }
      return `sudo apt-get update && sudo apt-get install -y --no-install-recommends ${[...new Set(pkgs)].join(" ")}`;
    },

    terminal: {
      _es: null,
      start(onData, onExit) {
        jpost("/api/terminal/start", {}).catch(() => {});
        if (this._es) { try { this._es.close(); } catch (_) {} }
        const es = new EventSource(`${base}/api/terminal/stream`);
        this._es = es;
        es.addEventListener("data", (ev) => {
          try { onData(JSON.parse(ev.data)); } catch (_) {}
        });
        es.onerror = () => { /* EventSource réessaie automatiquement */ };
      },
      write(data) { jpost("/api/terminal/input", { data }).catch(() => {}); },
      resize(cols, rows) { jpost("/api/terminal/resize", { cols, rows }).catch(() => {}); },
      stop() { if (this._es) { try { this._es.close(); } catch (_) {} this._es = null; } },
    },

    openExternal(url) { if (/^https?:\/\//.test(url)) window.open(url, "_blank"); },
  };

  window.CyberAPI_READY = Promise.resolve(api);
  window.CyberAPI = api;
})();
