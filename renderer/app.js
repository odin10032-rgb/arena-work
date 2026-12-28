/**
 * CyberLearn — Application renderer.
 * Affiche le parcours (modules > chapitres > leçons > étapes), pilote le
 * terminal intégré (xterm.js + PTY réel), les vérifications automatiques,
 * la détection/installation de logiciels et la progression persistante.
 */
"use strict";

const CL = window.CYBER_CURRICULUM;
const SOFTWARE = window.SOFTWARE_CATALOGUE || [];
const FLAT = CL.flattenLessons();
const TOTAL_XP = CL.stats().xpTotal;

let API = null;
let progress = { doneSteps: {}, doneLessons: {}, quizScore: {}, xp: 0 };
let scanMap = {};
let sysInfo = null;
let currentLessonId = "l00";
let expandedModules = new Set([FLAT[0].module.id]);
let searchQuery = "";
let quizChoice = {};      // stepKey -> index choisi
let quizResult = {};      // stepKey -> true/false
let pendingInstallCommand = null;

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const stepKey = (lessonId, idx) => `${lessonId}:${idx}`;

function stepXP(step) {
  if (step.type === "theory") return 10;
  if (step.type === "quiz") return 15;
  return 15; // terminal / project
}
function isStepDone(lessonId, idx) { return Boolean(progress.doneSteps[stepKey(lessonId, idx)]); }
function isLessonDone(lesson) { return (lesson.steps || []).every((_, i) => isStepDone(lesson.id, i)); }
function computeXP() {
  let xp = 0;
  for (const f of FLAT) {
    (f.lesson.steps || []).forEach((s, i) => { if (isStepDone(f.lesson.id, i)) xp += stepXP(s); });
    if (isLessonDone(f.lesson)) xp += f.lesson.xp || 0;
  }
  return xp;
}
function saveProgress() {
  progress.xp = computeXP();
  API.saveProgress(progress).catch(() => {});
  updateHeaderStats();
}
function markStepDone(lessonId, idx) {
  progress.doneSteps[stepKey(lessonId, idx)] = true;
  const entry = CL.lessonById(lessonId);
  if (entry && isLessonDone(entry.lesson)) progress.doneLessons[lessonId] = true;
  saveProgress();
}
function toast(msg, ms = 3200) {
  const t = $("#toast");
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(t._timer);
  t._timer = setTimeout(() => { t.hidden = true; }, ms);
}

/* ============================ En-tête ============================ */
function updateHeaderStats() {
  const xp = computeXP();
  const pct = TOTAL_XP ? Math.round((xp / TOTAL_XP) * 100) : 0;
  $("#xpVal").textContent = `${xp} XP`;
  $("#progressPct").textContent = `${pct} %`;
  $("#progressFill").style.width = `${pct}%`;
  const missing = SOFTWARE.filter((s) => s.apt.length && scanMap[s.id] && !scanMap[s.id].installed).length;
  const badge = $("#softMissingBadge");
  badge.hidden = missing === 0;
  badge.textContent = String(missing);
  badge.title = missing ? `${missing} logiciel(s) à installer` : "";
}

/* ============================ Arborescence ============================ */
function renderTree() {
  const tree = $("#tree");
  const q = searchQuery.trim().toLowerCase();
  let html = "";
  for (const mod of CL.MODULES) {
    const lessons = [];
    for (const chap of mod.chapters) for (const l of chap.lessons) lessons.push({ chap, l });
    const visible = q ? lessons.filter(({ l }) => l.title.toLowerCase().includes(q)) : lessons;
    if (q && !visible.length) continue;
    const doneCount = (mod.chapters || []).flatMap((c) => c.lessons).filter(isLessonDone).length;
    const totalCount = (mod.chapters || []).flatMap((c) => c.lessons).length;
    const open = expandedModules.has(mod.id) || Boolean(q);
    html += `<div class="module">
      <button class="module-head" data-action="toggle-module" data-id="${mod.id}">
        <span>${mod.icon || "📘"}</span><span class="module-title">${esc(mod.title)}</span>
        <span class="module-meta">${doneCount}/${totalCount}</span>
      </button>`;
    if (open) {
      let lastChap = null;
      for (const { chap, l } of visible) {
        if (chap.id !== lastChap) { html += `<div class="chapter-title">${esc(chap.title)}</div>`; lastChap = chap.id; }
        const done = isLessonDone(l);
        html += `<button class="lesson-item ${l.id === currentLessonId ? "active" : ""}" data-action="open-lesson" data-id="${l.id}">
          <span class="lesson-check">${done ? "✅" : "○"}</span>
          <span>${esc(l.title)}</span><span class="lesson-min">${l.minutes || ""} min</span>
        </button>`;
      }
    }
    html += `</div>`;
  }
  tree.innerHTML = html || `<p class="muted" style="padding:8px">Aucune leçon ne correspond.</p>`;
}

