/**
 * CyberLearn — Pont sécurisé entre le renderer et le processus principal.
 * Expose window.CyberAPI (aucun accès Node au renderer).
 */
"use strict";

const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("CyberAPI", {
  mode: "electron",

  getSystemInfo: () => ipcRenderer.invoke("system:info"),
  scanSoftware: () => ipcRenderer.invoke("software:scan"),
  runCheck: (check) => ipcRenderer.invoke("check:run", check),

  /** Installe les outils ; onLog reçoit la sortie en direct. Retourne la promesse du résultat. */
  installTools(toolIds, onLog) {
    const handler = (_e, chunk) => { if (onLog) onLog(chunk); };
    ipcRenderer.on("install:log", handler);
    return ipcRenderer.invoke("software:install", toolIds)
      .finally(() => ipcRenderer.removeListener("install:log", handler));
  },
  buildInstallCommand: (toolIds) => ipcRenderer.invoke("software:terminal-command", toolIds),

  loadProgress: () => ipcRenderer.invoke("progress:load"),
  saveProgress: (data) => ipcRenderer.invoke("progress:save", data),
  resetProgress: () => ipcRenderer.invoke("progress:reset"),

  terminal: {
    start(onData, onExit) {
      this._data = (_e, d) => onData(d);
      this._exit = (_e, c) => onExit && onExit(c);
      ipcRenderer.on("terminal:data", this._data);
      ipcRenderer.on("terminal:exit", this._exit);
      ipcRenderer.send("terminal:start");
    },
    write(data) { ipcRenderer.send("terminal:input", data); },
    resize(cols, rows) { ipcRenderer.send("terminal:resize", cols, rows); },
    stop() {
      ipcRenderer.send("terminal:stop");
      if (this._data) ipcRenderer.removeListener("terminal:data", this._data);
      if (this._exit) ipcRenderer.removeListener("terminal:exit", this._exit);
    },
  },

  openExternal(url) {
    if (/^https?:\/\//.test(url)) window.open(url, "_blank");
  },
});
