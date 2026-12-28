/**
 * Vérifie la présence des fichiers xterm.js requis par le renderer.
 * L'application référence directement ../node_modules/@xterm/... (valable en
 * Electron comme en mode serveur web local), donc aucune copie n'est requise :
 * ce script contrôle simplement que `npm install` a bien été exécuté.
 */
"use strict";

const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const required = [
  "node_modules/@xterm/xterm/lib/xterm.js",
  "node_modules/@xterm/xterm/css/xterm.css",
  "node_modules/@xterm/addon-fit/lib/addon-fit.js",
];

let missing = 0;
for (const rel of required) {
  const ok = fs.existsSync(path.join(root, rel));
  console.log(`${ok ? "✓" : "✗ MANQUANT"} ${rel}`);
  if (!ok) missing++;
}

if (missing) {
  console.error("\nExécutez `npm install` à la racine du projet.");
  process.exit(1);
}
console.log("\nBibliothèque terminal xterm.js : OK.");