/* ============================ Vue leçon ============================ */
function softwareBannerHTML(lesson) {
  const req = (lesson.requires || []).map((id) => SOFTWARE.find((s) => s.id === id)).filter(Boolean);
  if (!req.length) return "";
  const missing = req.filter((s) => scanMap[s.id] && !scanMap[s.id].installed);
  if (!missing.length && Object.keys(scanMap).length) {
    return `<div class="banner ok">✅ Tous les logiciels requis par cette leçon sont installés (${req.map((s) => esc(s.name)).join(", ")}).</div>`;
  }
  if (!Object.keys(scanMap).length) {
    return `<div class="banner">📦 Vérification des logiciels requis : <strong>${req.map((s) => esc(s.name)).join(", ")}</strong>…</div>`;
  }
  return `<div class="banner warn">📦 <strong>Logiciels à installer pour cette leçon :</strong> ${missing.map((s) => `<strong>${esc(s.name)}</strong>${s.apt.length ? "" : " (manuel)"}`).join(", ")}.
    <div class="row">
      <button class="btn btn-primary btn-mini" data-action="install-lesson" data-tools="${missing.map((s) => s.id).join(",")}">⬇ Installer maintenant (admin requis)</button>
      <button class="btn btn-mini" data-action="open-softwares">Voir le catalogue</button>
    </div></div>`;
}

function prereqBannerHTML(lesson) {
  const missing = (lesson.prereq || []).filter((p) => {
    const e = CL.lessonById(p);
    return e && !isLessonDone(e.lesson);
  });
  if (!missing.length) return "";
  const names = missing.map((p) => { const e = CL.lessonById(p); return e ? esc(e.lesson.title) : p; }).join(", ");
  return `<div class="banner warn">🧭 <strong>Prérequis non terminés :</strong> ${names}. Tu peux lire cette leçon, mais les étapes supposent ces acquis — termine-les d'abord pour profiter pleinement du parcours.</div>`;
}

function stepCardHTML(lesson, step, idx, unlocked) {
  const k = stepKey(lesson.id, idx);
  const done = isStepDone(lesson.id, idx);
  const locked = !unlocked && !done;
  const typeLabel = { theory: "📖 Théorie", terminal: "⌨️ Pratique terminal", quiz: "❓ Quiz", project: "🚀 Projet" }[step.type] || step.type;
  let inner = `<div class="step-body">${step.body || ""}</div>`;

  if (step.type === "terminal" || step.type === "project") {
    inner += `<div class="cmd-box"><pre>${esc(step.command || "")}</pre></div>
      <div class="cmd-actions">
        <button class="btn btn-mini" data-action="copy-cmd" data-step="${idx}" ${locked ? "disabled" : ""}>📋 Copier</button>
        <button class="btn btn-primary btn-mini" data-action="run-cmd" data-step="${idx}" ${locked ? "disabled" : ""}>▶ Exécuter dans le terminal</button>
        <button class="btn btn-mini" data-action="verify-step" data-step="${idx}" ${locked ? "disabled" : ""}>✔ Vérifier mon travail</button>
      </div>`;
    if (step.hint) inner += `<details class="hint"><summary>Aide / indice</summary><p>${esc(step.hint)}</p></details>`;
  }

  if (step.type === "quiz") {
    const choice = quizChoice[k];
    const result = quizResult[k];
    inner += `<p><strong>${esc(step.question)}</strong></p><div class="quiz-options">`;
    (step.options || []).forEach((opt, i) => {
      let cls = "quiz-opt";
      if (choice === i) cls += " selected";
      if (result === true && i === step.answer) cls += " correct";
      if (result === false && choice === i) cls += " wrong";
      inner += `<button class="${cls}" data-action="quiz-choose" data-step="${idx}" data-opt="${i}" ${locked ? "disabled" : ""}>${String.fromCharCode(65 + i)}. ${esc(opt)}</button>`;
    });
    inner += `</div>`;
    if (!done) inner += `<button class="btn btn-primary btn-mini" data-action="quiz-validate" data-step="${idx}" ${locked || choice === undefined ? "disabled" : ""}>Valider ma réponse</button>`;
    if (result === false) inner += `<div class="explain">❌ Pas encore. Réessaie après relecture — l'explication arrive avec la bonne réponse.</div>`;
    if (result === true || done) inner += `<div class="explain">✅ ${step.explain || ""}</div>`;
  }

  if (step.type === "theory" && !done) {
    inner += `<div class="cmd-actions"><button class="btn btn-primary btn-mini" data-action="theory-done" data-step="${idx}" ${locked ? "disabled" : ""}>J'ai compris — étape suivante</button></div>`;
  }
  if (done) inner += `<div class="result ok" style="margin-top:10px">✅ Étape terminée (+${stepXP(step)} XP)</div>`;

  return `<article class="step-card ${done ? "done" : ""} ${locked ? "locked" : ""}">
    <div class="step-head"><span class="step-num">${done ? "✓" : idx + 1}</span><span class="step-title">${esc(step.title || typeLabel)}</span><span class="step-type ${step.type}">${typeLabel}</span></div>
    ${inner}
    <div class="step-result" id="result-${lesson.id}-${idx}"></div>
  </article>`;
}

