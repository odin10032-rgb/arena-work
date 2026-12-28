# 🛡️ CyberLearn — Apprendre la cybersécurité sous Linux

Application Linux complète d'apprentissage de la cybersécurité, avec **terminal intégré réel**
(vrai PTY relié à ton shell), **détection et installation des logiciels requis** (avec élévation
de privilèges), et un **parcours complet en 11 modules / 39 leçons / 173 étapes** — de
l'ordinateur et du terminal jusqu'au pentest encadré, à la forensique et au DevSecOps.

> ⚖️ **Cadre éthique et légal (rappel intégré à l'app dès la première leçon)** : toutes les
> manipulations offensives se font uniquement sur ton lab local (`127.0.0.1`, `~/CyberLab`) ou
> avec un **mandat écrit** précisant le périmètre. En France, l'accès frauduleux à un système
> est puni par l'article 323-1 du Code pénal. L'application ne remplace pas ce cadre : elle
> l'enseigne.

---

## ✨ Fonctionnalités

| Fonction | Détail |
|---|---|
| **Terminal intégré** | Vrai pseudo-terminal (PTY) relié à `/bin/bash`. Pont Python stdlib (`lib/pty-bridge.py`), aucun module natif requis ; `node-pty` est utilisé automatiquement s'il est disponible pour Electron. |
| **Autorisations admin** | Installation via `pkexec` (fenêtre graphique) si disponible, sinon via `sudo` **dans le terminal** : ton mot de passe ne transite jamais par l'application. |
| **Détection de logiciels** | Scan complet du catalogue (37 outils) : paquet Debian/Ubuntu (`dpkg`) **et** binaire dans le `PATH`. Badge « n logiciels à installer » dans la barre supérieure. |
| **Installation à la demande** | Chaque leçon liste ses logiciels requis ; bouton « Installer maintenant », journal d'installation en direct, re-scan automatique. |
| **Parcours structuré** | Modules → chapitres → leçons → étapes (théorie, pratique terminal, quiz, projet). Étapes déverrouillées séquentiellement, XP, prérequis signalés. |
| **Vérifications automatiques** | 129 contrôles : après une commande, « Vérifier mon travail » exécute le test (fichier créé, sortie attendue…) et valide l'étape. |
| **Progression persistante** | Sauvegardée dans `~/.cyberlearn/progress.json` (récupérable entre les sessions). |
| **Deux modes** | App de bureau **Electron** (recommandé) + **serveur web local** zéro-dépendance servant la même interface dans le navigateur. |

## 📚 Le parcours (11 modules)

1. **Fondamentaux** — machine, OS, terminal/bash, permissions & sudo, processus/services/journaux
2. **Réseaux** — OSI/TCP-IP, IPv4/sous-réseaux, TCP/UDP & sockets, DNS, HTTP(S)
3. **Programmation** — Python (fondamentaux + réseau), Bash scripting, SQL & requêtes préparées, aperçu JS/TS
4. **Cryptographie** — hachage & sel (argon2/scrypt), AES/RSA/GPG, TLS & certificats, MFA
5. **Sécurité système Linux** — comptes, SSH durci, correctifs, audit de permissions, détection sur journaux
6. **Sécurité web (OWASP)** — application vulnérable de lab, **injection SQL exploitée puis corrigée**, XSS, en-têtes, SSRF
7. **Offensive réseau (lab)** — méthodologie & règles d'engagement, Nmap, énumération web (gobuster/ffuf), attaques par dictionnaire (John) vs hachage lent
8. **Pentest avancé** — sqlmap contre le lab + retest, post-exploitation en lecture défensive, rapport professionnel
9. **Défense & forensique** — analyse statique de fichiers, métadonnées EXIF, stéganographie, réponse à incident
10. **DevSecOps** — Git & secrets, dépendances/SBOM/CI, Docker, API/JWT/OAuth
11. **Synthèse & carrière** — audit complet du lab (rapport final), certifications, éthique & droit

Chaque notion est **expliquée avant d'être pratiquée** (mécanismes, raison d'être, limites),
puis manipulée dans des labs reproductibles avec vérification automatique. Les applications
« vulnérables » sont créées localement par l'apprenant et ne sont jamais exposées hors `127.0.0.1`.

## 🚀 Installation & lancement

### Prérequis (Debian/Ubuntu)

