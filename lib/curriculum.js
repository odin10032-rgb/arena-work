/**
 * CyberLearn — Assemblage du curriculum.
 * Charge les trois parties (A : fondamentaux→crypto, B : système/web/offensif/pentest,
 * C : défense/forensique, DevSecOps, synthèse) et expose :
 *  - MODULES            : arborescence complète
 *  - flattenLessons()   : liste plate ordonnée des leçons avec contexte module/chapitre
 *  - lessonById(id)     : accès direct
 *  - stats()            : compteurs pour l'interface et les tests
 */
"use strict";

let PARTS = [];
if (typeof module !== "undefined" && module.exports) {
  PARTS = [require("./curriculum-a"), require("./curriculum-b"), require("./curriculum-c")];
} else if (typeof window !== "undefined") {
  PARTS = [window.__CL_A || [], window.__CL_B || [], window.__CL_C || []];
}

const MODULES = PARTS.flat();

function flattenLessons() {
  const out = [];
  for (const mod of MODULES) {
    for (const chap of mod.chapters || []) {
      for (const lesson of chap.lessons || []) {
        out.push({ module: mod, chapter: chap, lesson });
      }
    }
  }
  return out;
}

const _byId = new Map();
for (const f of flattenLessons()) _byId.set(f.lesson.id, f);

function lessonById(id) {
  return _byId.get(id) || null;
}

function stats() {
  const flat = flattenLessons();
  let steps = 0, checks = 0, quizzes = 0, xpTotal = 0;
  for (const f of flat) {
    xpTotal += f.lesson.xp || 0;
    for (const s of f.lesson.steps || []) {
      steps++;
      if (s.type === "quiz") quizzes++;
      if (s.check) checks++;
      if (s.type === "theory") xpTotal += 10;
      if (s.type === "terminal" || s.type === "project") xpTotal += 15;
      if (s.type === "quiz") xpTotal += 15;
    }
  }
  return {
    modules: MODULES.length,
    chapters: MODULES.reduce((a, m) => a + (m.chapters || []).length, 0),
    lessons: flat.length,
    steps, checks, quizzes, xpTotal,
  };
}

/** Valide le graphe de prérequis (utilisé par les tests). */
function validatePrereqs() {
  const problems = [];
  for (const f of flattenLessons()) {
    for (const p of f.lesson.prereq || []) {
      if (!_byId.has(p)) problems.push(`${f.lesson.id} exige ${p} (introuvable)`);
    }
    for (const r of f.lesson.requires || []) {
      if (!String(r)) problems.push(`${f.lesson.id} : requires vide`);
    }
    const ids = new Set();
    for (const s of f.lesson.steps || []) {
      if (!s.type || !s.title) problems.push(`${f.lesson.id} : étape sans type/titre`);
      if (s.type === "terminal" && !s.command) problems.push(`${f.lesson.id} : étape terminal sans commande`);
      if (s.type === "terminal" && !s.check) problems.push(`${f.lesson.id} : étape terminal '${s.title}' sans vérification`);
      if (s.type === "quiz" && (!Array.isArray(s.options) || typeof s.answer !== "number")) problems.push(`${f.lesson.id} : quiz malformé`);
      ids.add(s.title);
    }
  }
  return problems;
}

const CL = { MODULES, flattenLessons, lessonById, stats, validatePrereqs };
if (typeof module !== "undefined" && module.exports) module.exports = CL;
if (typeof window !== "undefined") window.CYBER_CURRICULUM = CL;