function renderLesson(keepScroll = false) {
  const entry = CL.lessonById(currentLessonId);
  const content = $("#content");
  const scrollTop = content.scrollTop;
  if (!entry) { content.innerHTML = `<p>Leçon introuvable.</p>`; return; }
  const { module: mod, chapter: chap, lesson } = entry;
  const doneAll = isLessonDone(lesson);

  // Déverrouillage séquentiel : une étape est accessible si toutes les précédentes sont faites.
  let sequentialOk = true;
  const stepsHTML = (lesson.steps || []).map((step, i) => {
    const unlocked = sequentialOk;
    if (!isStepDone(lesson.id, i)) sequentialOk = false;
    return stepCardHTML(lesson, step, i, unlocked);
  }).join("");

  const flatIdx = FLAT.findIndex((f) => f.lesson.id === lesson.id);
  const prev = FLAT[flatIdx - 1];
  const next = FLAT[flatIdx + 1];

  content.innerHTML = `
    <div class="lesson-head">
      <div class="crumbs">${esc(mod.icon || "")} ${esc(mod.title)} › ${esc(chap.title)}</div>
      <h1>${esc(lesson.title)}</h1>
      <div class="chips">
        <span class="chip">⏱ ${lesson.minutes || "?"} min</span>
        <span class="chip">⭐ ${lesson.xp || 0} XP (+ étapes)</span>
        <span class="chip">🎓 ${esc(lesson.level || "")}</span>
        ${doneAll ? `<span class="chip ok">✅ Leçon terminée</span>` : ""}
      </div>
    </div>
    <div class="objectives"><h3>🎯 Objectifs de la leçon</h3><ul>${(lesson.objectives || []).map((o) => `<li>${esc(o)}</li>`).join("")}</ul></div>
    ${prereqBannerHTML(lesson)}
    ${softwareBannerHTML(lesson)}
    <div class="theory">${lesson.theory || ""}</div>
    <h2 style="margin-top:26px">Étapes guidées</h2>
    <div class="steps">${stepsHTML}</div>
    ${lesson.recap ? `<div class="recap"><h3>📌 À retenir</h3><p>${lesson.recap}</p></div>` : ""}
    <div class="lesson-nav">
      ${prev ? `<button class="btn" data-action="open-lesson" data-id="${prev.lesson.id}">← ${esc(prev.lesson.title)}</button>` : `<span></span>`}
      ${next ? `<button class="btn btn-primary" data-action="open-lesson" data-id="${next.lesson.id}">${doneAll ? "Leçon suivante →" : "Leçon suivante →"} ${esc(next.lesson.title)}</button>` : `<span class="chip ok">🏁 Parcours terminé — révise tes rapports dans ~/CyberLab/projets !</span>`}
    </div>`;
  content.scrollTop = keepScroll ? scrollTop : 0;
  renderTree();
}

