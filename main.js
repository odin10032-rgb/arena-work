/**
 * CyberLearn — Processus principal Electron.
 *
 * Fenêtre de bureau avec :
 *  - un vrai terminal PTY (lib/pty-bridge.py, stdlib Python ; node-pty utilisé
 *    s'il est disponible pour l'environnement courant)
 *  - détection des logiciels (dpkg/which) et installation apt avec élévation
 *    (pkexec graphique, sinon sudo dans le terminal — le mot de passe n'est
 *    jamais transmis à l'application)
 *  - progression sauvegardée dans le dossier utilisateur de l'app
 *
 * Sécurité Electron : contextIsolation activé, sandbox activé, aucun accès
 * Node dans le renderer (uniquement window.CyberAPI via preload).
 */
"use strict";

const { app, BrowserWindow, ipcMain, shell } = require("electron");
const path = require("path");
const services = require("./lib/services");

let mainWindow = null;
let terminal = null;

// Tentative d'utiliser node-pty natif s'il a pu être compilé pour Electron ;
// sinon, le pont Python (aucune compilation requise) prend le relais.
let nodePty = null;
try {
  nodePty = require("node-pty");
} catch (_) {
  nodePty = null;
}

class NativeTerminal {
  constructor(onData, onExit) {
    this.onData = onData;
    this.onExit = onExit;
    this.pty = null;
  }
  start(cwd) {
    const shellBin = process.env.SHELL || "/bin/bash";
    this.pty = nodePty.spawn(shellBin, ["-l"], {
      name: "xterm-256color",
      cwd: cwd || require("os").homedir(),
      env: { ...process.env, TERM: "xterm-256color" },
    });
    this.pty.onData((d) => this.onData(d));
    this.pty.onExit(({ exitCode }) => { this.pty = null; if (this.onExit) this.onExit(exitCode); });
  }
  write(data) { if (this.pty) this.pty.write(data); }
  resize(cols, rows) { if (this.pty) { try { this.pty.resize(cols, rows); } catch (_) {} } }
  stop() { if (this.pty) { try { this.pty.kill(); } catch (_) {} this.pty = null; } }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 640,
    backgroundColor: "#0b1220",
    title: "CyberLearn — Apprendre la cybersécurité sous Linux",
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  });

  mainWindow.loadFile(path.join(__dirname, "renderer", "index.html"));

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) { shell.openExternal(url); return { action: "deny" }; }
    return { action: "allow" };
  });

  if (process.env.CYBERLEARN_DEVTOOLS === "1") mainWindow.webContents.openDevTools();

  // Terminal : un seul lequel, créé à la demande du renderer.
  const sendData = (data) => {
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send("terminal:data", data);
  };
  const sendExit = (code) => {
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send("terminal:exit", code);
  };
  terminal = nodePty ? new NativeTerminal(sendData, sendExit) : new services.TerminalSession(sendData, sendExit);

  mainWindow.on("closed", () => {
    try { terminal.stop(); } catch (_) {}
    terminal = null;
    mainWindow = null;
  });
}

function registerIpc() {
  ipcMain.handle("system:info", () => services.getSystemInfo());

  ipcMain.handle("software:scan", () => services.scanSoftware());

  ipcMain.handle("software:terminal-command", (_e, toolIds) =>
    services.buildTerminalInstallCommand(Array.isArray(toolIds) ? toolIds : []));

  ipcMain.handle("software:install", async (event, toolIds) => {
    const onLog = (chunk) => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        event.sender.send("install:log", chunk);
      }
    };
    try {
      const res = await services.installTools(Array.isArray(toolIds) ? toolIds : [], onLog);
      const scan = await services.scanSoftware();
      return { ok: Boolean(res.ok), needsTerminal: Boolean(res.needsTerminal), command: res.command || null, packages: res.packages || [], scan };
    } catch (err) {
      onLog(`Erreur : ${err.message}\n`);
      return { ok: false, error: err.message, scan: await services.scanSoftware() };
    }
  });

  ipcMain.handle("check:run", (_e, check) => services.runCheck(check || {}));

  ipcMain.handle("progress:load", () => services.loadProgress());
  ipcMain.handle("progress:save", (_e, data) => services.saveProgress(data || {}));
  ipcMain.handle("progress:reset", () => services.resetProgress());

  ipcMain.on("terminal:start", () => {
    if (terminal) terminal.start(require("os").homedir());
  });
  ipcMain.on("terminal:input", (_e, data) => { if (terminal) terminal.write(String(data)); });
  ipcMain.on("terminal:resize", (_e, cols, rows) => {
    if (terminal) terminal.resize(Math.max(20, cols | 0), Math.max(5, rows | 0));
  });
  ipcMain.on("terminal:stop", () => { if (terminal) terminal.stop(); });
}

// Instance unique : les demandes d'ouverture ultérieures focalisent la fenêtre.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow) { if (mainWindow.isMinimized()) mainWindow.restore(); mainWindow.focus(); }
  });

  app.whenReady().then(() => {
    registerIpc();
    createWindow();
    app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });
}