```bash
sudo apt-get update
sudo apt-get install -y python3            # pont terminal (std/lib uniquement)
# Pour l'app de bureau :
sudo apt-get install -y nodejs npm         # si pas déjà présents
```

### Mode A — App de bureau (Electron, recommandé)

```bash
npm install          # installe Electron + xterm.js (+ node-pty optionnel)
npm start            # ouvre la fenêtre CyberLearn
```

> `node-pty` est optionnel : s'il ne se compile pas sur ton système, l'app bascule
> automatiquement sur le pont PTY Python (fonctionnellement équivalent).
> Pour forcer la recompilation Electron : `npm run rebuild-pty`.

### Mode B — Serveur web local (sans Electron)

```bash
node server.js                       # http://0.0.0.0:4173
HOST=127.0.0.1 node server.js        # accès local uniquement (recommandé hors prévisualisation)
```

Puis ouvre l'URL affichée dans ton navigateur. Même interface, même terminal, mêmes données.

### Terminal seul (test rapide du pont PTY)

```bash
printf '%s\n' '{"type":"input","data":"echo bonjour\n"}' | python3 lib/pty-bridge.py ~
```

## 🧩 Structure du projet

```
main.js                 Processus principal Electron (fenêtre, IPC, terminal natif si dispo)
preload.js              Pont sécurisé window.CyberAPI (contextIsolation + sandbox)
server.js               Serveur web local zéro-dépendance (même UI + API + SSE)
lib/
  pty-bridge.py         Terminal PTY réel en Python stdlib (forkpty, TIOCSWINSZ…)
  services.js           Détection dpkg/which, install pkexec/sudo-terminal, checks, progression
  software.js           Catalogue des 37 logiciels (paquets apt, binaires, avertissements)
  curriculum.js         Assemblage + validation du graphe de prérequis
  curriculum-a/b/c.js   Le contenu pédagogique (données ! voir ci-dessous)
renderer/
  index.html            Structure de la fenêtre
  styles.css            Thème sombre
  api.js                Adaptateur Electron/HTTP unifié pour l'UI
  app.js                Navigation, étapes, quiz, vérifications, terminal xterm, catalogue
test/run-tests.js       Tests automatisés (npm test)
scripts/copy-vendor.js  Vérification des fichiers xterm.js
```

**Progression** : `~/.cyberlearn/progress.json` (sauvegarde atomique via fichier temporaire).

## ➕ Ajouter une leçon / un module

Le contenu est **100 % déclaratif** dans `lib/curriculum-{a,b,c}.js` : une leçon est un objet
`{ id, title, minutes, xp, level, requires, prereq, objectives, theory (HTML), steps, recap }`,
une étape est créée par `t()` (théorie), `term()` (pratique vérifiée), `quiz()`, `proj()` (projet).
Ajoute tes leçons dans le tableau du module de ton choix (ou crée un nouveau module dans la
partie correspondante), relance `npm test` : il valide les prérequis, les identifiants uniques
et la présence des logiciels requis dans le catalogue (`lib/software.js`).

## ✅ Tests

```bash
npm test
```

Valide la structure du curriculum, le catalogue, les services (détection, checks, progression)
et lance un vrai shell via le pont PTY pour vérifier l'exécution de commandes.

## 🔐 Sécurité de l'application elle-même

- Electron : `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false` — le renderer
  n'a accès qu'à `window.CyberAPI`.
- Le mot de passe sudo n'est **jamais** demandé par l'UI : il est saisi dans le terminal PTY
  (mode repli) ou dans la fenêtre système `pkexec`.
- Le serveur web donne un shell à qui y accède : usage local uniquement
  (`HOST=127.0.0.1` en dehors d'une prévisualisation de confiance).

## 🛠️ Dépannage

- **« python3 introuvable »** : `sudo apt-get install -y python3`.
- **Installation pkexec refusée/silencieuse** : l'agent d'authentification graphique peut être
  absent (environnement sans bureau) → l'app bascule sur `sudo` dans le terminal.
- **Un logiciel reste « manquant » après install** : clique « Rescanner » ; certains outils
  (Metasploit, Burp) sont manuels par conception (leur fiche contient le lien officiel).
- **Le lab web ne répond plus** : relance les étapes l50/l52 (elles redémarrent les serveurs
  locaux sur 127.0.0.1:8765-8767), ou `pkill -f lab_app.py`.