/* ============================ Actions d'étapes ============================ */
async function verifyStep(lessonId, idx) {
  const entry = CL.lessonById(lessonId);
  const step = entry.lesson.steps[idx];
  const box = document.getElementById(`result-${lessonId}-${idx}`);
  if (!step.check) { toast("Aucune vérification automatique pour cette étape."); return; }
  if (box) box.innerHTML = `<div class="result">⏳ Vérification en cours…</div>`;
  let res;
  try {
    res = await API.runCheck(step.check);
  } catch (e) {
    if (box) box.innerHTML = `<div class="result ko">❌ Vérification impossible : ${esc(e.message)}</div>`;
    return;
  }
  if (res.ok) {
    markStepDone(lessonId, idx);
    toast(`✅ Étape validée (+${stepXP(step)} XP)`);
    renderLesson(true);
  } else {
    if (box) box.innerHTML = `<div class="result ko">❌ Pas encore : le résultat ne correspond pas à l'attendu. Relis la consigne, exécute la commande dans le terminal, puis re-vérifie.${res.output ? `<pre>${esc(res.output.slice(-1200))}</pre>` : ""}</div>`;
  }
}

function handleContentClick(ev) {
  const btn = ev.target.closest("[data-action]");
  if (!btn) return;
  const action = btn.dataset.action;
  const entry = CL.lessonById(currentLessonId);
  const lessonId = currentLessonId;

  if (action === "open-lesson") {
    currentLessonId = btn.dataset.id;
    const e = CL.lessonById(currentLessonId);
    if (e) expandedModules.add(e.module.id);
    renderLesson();
  } else if (action === "toggle-module") {
    const id = btn.dataset.id;
    expandedModules.has(id) ? expandedModules.delete(id) : expandedModules.add(id);
    renderTree();
  } else if (action === "install-lesson") {
    openSoftwareModal((btn.dataset.tools || "").split(",").filter(Boolean));
  } else if (action === "open-softwares") {
    openSoftwareModal([]);
  } else if (action === "theory-done") {
    markStepDone(lessonId, Number(btn.dataset.step));
    renderLesson(true);
  } else if (action === "copy-cmd") {
    const step = entry.lesson.steps[Number(btn.dataset.step)];
    navigator.clipboard.writeText(step.command || "").then(() => toast("📋 Commande copiée"));
  } else if (action === "run-cmd") {
    const step = entry.lesson.steps[Number(btn.dataset.step)];
    sendToTerminal((step.command || "") + "\n");
    toast("▶ Commande envoyée dans le terminal intégré");
  } else if (action === "verify-step") {
    verifyStep(lessonId, Number(btn.dataset.step));
  } else if (action === "quiz-choose") {
    const idx = Number(btn.dataset.step);
    quizChoice[stepKey(lessonId, idx)] = Number(btn.dataset.opt);
    quizResult[stepKey(lessonId, idx)] = undefined;
    renderLesson(true);
  } else if (action === "quiz-validate") {
    const idx = Number(btn.dataset.step);
    const step = entry.lesson.steps[idx];
    const k = stepKey(lessonId, idx);
    const ok = quizChoice[k] === step.answer;
    quizResult[k] = ok;
    if (ok) {
      progress.quizScore[k] = true;
      markStepDone(lessonId, idx);
      toast("✅ Bonne réponse !");
    }
    renderLesson(true);
  }
}

/* ============================ Terminal ============================ */
let term = null, fitAddon = null, termBooted = false, termOpenState = false;

function ensureTerminalLib() {
  if (term) return true;
  if (typeof Terminal === "undefined") {
    $("#termContainer").innerHTML = `<p style="color:#f87171;padding:12px">xterm.js introuvable : vérifie l'installation (node_modules/@xterm). En mode web, recharge la page.</p>`;
    return false;
  }
  term = new Terminal({
    cursorBlink: true, fontSize: 13, lineHeight: 1.15,
    theme: { background: "#050b14", foreground: "#dbeafe", cursor: "#38bdf8", selectionBackground: "#1e3a5f" },
  });
  fitAddon = new FitAddon.FitAddon();
  term.loadAddon(fitAddon);
  term.open($("#termContainer"));
  term.onData((d) => API.terminal.write(d));
  termBooted = true;
  bootTerminalSession();
  fitTerminal();
  return true;
}

function bootTerminalSession() {
  try { API.terminal.stop(); } catch (_) {}
  API.terminal.start((data) => { if (term) term.write(data); }, () => {
    if (term) term.write("\r\n[CyberLearn] Shell terminé. Bouton « Redémarrer le shell » pour relancer.\r\n");
  });
}

function fitTerminal() {
  if (!term || !fitAddon || !termOpenState) return;
  try {
    fitAddon.fit();
    API.terminal.resize(term.cols, term.rows);
  } catch (_) {}
}

function openTerminal() {
  const panel = $("#termPanel");
  panel.classList.add("open");
  termOpenState = true;
  if (ensureTerminalLib()) {
    requestAnimationFrame(fitTerminal);
    setTimeout(() => { fitTerminal(); term && term.focus(); }, 280);
  }
}
function closeTerminal() {
  $("#termPanel").classList.remove("open");
  termOpenState = false;
}
function toggleTerminal() { termOpenState ? closeTerminal() : openTerminal(); }

function sendToTerminal(data) {
  if (!API) return;
  openTerminal();
  const write = () => API.terminal.write(data);
  if (!termBooted) { setTimeout(write, 350); } else { write(); }
  setTimeout(() => term && term.focus(), 300);
}

/* ============================ Logiciels ============================ */
function swStatus(sw) {
  const st = scanMap[sw.id];
  if (!st) return { label: "…", cls: "missing" };
  if (st.installed) return { label: st.viaApt ? "✅ installé (apt)" : "✅ installé (binaire)", cls: "ok" };
  if (!sw.apt.length) return { label: "🔧 manuel", cls: "manual" };
  return { label: "⬇ à installer", cls: "missing" };
}

function renderSoftwareGrid(preselect = []) {
  const grid = $("#softwareGrid");
  grid.innerHTML = SOFTWARE.map((sw) => {
    const st = swStatus(sw);
    const installed = scanMap[sw.id] && scanMap[sw.id].installed;
    const checkable = sw.apt.length > 0 && !installed;
    const checked = preselect.includes(sw.id) || (checkable && preselect.length === 0 && false);
    return `<div class="sw-card">
      <h4>${esc(sw.name)} <span class="sw-status ${st.cls}">${st.label}</span></h4>
      <p>${esc(sw.desc)}</p>
      <p class="usage">Utilisé pour : ${esc(sw.usage || "")}</p>
      ${sw.caution ? `<p class="caution">⚠️ ${esc(sw.caution)}</p>` : ""}
      ${sw.apt.length ? `<p class="muted">Paquet(s) apt : <code>${esc(sw.apt.join(", "))}</code></p>` : ""}
      ${sw.manualUrl ? `<p><a href="#" data-action="open-url" data-url="${esc(sw.manualUrl)}">Page officielle d'installation ↗</a></p>` : ""}
      ${checkable ? `<label><input type="checkbox" class="sw-check" value="${sw.id}" ${checked ? "checked" : ""}> Installer avec les droits admin</label>` : ""}
      ${installed && scanMap[sw.id].detail ? `<p class="muted">${esc(scanMap[sw.id].detail)}</p>` : ""}
    </div>`;
  }).join("");
}

async function refreshScan() {
  $("#scanStatus").textContent = "⏳ Détection en cours (dpkg / PATH)…";
  try {
    scanMap = await API.scanSoftware();
  } catch (e) {
    $("#scanStatus").textContent = `Erreur de détection : ${e.message}`;
  }
  $("#scanStatus").textContent = sysInfo ? `${sysInfo.distro} · sudo ${sysInfo.hasSudo ? "oui" : "non"} · pkexec ${sysInfo.hasPkexec ? "oui" : "non"}` : "";
  updateHeaderStats();
}

async function openSoftwareModal(preselect = []) {
  const modal = $("#softwareModal");
  modal.hidden = false;
  renderSoftwareGrid(preselect);
  await refreshScan();
  renderSoftwareGrid(preselect);
  renderLesson(true);
}

async function installSelected() {
  const checked = [...document.querySelectorAll(".sw-check:checked")].map((i) => i.value);
  if (!checked.length) { toast("Sélectionne au moins un logiciel à installer."); return; }
  const details = $("#installDetails");
  const logEl = $("#installLog");
  const termBtn = $("#btnInstallViaTerminal");
  details.hidden = false;
  termBtn.hidden = true;
  pendingInstallCommand = null;
  logEl.textContent = "";
  $("#btnInstallSelected").disabled = true;
  $("#scanStatus").textContent = "⏳ Installation en cours…";
  try {
    const result = await API.installTools(checked, (chunk) => {
      logEl.textContent += chunk;
      logEl.scrollTop = logEl.scrollHeight;
    });
    if (result && result.scan) scanMap = result.scan;
    else await refreshScan();
    if (result && result.needsTerminal) {
      pendingInstallCommand = result.command || (await API.buildInstallCommand(checked).catch(() => null));
      termBtn.hidden = false;
      logEl.textContent += `\nℹ Installation avec sudo requise : clique « Lancer dans le terminal » et saisis ton mot de passe dans le terminal.\n`;
      toast("🔐 Saisis ton mot de passe sudo dans le terminal pour installer");
    } else if (result && result.ok) {
      logEl.textContent += `\n✅ Installation terminée.\n`;
      toast("✅ Logiciels installés");
    } else {
      logEl.textContent += `\n⚠️ Installation terminée avec des manques ou refusée (mot de passe/pkexec). Relance un scan après installation manuelle si besoin.\n`;
    }
  } catch (e) {
    logEl.textContent += `\nErreur : ${e.message}\n`;
  } finally {
    $("#btnInstallSelected").disabled = false;
    $("#scanStatus").textContent = "Détection : " + (sysInfo ? `${sysInfo.distro} · sudo ${sysInfo.hasSudo ? "oui" : "non"} · pkexec ${sysInfo.hasPkexec ? "oui" : "non"}` : "");
    renderSoftwareGrid([]);
    updateHeaderStats();
    renderLesson(true);
  }
}

/* ============================ Initialisation ============================ */
async function init() {
  API = await window.CyberAPI_READY;
  document.addEventListener("click", handleContentClick);
  document.addEventListener("click", (ev) => {
    const a = ev.target.closest('[data-action="open-url"]');
    if (a) { ev.preventDefault(); API.openExternal(a.dataset.url); }
  });

  $("#btnTerminalToggle").addEventListener("click", toggleTerminal);
  $("#btnTermHide").addEventListener("click", closeTerminal);
  $("#btnTermClear").addEventListener("click", () => term && term.clear());
  $("#btnTermRestart").addEventListener("click", () => { bootTerminalSession(); toast("Shell redémarré"); });
  window.addEventListener("resize", fitTerminal);

  $("#btnSoftwares").addEventListener("click", () => openSoftwareModal([]));
  $("#btnCloseSoftwares").addEventListener("click", () => { $("#softwareModal").hidden = true; });
  $("#softwareModal").addEventListener("click", (ev) => { if (ev.target.id === "softwareModal") ev.target.hidden = true; });
  $("#btnRescan").addEventListener("click", async () => { await refreshScan(); renderSoftwareGrid([]); renderLesson(true); });
  $("#btnInstallSelected").addEventListener("click", installSelected);
  $("#btnInstallViaTerminal").addEventListener("click", () => {
    $("#softwareModal").hidden = true;
    if (pendingInstallCommand) sendToTerminal(pendingInstallCommand + "\n");
  });

  $("#btnReset").addEventListener("click", async () => {
    if (!confirm("Réinitialiser toute la progression du parcours ? (tes fichiers dans ~/CyberLab ne sont pas effacés)")) return;
    progress = await API.resetProgress();
    quizChoice = {}; quizResult = {};
    renderLesson(true);
    updateHeaderStats();
    toast("↺ Progression réinitialisée");
  });

  $("#search").addEventListener("input", (ev) => { searchQuery = ev.target.value; renderTree(); });

  try { sysInfo = await API.getSystemInfo(); } catch (_) { sysInfo = null; }
  if (sysInfo) {
    $("#sysInfo").textContent = `🐧 ${sysInfo.distro} · ${sysInfo.user} · sudo ${sysInfo.hasSudo ? "✅" : "❌"} · pkexec ${sysInfo.hasPkexec ? "✅" : "❌"}`;
    $("#sysInfo").title = `Noyau ${sysInfo.kernel} · shell ${sysInfo.shell} · données ${sysInfo.dataDir}`;
  }

  try { progress = await API.loadProgress(); } catch (_) { /* défaut */ }
  if (!progress.doneSteps) progress = { doneSteps: {}, doneLessons: {}, quizScore: {}, xp: 0 };

  // Première leçon non terminée (ou l00)
  const firstOpen = FLAT.find((f) => !isLessonDone(f.lesson));
  currentLessonId = firstOpen ? firstOpen.lesson.id : "l00";
  expandedModules.add(CL.lessonById(currentLessonId).module.id);

  renderLesson();
  updateHeaderStats();
  refreshScan().then(() => { renderLesson(true); updateHeaderStats(); });
  renderTree();
}

init().catch((e) => {
  $("#content").innerHTML = `<div class="banner warn">❌ Erreur de démarrage : ${esc(e.message)}<br>En mode web : relance <code>node server.js</code>. En mode Electron : vérifie <code>npm install</code> puis <code>npm start</code>.</div>`;
  console.error(e);
});
