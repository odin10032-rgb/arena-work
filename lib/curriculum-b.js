/**
 * CyberLearn — Curriculum, partie B : Sécurité système, Sécurité web, Offensive réseau, Pentest.
 * Toutes les manipulations offensives se font UNIQUEMENT sur le lab local ~/CyberLab
 * et sur 127.0.0.1 (applications créées dans le parcours).
 */
"use strict";

function t(title, body) { return { type: "theory", title, body }; }
function term(title, body, command, check, hint) { return { type: "terminal", title, body, command, check, hint: hint || "" }; }
function quiz(question, options, answer, explain) { return { type: "quiz", title: "Question", question, options, answer, explain }; }
function proj(title, body, command, check) { return { type: "project", title, body, command: command || "", check }; }

const PART_B = [
  // ===================================================================== M4 SYSTÈME
  {
    id: "m4", title: "Sécurité des systèmes Linux",
    desc: "Comptes, sudo, SSH, services et durcissement : transformer une Debian/Ubuntu par défaut en système défendable. Chaque réglage est expliqué (pourquoi + limites) avant d'être appliqué à ton lab.",
    icon: "🛡️", color: "#60a5fa", level: "Intermédiaire",
    chapters: [
      {
        id: "m4-c1", title: "Durcir un système Linux",
        lessons: [
          {
            id: "l40", title: "Comptes, sudo et accès SSH sécurisé", minutes: 18, xp: 80, level: "Intermédiaire",
            requires: ["openssl"], prereq: ["l03", "l33"],
            objectives: ["Auditer les comptes et les droits sudo (visudo, /etc/sudoers.d)", "Comprendre l'authentification par clé SSH", "Lire et durcir une configuration sshd (ports, PasswordAuthentication, PermitRootLogin)"],
            theory: `<p>Sur Linux, tout tourne autour des <strong>comptes</strong> : utilisateurs humains, comptes système des services, et root. Deux fichiers racontent l'histoire : <code>/etc/passwd</code> (identités, shells) et <code>/etc/shadow</code> (empreintes de mots de passe, lisible par root uniquement). <code>sudo</code> confie des pouvoirs via <code>/etc/sudoers</code> et <code>/etc/sudoers.d/</code> : la règle professionnelle est d'accorder des commandes précises à des groupes précis, jamais un blanc-seing (« ALL=(ALL) NOPASSWD: ALL ») sur une machine exposée.</p>
            <h4>SSH : la porte d'administration distante</h4>
            <p>SSH (<code>sshd</code>) est à la fois indispensable et la cible n°1 des robots qui testent des dictionnaires de mots de passe. Le durcissement classique : <strong>authentification par clé</strong> (une paire RSA/Ed25519 ; la clé privée reste chez l'administrateur), désactiver <code>PasswordAuthentication</code> une fois les clés en place, interdire <code>PermitRootLogin</code>, et restreindre les utilisateurs autorisés (<code>AllowUsers</code>). Changer le port 22 ne « protège » rien à lui seul (les scanners le retrouvent) : ce sont les clés + l'absence de mot de passe qui stoppent les robots.</p>
            <p>Nous ne modifierons pas ton vrai <code>sshd_config</code> dans ce lab (risque de te verrouiller dehors) : nous lirons sa configuration effective et préparerons un fichier de durcissement prêt à relire.</p>`,
            steps: [
              term("Audite les comptes de ta machine",
                `<p>Compte les utilisateurs « humains » (UID ≥ 1000) et liste les shells utilisés. Repère les comptes inhabituels.</p>`,
                "awk -F: '$3>=1000 || $3==0 {print $1, $3, $7}' /etc/passwd; echo \"--- shells ---\"; cut -d: -f7 /etc/passwd | sort | uniq -c",
                { cmd: "awk -F: '$3>=1000 {c++} END {print c+0}' /etc/passwd", expectContains: "" }),
              term("Examine la configuration SSH effective",
                `<p><code>sshd -T</code> affiche la configuration résolue (celle que le serveur utilise réellement). Si sshd n'est pas installé, installe openssh-server depuis le gestionnaire.</p>`,
                "command -v sshd >/dev/null || echo \"sshd absent : installe openssh-server via le gestionnaire de logiciels\"; sshd -T 2>/dev/null | grep -Ei '^(port|passwordauthentication|permitrootlogin|pubkeyauthentication)' || ls /etc/ssh/sshd_config 2>/dev/null || echo \"pas de config sshd ici\"",
                { cmd: "ls /etc/ssh/sshd_config >/dev/null 2>&1 && echo config-presente || echo config-absente" }),
              term("Prépare une configuration durcie (sans l'appliquer aveuglément)",
                `<p>Écris un fichier de durcissement commenté dans ton lab. Tu le reliras avant toute application réelle.</p>`,
                "mkdir -p ~/CyberLab/ssh; cat > ~/CyberLab/ssh/durcissement_sshd.conf <<'SSHEOF'\n# Durcissement SSH — a relire avant application (sudo cp dans /etc/ssh/sshd_config.d/)\nPermitRootLogin no\nPasswordAuthentication no\nPubkeyAuthentication yes\nChallengeResponseAuthentication no\nAllowUsers TON_UTILISATEUR\nKexAlgorithms curve25519-sha256,diffie-hellman-group16-sha512\nSSHEOF\ncat ~/CyberLab/ssh/durcissement_sshd.conf",
                { cmd: "grep -c PermitRootLogin ~/CyberLab/ssh/durcissement_sshd.conf", expectContains: "1" },
                "Le mkdir est fait avant l'écriture dans la commande complète ci-dessus."),
              quiz("Pourquoi désactiver PasswordAuthentication quand les clés SSH sont en place ?",
                ["Pour aller plus vite", "Les robots ne peuvent plus tester de dictionnaires de mots de passe : seule une clé privée valide ouvre la session", "SSH l'exige légalement", "Pour changer le port"],
                1, "Sans mot de passe accepté, l'attaque par dictionnaire devient impossible : il faut posséder la clé privée. C'est la mesure n°1 contre le bruit des scanners Internet."),
              proj("Projet : fiche d'audit des comptes",
                `<p>Écris <code>~/CyberLab/ssh/audit_comptes.txt</code> : liste des UID ≥ 1000, présence de root sans mot de passe (champ vide dans shadow = à vérifier par un admin), et ton appréciation (1 ligne par compte).</p>`,
                "mkdir -p ~/CyberLab/ssh; { echo \"Comptes humains (UID>=1000) :\"; awk -F: '$3>=1000 {print \"- \" $1 \" (uid \" $3 \", shell \" $7 \")\"}' /etc/passwd; echo \"Shells inconnus a verifier :\"; cut -d: -f7 /etc/passwd | sort -u; } > ~/CyberLab/ssh/audit_comptes.txt; cat ~/CyberLab/ssh/audit_comptes.txt",
                { cmd: "wc -l < ~/CyberLab/ssh/audit_comptes.txt", expectContains: "" }),
            ],
            recap: "Comptes audités, SSH compris et durcissement préparé : tu sais fermer méthodiquement la porte d'administration la plus exposée.",
          },
          {
            id: "l41", title: "Mises à jour, services exposés et audit de permissions", minutes: 16, xp: 70, level: "Intermédiaire",
            requires: ["unix-basics"], prereq: ["l40"],
            objectives: ["Expliquer pourquoi les correctifs sont la défense n°1 (fenêtre d'exploitation)", "Inventorier les services qui écoutent et interpréter leurs adresses d'écoute", "Trouver les fichiers dangereux : setuid injustifiés, fichiers world-writable"],
            theory: `<p>Statistique constante des rapports d'incidents : la majorité des compromissions exploitent des <strong>vulnérabilités connues et déjà corrigées</strong> sur des systèmes non mis à jour. La gestion des correctifs (apt, redémarrages des services concernés, redémarrages système quand le noyau change) est donc la mesure de sécurité au meilleur rapport coût/efficacité. Sur Debian/Ubuntu : <code>apt update && apt upgrade</code>, et <code>unattended-upgrades</code> pour les correctifs de sécurité automatiques sur les serveurs.</p>
            <h4>Ce qui écoute = ce qui est attaquable</h4>
            <p>Chaque service en écoute sur <code>0.0.0.0</code> ou <code>::</code> est joignable depuis le réseau. L'audit commence par <code>ss -tulnp</code> : pour chaque ligne, « quel service, pourquoi, ai-je besoin de l'exposer en dehors de localhost ? ». Deuxième réflexe : les permissions anormales — fichiers <strong>setuid</strong> (exécutés avec les droits du propriétaire, souvent root) en trop, fichiers sensibles <strong>world-writable</strong> (modifiables par n'importe qui). <code>find / -perm -4000 -type f 2>/dev/null</code> liste les setuid ; chacun doit être justifiable.</p>`,
            steps: [
              term("Vérifie l'état des correctifs (sans rien installer)",
                `<p><code>apt list --upgradable</code> montre ce qui attend. Compte les correctifs de sécurité annoncés.</p>`,
                "apt list --upgradable 2>/dev/null | head -n 8; echo \"---\"; command -v unattended-upgrade >/dev/null && echo \"unattended-upgrades present\" || echo \"unattended-upgrades absent (a considerer sur un serveur)\"",
                { cmd: "echo ok", expectContains: "ok" }),
              term("Inventaire des écoutes réseau et interprétation",
                `<p>Liste les sockets en écoute. Entoure (mentalement) tout ce qui n'est pas 127.0.0.1 : ce sont les surfaces exposées.</p>`,
                "ss -tuln; echo \"--- processus ---\"; ss -tulnp 2>/dev/null | head -n 10 || ss -tuln | head -n 10",
                { cmd: "ss -tuln | head -n 1", expectContains: "State" }),
              term("Chasse aux setuid injustifiés (lecture seule)",
                `<p>Liste les exécutables setuid de ta machine. La plupart sont légitimes (sudo, mount…) ; tout le reste mérite une explication.</p>`,
                "find /usr/bin /bin -perm -4000 -type f 2>/dev/null | head -n 20; echo \"--- total ---\"; find /usr/bin /bin -perm -4000 -type f 2>/dev/null | wc -l",
                { cmd: "find /usr/bin -perm -4000 -type f 2>/dev/null | wc -l", expectContains: "0" }),
              quiz("Un service écoute sur 0.0.0.0:8080 alors que rien n'en a besoin depuis l'extérieur. Que fais-tu ?",
                ["Rien, 8080 est un port sûr", "Tu le reconfigures pour n'écouter que sur 127.0.0.1, ou tu le fermes : réduire la surface exposée", "Tu changes son port pour 9090", "Tu ajoutes un mot de passe faible"],
                1, "Changer de port ne cache rien aux scanners. Écouter seulement en local (ou fermer le service) supprime réellement la surface d'attaque."),
              proj("Projet : rapport d'audit système v1",
                `<p>Consolide dans <code>~/CyberLab/audit_systeme_v1.txt</code> : ports en écoute, liste setuid, et une colonne « action » (garder 127.0.0.1 / fermer / justifier) rédigée par toi pour chaque ligne exposée en 0.0.0.0.</p>`,
                "printf '=== AUDIT SYSTEME v1 ===\\nDate : %s\\n\\nPorts en ecoute :\\n%s\\n\\nSetuid :\\n%s\\n' \"$(date '+%F %T')\" \"$(ss -tuln)\" \"$(find /usr/bin /bin -perm -4000 -type f 2>/dev/null)\" > ~/CyberLab/audit_systeme_v1.txt; wc -l ~/CyberLab/audit_systeme_v1.txt; head -n 6 ~/CyberLab/audit_systeme_v1.txt",
                { cmd: "head -n 1 ~/CyberLab/audit_systeme_v1.txt", expectContains: "AUDIT" }),
            ],
            recap: "Correctifs, écoutes réseau, setuid : ton premier audit système complet est produit et interprétable.",
          },
          {
            id: "l42", title: "Journaux, détection et premières réflexes de défense", minutes: 15, xp: 70, level: "Intermédiaire",
            requires: [], prereq: ["l41"],
            objectives: ["Lire et filtrer les journaux d'authentification", "Simuler et détecter des tentatives de connexion (compteurs, sources)", "Comprendre la centralisation des logs (préparation SIEM)"],
            theory: `<p>Un système qui ne journalise pas est un système aveugle : impossible de savoir qui s'est connecté, ce qui a échoué, ni de reconstituer un incident. Sur Debian, <code>journalctl</code> et les fichiers de <code>/var/log</code> (<code>auth.log</code> quand rsyslog est présent) enregistrent authentifications, sudo, services. Les événements de sécurité les plus parlants : échecs d'authentification répétés (dictionnaire en cours), connexions réussies à des heures inhabituelles, élévations sudo inexpliquées.</p>
            <h4>De grep à la détection organisée</h4>
            <p>Pour une machine, <code>grep</code> et <code>awk</code> suffisent à repérer des motifs. À l'échelle d'un parc, on <strong>centralise</strong> les journaux vers un collecteur (SIEM) qui corrèle les événements et alerte sur des règles (« 20 échecs SSH en 5 minutes depuis la même IP »). Nous manipulerons ici un journal simulé réaliste pour apprendre les requêtes que ferait un SIEM — la logique est identique.</p>`,
            steps: [
              term("Crée un journal d'authentification simulé et analyse-le",
                `<p>Génère un faux auth.log de lab avec échecs et succès, puis compte les échecs par IP avec awk — la requête type d'un SIEM.</p>`,
                "cat > ~/CyberLab/ssh/auth_simule.log <<'LOGEOF'\nMar 10 08:12:01 lab sshd[101]: Failed password for invalid user admin from 203.0.113.44 port 51101 ssh2\nMar 10 08:12:03 lab sshd[102]: Failed password for invalid user admin from 203.0.113.44 port 51102 ssh2\nMar 10 08:12:05 lab sshd[103]: Failed password for root from 203.0.113.44 port 51103 ssh2\nMar 10 08:13:40 lab sshd[110]: Accepted publickey for alice from 192.168.1.20 port 52000 ssh2\nMar 10 08:15:02 lab sshd[111]: Failed password for alice from 203.0.113.44 port 51120 ssh2\nMar 10 08:15:04 lab sshd[112]: Failed password for alice from 203.0.113.44 port 51121 ssh2\nMar 10 09:02:11 lab sudo: alice : TTY=pts/0 ; COMMAND=/usr/bin/apt update\nLOGEOF\necho \"Echecs par IP :\"; grep \"Failed password\" ~/CyberLab/ssh/auth_simule.log | awk '{for(i=1;i<=NF;i++) if($i==\"from\") print $(i+1)}' | sort | uniq -c | sort -nr; echo \"Total echecs :\"; grep -c \"Failed password\" ~/CyberLab/ssh/auth_simule.log",
                { cmd: "grep -c \"Failed password\" ~/CyberLab/ssh/auth_simule.log", expectContains: "5" }),
              term("Écris la règle de détection du lab",
                `<p>Transforme l'observation en règle explicite dans un fichier : seuil, fenêtre, action (alerte, blocage via pare-feu/fail2ban).</p>`,
                "printf '# Regle LAB-SSH-001\\nSEUIL : >= 5 echecs Failed password depuis la meme IP en 10 minutes\\nACTION : alerte + bannissement temporaire (fail2ban / pare-feu)\\nJustification : motif classique d’attaque par dictionnaire ; corriger par cles SSH + PasswordAuthentication no.\\n' > ~/CyberLab/ssh/regle_detection.txt; cat ~/CyberLab/ssh/regle_detection.txt",
                { cmd: "grep -i SEUIL ~/CyberLab/ssh/regle_detection.txt", expectContains: "SEUIL" }),
              quiz("Des milliers de « Failed password » depuis des IP différentes, en permanence. Interprétation la plus probable ?",
                ["Un utilisateur maladroit", "Le bruit de fond d'Internet : des robots testent sshd en continu ; d'où l'intérêt des clés et du fail2ban", "Une panne matérielle", "Un test de charge légitime de ton navigateur"],
                1, "Tout serveur SSH exposé reçoit ce trafic en continu. La défense : clés uniquement, pas de mot de passe accepté, journalisation et bannissement automatique."),
              proj("Projet : mini-rapport de détection",
                `<p>Écris <code>~/CyberLab/ssh/rapport_detection.md</code> : ce que montre le journal simulé, l'IP suspecte, le nombre d'échecs, et les 3 actions correctives ordonnées par priorité.</p>`,
                "printf '# Rapport de detection SSH (lab)\\n\\nIP suspecte : 203.0.113.44\\nEchecs releves : %s\\n\\nActions : 1) cles SSH uniquement 2) fail2ban 3) revue des sudo accordes.\\n' \"$(grep -c 'Failed password' ~/CyberLab/ssh/auth_simule.log)\" > ~/CyberLab/ssh/rapport_detection.md; cat ~/CyberLab/ssh/rapport_detection.md",
                { cmd: "grep 203.0.113.44 ~/CyberLab/ssh/rapport_detection.md", expectContains: "203.0.113.44" }),
            ],
            recap: "Journaux lus, motif d'attaque reconnu, règle de détection écrite : tu penses déjà comme un défenseur.",
          },
        ],
      },
    ],
  },

  // ===================================================================== M5 WEB
  {
    id: "m5", title: "Sécurité web (OWASP) et applications vulnérables de lab",
    desc: "Injections SQL, XSS, sessions, en-têtes de sécurité : on construit une application web vulnérable en local, on l'attaque, puis on la corrige — dans cet ordre, pour comprendre chaque faille de l'intérieur.",
    icon: "🕸️", color: "#fb923c", level: "Intermédiaire → Avancé",
    chapters: [
      {
        id: "m5-c1", title: "Comprendre et corriger les failles web classiques",
        lessons: [
          {
            id: "l50", title: "Architecture web, sessions et modèle de menace OWASP", minutes: 16, xp: 70, level: "Intermédiaire",
            requires: ["curl", "python3"], prereq: ["l13", "l23"],
            objectives: ["Décrire le cycle navigateur ↔ serveur et le rôle des cookies de session", "Situer les catégories OWASP Top 10", "Construire une mini-application HTTP vulnérable en Python (lab)"],
            theory: `<p>Le web est <strong>sans état</strong> : chaque requête HTTP est indépendante. Pour « se souvenir » d'un utilisateur connecté, le serveur émet un <strong>cookie de session</strong> (un jeton opaque) que le navigateur renverra à chaque requête. Toute la sécurité de l'authentification web repose sur la confidentialité et l'intégrité de ce jeton : volé (XSS, fuite), il <em>est</em> l'identité.</p>
            <h4>Le Top 10 OWASP : la carte des risques</h4>
            <p>L'<strong>OWASP</strong> (Open Web Application Security Project) publie la liste de référence des risques applicatifs : <em>Broken Access Control</em> (contrôles d'accès défaillants), <em>Cryptographic Failures</em>, <strong>Injections</strong>, <em>Insecure Design</em>, <em>Security Misconfiguration</em>, <em>Vulnerable Components</em>, <em>Identification and Authentication Failures</em>, <em>Software and Data Integrity Failures</em>, <em>Security Logging and Monitoring Failures</em>, <strong>SSRF</strong>. Ce n'est pas un classement académique : ce sont les causes réelles des incidents web. Notre méthode pour chaque famille : <strong>comprendre le mécanisme → reproduire en lab → corriger → vérifier la correction</strong>.</p>`,
            steps: [
              term("Construis l'application de lab vulnérable (volontairement)",
                `<p>Écris <code>~/CyberLab/web/lab_app.py</code> : un mini-serveur HTTP (stdlib Python) avec une page de recherche qui construit sa requête SQL <em>par concaténation</em> — la faille que nous allons exploiter puis corriger. Ne jamais déployer ce code hors lab.</p>`,
                "mkdir -p ~/CyberLab/web; cat > ~/CyberLab/web/lab_app.py <<'PYEOF'\n#!/usr/bin/env python3\n\"\"\"Application de LAB volontairement vulnerable (injection SQL).\nA NE JAMAIS exposer hors de 127.0.0.1. Sera corrigee en lecon l51.\n\"\"\"\nimport sqlite3, os\nfrom http.server import BaseHTTPRequestHandler, HTTPServer\nfrom urllib.parse import urlparse, parse_qs\n\nBASE = os.path.expanduser(\"~/CyberLab/web/lab.db\")\nif not os.path.exists(BASE):\n    c = sqlite3.connect(BASE)\n    c.execute(\"CREATE TABLE produits (nom TEXT, prix REAL)\")\n    c.executemany(\"INSERT INTO produits VALUES (?,?)\", [(\"cafe\", 2.5), (\"the\", 2.0), (\"chocolat\", 3.0)])\n    c.commit(); c.close()\n\nclass Lab(BaseHTTPRequestHandler):\n    def log_message(self, *a): pass\n    def do_GET(self):\n        params = parse_qs(urlparse(self.path).query)\n        q = params.get(\"q\", [\"\"])[0]\n        if self.path.startswith(\"/recherche\"):\n            conn = sqlite3.connect(BASE)\n            # VULNERABLE : concatenation directe de l'entree utilisateur\n            requete = \"SELECT nom, prix FROM produits WHERE nom LIKE '%\" + q + \"%'\"\n            try:\n                lignes = conn.execute(requete).fetchall()\n            except sqlite3.Error as e:\n                lignes = [(\"ERREUR SQL: \" + str(e), 0)]\n            conn.close()\n            corps = \"<h1>Resultats</h1><ul>\" + \"\".join(f\"<li>{n} - {p} EUR</li>\" for n, p in lignes) + \"</ul>\"\n        else:\n            corps = '<h1>Lab CyberLearn</h1><form action=\"/recherche\"><input name=\"q\"><button>Rechercher</button></form>'\n        donnees = corps.encode()\n        self.send_response(200); self.send_header(\"Content-Type\", \"text/html; charset=utf-8\")\n        self.send_header(\"Content-Length\", str(len(donnees))); self.end_headers(); self.wfile.write(donnees)\n\nif __name__ == \"__main__\":\n    HTTPServer((\"127.0.0.1\", 8765), Lab).serve_forever()\nPYEOF\npython3 -c \"import ast; ast.parse(open(os.path.expanduser('~/CyberLab/web/lab_app.py')).read()) if False else __import__('ast').parse(open(__import__('os').path.expanduser('~/CyberLab/web/lab_app.py')).read()); print('syntaxe OK')\"",
                { cmd: "grep -n \"VULNERABLE\" ~/CyberLab/web/lab_app.py", expectContains: "VULNERABLE" }),
              term("Lance le lab et fais une recherche normale",
                `<p>Démarre le serveur en arrière-plan sur 127.0.0.1:8765, puis recherche « cafe » avec curl.</p>`,
                "pkill -f lab_app.py 2>/dev/null; sleep 1; nohup python3 ~/CyberLab/web/lab_app.py > ~/CyberLab/web/lab_app.log 2>&1 & sleep 2; curl -s \"http://127.0.0.1:8765/recherche?q=cafe\" | head -c 300; echo",
                { cmd: "curl -s \"http://127.0.0.1:8765/recherche?q=the\" | grep -c the", expectContains: "1" },
                "Vérifie que le serveur tourne : curl http://127.0.0.1:8765/"),
              quiz("Pourquoi le cookie de session est-il la pièce maîtresse de la sécurité web ?",
                ["Parce qu'il est gros", "Parce qu'il prouve l'identité à chaque requête : le voler revient à voler la session", "Parce qu'il accélère le site", "Il n'a aucun rôle de sécurité"],
                1, "HTTP est sans état : le cookie de session fait office de badge. Sa protection (flags Secure, HttpOnly, SameSite, TLS) est donc critique."),
            ],
            recap: "Ton application vulnérable tourne en local : nous avons maintenant un terrain d'entraînement contrôlé pour les attaques web classiques.",
          },
          {
            id: "l51", title: "Injection SQL : exploitation (lab) et correction", minutes: 22, xp: 100, level: "Avancé",
            requires: ["curl", "python3"], prereq: ["l50"],
            objectives: ["Expliquer mécaniquement l'injection SQL (concaténation code+données)", "Exploiter la faille sur le lab (contournement, UNION) — uniquement en local", "Corriger avec des requêtes préparées et vérifier la correction"],
            theory: `<p>L'injection SQL naît d'une confusion des rôles : le programme construit une requête en <strong>collant du texte utilisateur</strong> dans du code SQL. La base de données reçoit alors une seule chaîne et ne peut pas distinguer ce qui est « instruction » de ce qui est « donnée ». Quand la saisie contient une apostrophe, la requête casse ; quand elle contient des opérateurs SQL (<code>' OR '1'='1</code>), elle est <em>interprétée</em>. Avec <code>UNION SELECT</code>, l'attaquant peut même fusionner les résultats d'autres tables (identifiants, mots de passe hachés…).</p>
            <h4>La correction : requêtes préparées</h4>
            <p>La défense canonique n'est <strong>pas</strong> un filtrage de mots-clés (contournable), mais la <strong>séparation code/données</strong> : la structure est fixe, les valeurs sont transmises à part et traitées comme des chaînes littérales. Compléments utiles : principe du moindre privilège pour le compte de base de données (il ne doit pas pouvoir lire ce dont l'application n'a pas besoin), validation d'entrée côté serveur en défense en profondeur, et messages d'erreur génériques (ne jamais renvoyer le détail SQL au navigateur).</p>`,
            steps: [
              term("Étape 1 (lab) : force toutes les lignes avec ' OR '1'='1",
                `<p>Normalement, chercher un produit inexistant ne retourne rien. Avec l'injection classique, la condition devient toujours vraie : toute la table est retournée.</p>`,
                "echo \"Recherche normale (introuvable) :\"; curl -s \"http://127.0.0.1:8765/recherche?q=inexistant\" | grep -o '<li>[^<]*</li>' || echo \"(aucun resultat)\"; echo \"--- Injection ' OR '1'='1 ---\"; curl -s -G \"http://127.0.0.1:8765/recherche\" --data-urlencode \"q=' OR '1'='1\" | grep -o '<li>[^<]*</li>'",
                { cmd: "curl -s -G \"http://127.0.0.1:8765/recherche\" --data-urlencode \"q=' OR '1'='1\" | grep -o '<li>' | wc -l", expectContains: "3" },
                "Le serveur de la leçon précédente doit tourner (127.0.0.1:8765). Relance-le si besoin."),
              term("Étape 2 (lab) : extraire d'autres données avec UNION",
                `<p>Comprenons la structure : la requête d'origine sélectionne 2 colonnes. Un <code>UNION SELECT</code> de 2 colonnes peut donc lire <em>sqlite_master</em> (le schéma) dans la même page. Tu constates l'impact sans toucher à aucun système tiers.</p>`,
                "curl -s -G \"http://127.0.0.1:8765/recherche\" --data-urlencode \"q=' UNION SELECT name, 0 FROM sqlite_master WHERE type='table' --\" | grep -o '<li>[^<]*</li>'",
                { cmd: "curl -s -G \"http://127.0.0.1:8765/recherche\" --data-urlencode \"q=' UNION SELECT name, 0 FROM sqlite_master --\" | grep -ci produits", expectContains: "1" }),
              term("Étape 3 : corrige l'application (requête préparée)",
                `<p>Remplace la concaténation par un paramètre lié <code>?</code>. Redémarre le lab et rejoue les mêmes attaques : elles doivent échouer proprement.</p>`,
                "cp ~/CyberLab/web/lab_app.py ~/CyberLab/web/lab_app_vulnerable.py; python3 - <<'PYEOF'\nimport pathlib\np = pathlib.Path.home() / \"CyberLab/web/lab_app.py\"\nsrc = p.read_text(encoding=\"utf-8\")\nancien = '''requete = \"SELECT nom, prix FROM produits WHERE nom LIKE '%\" + q + \"%'\"'''\nnouveau = '''motif = \"%\" + q + \"%\"\\n            requete = \"SELECT nom, prix FROM produits WHERE nom LIKE ?\"\\n            lignes = conn.execute(requete, (motif,)).fetchall()\\n            if False:\\n                pass # (ancienne ligne supprimee)'''\nassert ancien in src, \"Ligne vulnerable introuvable\"\nsrc = src.replace(ancien, nouveau)\n# retire l'ancien execute devenu inutile : on garde la structure simple\nsrc = src.replace(\"lignes = conn.execute(requete).fetchall()\", \"pass  # requete preparee ci-dessus\")\np.write_text(src, encoding=\"utf-8\")\nprint(\"Correction appliquee\")\nPYEOF\npkill -f lab_app.py; sleep 1; nohup python3 ~/CyberLab/web/lab_app.py > ~/CyberLab/web/lab_app.log 2>&1 & sleep 2; echo \"Recherche cafe (doit fonctionner) :\"; curl -s \"http://127.0.0.1:8765/recherche?q=cafe\" | grep -o '<li>[^<]*</li>'; echo \"Injection (doit etre vide) :\"; curl -s -G \"http://127.0.0.1:8765/recherche\" --data-urlencode \"q=' OR '1'='1\" | grep -o '<li>[^<]*</li>' || echo \"(aucun resultat : correction efficace)\"",
                { cmd: "curl -s \"http://127.0.0.1:8765/recherche?q=cafe\" | grep -c cafe", expectContains: "1" },
                "La correction transforme la ligne vulnérable en requête préparée ; vérifie lab_app.py si le script de correction échoue."),
              quiz("Quelle est LA correction canonique d'une injection SQL ?",
                ["Bloquer les mots-clés SELECT et UNION dans la saisie", "Utiliser des requêtes préparées (le code et les données voyagent séparément)", "Mettre le site derrière un VPN", "Chiffrer la base en AES"],
                1, "Le filtrage de mots-clés est contournable (encodages, variantes). La requête préparée supprime la cause : la saisie ne peut jamais devenir du code."),
              proj("Projet : rapport d'injection SQL du lab",
                `<p>Documente dans <code>~/CyberLab/web/rapport_sqli.md</code> : le mécanisme, les deux charges utilisées (OR 1=1, UNION), l'impact observé, la correction (requête préparée) et la vérification après correction.</p>`,
                "printf '# Injection SQL — rapport de lab\\n\\n**Mecanisme** : concatenation de la saisie dans la requete ; code et donnees confondus.\\n\\n**Charges testees (lab local uniquement)** : 1) '’' OR '’'1'’'='’'1  2) UNION SELECT sur sqlite_master.\\n\\n**Impact** : retour de toute la table, puis lecture du schema.\\n\\n**Correction** : requete preparee (parametre ?). Apres correction, les charges ne retournent rien ; la recherche normale fonctionne.\\n' > ~/CyberLab/web/rapport_sqli.md; cat ~/CyberLab/web/rapport_sqli.md",
                { cmd: "grep -i preparee ~/CyberLab/web/rapport_sqli.md", expectContains: "preparee" }),
            ],
            recap: "Exploitée en lab, puis corrigée par requête préparée : tu as vécu le cycle complet d'une faille OWASP n°1 — comprendre, prouver, réparer, vérifier.",
          },
          {
            id: "l52", title: "XSS, en-têtes de sécurité et SSRF", minutes: 18, xp: 80, level: "Avancé",
            requires: ["python3", "curl"], prereq: ["l51"],
            objectives: ["Différencier XSS stocké/réfléchi/DOM et comprendre l'exécution côté victime", "Appliquer les en-têtes de sécurité (CSP, HSTS, X-Content-Type-Options…)", "Expliquer la SSRF et ses défenses (liste blanche, métadonnées cloud)"],
            theory: `<p>Le <strong>XSS</strong> (cross-site scripting) consiste à faire exécuter du JavaScript malveillant <em>dans le navigateur d'une autre personne</em>, dans le contexte du site visé. XSS <em>réfléchi</em> : la charge voyage dans la requête (lien piégé). XSS <em>stocké</em> : la charge est enregistrée (commentaire, profil) et exécutée pour tous les visiteurs — le plus grave. XSS <em>DOM</em> : le code côté client insère des données non échappées dans la page. Conséquence typique : vol de session, actions au nom de la victime. La défense fondamentale est l'<strong>échappement à la sortie</strong> selon le contexte (HTML, attribut, JS, URL), complété par une <strong>Content-Security-Policy</strong> stricte.</p>
            <h4>En-têtes de sécurité : la ceinture et les bretelles</h4>
            <ul><li><code>Content-Security-Policy</code> : quelles sources de scripts/styles/images sont autorisées (anti-XSS).</li><li><code>Strict-Transport-Security</code> (HSTS) : force HTTPS durablement.</li><li><code>X-Content-Type-Options: nosniff</code> : empêche d'interpréter un fichier comme un autre type.</li><li>cookies <code>Secure; HttpOnly; SameSite</code> : HTTPS only, pas d'accès JS (anti-vol par XSS), envoi restreint cross-site.</li></ul>
            <h4>SSRF : quand le serveur devient l'attaquant</h4>
            <p>En <strong>Server-Side Request Forgery</strong>, l'attaquant fait demander au serveur une URL de son choix : le serveur, qui est <em>dans</em> le réseau, atteint alors des services internes invisibles de l'extérieur (administration, métadonnées cloud 169.254.169.254 qui distribuent des identifiants temporaires…). Défenses : liste blanche d'URL, résolution DNS contrôlée (anti-rebinding), blocage des plages privées/liens locaux, IMDSv2 avec jeton sur l'infrastructure cloud.</p>`,
            steps: [
              term("Démontre l'échappement (anti-XSS) en Python",
                `<p>Écris une fonction qui échappe HTML avec <code>html.escape</code> et compare le rendu d'une charge <code>&lt;script&gt;</code> avant/après.</p>`,
                "cat > ~/CyberLab/web/anti_xss.py <<'PYEOF'\nimport html\ncharge = '<script>alert(1)</script>'\nprint(\"Sans echappement (DANGEREUX) :\", charge)\nprint(\"Avec html.escape (sur)     :\", html.escape(charge))\nPYEOF\npython3 ~/CyberLab/web/anti_xss.py",
                { cmd: "python3 ~/CyberLab/web/anti_xss.py", expectContains: "script" }),
              term("Ajoute les en-têtes de sécurité à un mini-serveur de lab",
                `<p>Crée un serveur local qui renvoie CSP, HSTS (sur localhost usage pédagogique), nosniff et un cookie HttpOnly/SameSite, puis inspecte ses en-têtes avec curl.</p>`,
                "cat > ~/CyberLab/web/headers_app.py <<'PYEOF'\nfrom http.server import BaseHTTPRequestHandler, HTTPServer\nclass H(BaseHTTPRequestHandler):\n    def log_message(self, *a): pass\n    def do_HEAD(self):\n        self.send_response(200)\n        self.send_header(\"Content-Security-Policy\", \"default-src 'self'\")\n        self.send_header(\"X-Content-Type-Options\", \"nosniff\")\n        self.send_header(\"Strict-Transport-Security\", \"max-age=31536000; includeSubDomains\")\n        self.send_header(\"Set-Cookie\", \"session=lab123; HttpOnly; SameSite=Lax; Path=/\")\n        self.send_header(\"Content-Length\", \"0\"); self.end_headers()\n    def do_GET(self):\n        corps = b\"<h1>Lab headers</h1>\"\n        self.send_response(200)\n        self.send_header(\"Content-Security-Policy\", \"default-src 'self'\")\n        self.send_header(\"X-Content-Type-Options\", \"nosniff\")\n        self.send_header(\"Strict-Transport-Security\", \"max-age=31536000; includeSubDomains\")\n        self.send_header(\"Set-Cookie\", \"session=lab123; HttpOnly; SameSite=Lax; Path=/\")\n        self.send_header(\"Content-Length\", str(len(corps))); self.end_headers(); self.wfile.write(corps)\nHTTPServer((\"127.0.0.1\", 8766), H).serve_forever()\nPYEOF\npkill -f headers_app.py 2>/dev/null; sleep 1; nohup python3 ~/CyberLab/web/headers_app.py > ~/CyberLab/web/headers.log 2>&1 & sleep 2; curl -sI http://127.0.0.1:8766/ | grep -Ei 'content-security|x-content|strict-transport|set-cookie'",
                { cmd: "curl -sI http://127.0.0.1:8766/ | grep -ci content-security-policy", expectContains: "1" }),
              quiz("Un champ « commentaire » est affiché sans échappement à tous les visiteurs et y exécute une alerte JS. C'est quel type de XSS ?",
                ["Réfléchi", "Stocké (persistant)", "DOM uniquement", "Ce n'est pas du XSS"],
                1, "Stocké : la charge est enregistrée côté serveur et exécutée chez chaque visiteur. C'est la variante la plus dangereuse."),
              proj("Projet : fiche SSRF défensive",
                `<p>Rédige <code>~/CyberLab/web/fiche_ssrf.md</code> : scénario SSRF type, pourquoi le serveur est une position privilégiée, et 4 défenses concrètes (dont la protection des métadonnées cloud).</p>`,
                "printf '# SSRF — fiche defensive\\n\\nScenario : le serveur fetch une URL fournie par l’utilisateur vers le reseau interne / les metadonnees cloud (169.254.169.254).\\n\\nDefenses :\\n1. Liste blanche de domaines/URL.\\n2. Bloquer IP privees et lien-local apres resolution DNS.\\n3. IMDSv2 (jeton) sur le cloud.\\n4. Timeouts + taille limitee des reponses.\\n' > ~/CyberLab/web/fiche_ssrf.md; cat ~/CyberLab/web/fiche_ssrf.md",
                { cmd: "grep -i SSRF ~/CyberLab/web/fiche_ssrf.md", expectContains: "SSRF" }),
            ],
            recap: "XSS échappé, en-têtes posés, SSRF compris défensivement : tu couvres les trois familles qui dominent les incidents web réels.",
          },
        ],
      },
    ],
  },

  // ===================================================================== M6 OFFENSIVE RÉSEAU
  {
    id: "m6", title: "Sécurité offensive réseau — en lab local uniquement",
    desc: "Reconnaissance, cartographie de services, énumération web et méthodologie de pentest. Cadre strict : uniquement 127.0.0.1 et les applications créées dans ce parcours, sur tes propres systèmes.",
    icon: "⚔️", color: "#f87171", level: "Avancé",
    chapters: [
      {
        id: "m6-c1", title: "Méthodologie et reconnaissance",
        lessons: [
          {
            id: "l60", title: "Méthodologie de pentest et cadre d'engagement", minutes: 15, xp: 70, level: "Avancé",
            requires: [], prereq: ["l42", "l52"],
            objectives: ["Décrire les phases d'un pentest (cadrage, reconnaissance, analyse, exploitation, post-exploitation, rapport)", "Distinguer boîte noire / boîte grise / boîte blanche", "Rédiger des règles d'engagement pour un lab"],
            theory: `<p>Un pentest professionnel n'est pas une suite d'outils : c'est une <strong>démarche</strong>. 1) <strong>Cadrage</strong> : mandat, périmètre, règles d'engagement, fenêtres d'intervention, contacts. 2) <strong>Reconnaissance</strong> : cartographier la surface (hôtes, services, technologies) — passive (OSINT) puis active. 3) <strong>Analyse des vulnérabilités</strong> : énumérer, corréler aux bases publiques (CVE), prioriser par criticité et exposition. 4) <strong>Exploitation contrôlée</strong> : prouver l'impact avec le minimum d'effets de bord, sur le périmètre autorisé uniquement. 5) <strong>Post-exploitation</strong> : démontrer jusqu'où on peut aller (données atteintes, élévation de privilèges) sans dégrader le service. 6) <strong>Rapport</strong> : constats reproductibles, preuves, risques métier, recommandations priorisées et vérifiables.</p>
            <h4>Boîte noire, grise, blanche</h4>
            <p>En <strong>boîte noire</strong>, le testeur ne connaît que l'extérieur (vision d'un attaquant réel). En <strong>boîte grise</strong>, il dispose d'identifiants ou d'une architecture partielle. En <strong>boîte blanche</strong>, il a le code source et la configuration (audit interne). Le choix dépend de l'objectif : valider un correctif → boîte blanche efficace ; tester la détection → boîte noire. Le cadre légal (leçon l00) s'applique à toutes : sans mandat écrit et périmètre défini, on reste sur son propre lab.</p>`,
            steps: [
              t("La reconnaissance passive avant l'active", `<p>Un bon pentest commence par ce qui ne touche pas la cible : enregistrements DNS publics, certificats (transparence CT), pages publiques. C'est légal quand les sources sont publiques, mais ça reste de la préparation : toute interaction active (scans, requêtes ciblées) exige l'autorisation du périmètre. Dans notre lab, la « cible » est 127.0.0.1 : tout est permis, tout est local.</p>`),
              term("Rédige tes règles d'engagement de lab",
                `<p>Écris le document de cadrage de tes propres tests : cible unique, techniques autorisées, arrêt immédiat en cas d'anomalie.</p>`,
                "printf '# Regles d’engagement — Lab personnel CyberLearn\\n\\n- Perimetre : 127.0.0.1 et ~/CyberLab uniquement.\\n- Techniques : scans de ports legers, enumeration web locale, tests sur l’application de lab.\\n- Interdits : tout systeme tiers, tout trafic sortant agressif, toute modification destructive.\\n- Arret : immediat en cas de comportement inattendu du systeme.\\n' > ~/CyberLab/projets/regles_engagement.md; cat ~/CyberLab/projets/regles_engagement.md",
                { cmd: "grep -i perimetre ~/CyberLab/projets/regles_engagement.md", expectContains: "Perimetre" }),
              quiz("Quelle phase transforme un scan technique en valeur pour le client ?",
                ["La reconnaissance", "Le rapport : preuves reproductibles, impact metier, recommandations priorisees", "L'exploitation", "La post-exploitation"],
                1, "Sans rapport clair et priorisé, le test reste un exercice technique. Le livrable qui change les systèmes, c'est le rapport (avec retest des correctifs)."),
            ],
            recap: "Cadrage, phases, modes boîte noire/grise/blanche : tu abordes les outils offensifs avec le cadre qui les rend légitimes et utiles.",
          },
          {
            id: "l61", title: "Reconnaissance et scan de ports avec Nmap (cible : ton lab)", minutes: 20, xp: 90, level: "Avancé",
            requires: ["nmap"], prereq: ["l60"],
            objectives: ["Lire les états de ports nmap (open/closed/filtered)", "Scanner en synchrone/TCP connect et détecter les services (-sV)", "Interpréter une sortie et la traduire en surface d'exposition"],
            theory: `<p><strong>Nmap</strong> cartographie les hôtes et services. Pour chaque port, il détermine un état : <em>open</em> (un service écoute et répond), <em>closed</em> (la machine répond mais rien n'écoute — pas de secret), <em>filtered</em> (un pare-feu laisse tomber les paquets sans répondre). Les types de scans diffèrent par la mécanique TCP : le scan <em>connect</em> (<code>-sT</code>, connexion complète, fiable, journalisée) et le scan <em>SYN</em> (<code>-sS</code>, demi-connexion, requiert root — nous resterons sur le connect dans le lab).</p>
            <h4>Détection de services et de versions</h4>
            <p>Au-delà du port ouvert, <code>-sV</code> envoie des sondes applicatives pour identifier le service et sa version exacte (« OpenSSH 9.2 », « Apache httpd 2.4 »). C'est cette information qu'on corrobore ensuite avec des bases de vulnérabilités : <em>on ne conclut jamais à une faille sur la seule version</em> — les distributions patchent sans toujours changer le numéro. Règle du lab de ce parcours : cible <code>127.0.0.1</code> ou tes propres machines du réseau local avec autorisation, scans légers et espacés, jamais de techniques agressives ou d'évasion en dehors du lab.</p>`,
            steps: [
              term("Scanne ta machine : les ports classiques",
                `<p>Scan connect sur les ports bien connus de 127.0.0.1. Compare avec <code>ss -tuln</code> : nmap doit retrouver tes services locaux (dont le lab web 8765 si tu le scans avec -p).</p>`,
                "nmap -sT -p 22,80,443,8765,8766 127.0.0.1",
                { cmd: "nmap -sT -p 22,80 127.0.0.1 | grep -c 'Nmap scan report'", expectContains: "1" },
                "Installe nmap via le gestionnaire de logiciels si absent."),
              term("Détecte les services et versions (-sV) sur le lab",
                `<p>Assure-toi que le lab web tourne, puis scanne-le avec détection de version.</p>`,
                "curl -s http://127.0.0.1:8765/ >/dev/null 2>&1 || (nohup python3 ~/CyberLab/web/lab_app.py > ~/CyberLab/web/lab_app.log 2>&1 & sleep 2); nmap -sT -sV -p 8765 127.0.0.1",
                { cmd: "nmap -sT -p 8765 127.0.0.1 | grep -c 8765", expectContains: "1" }),
              term("Sauvegarde le scan et interprète-le",
                `<p>Enregistre une sortie grepable lisible par un humain (et un futur script) dans ton rapport de reconnaissance.</p>`,
                "nmap -sT -sV -p 22,80,443,8765,8766 127.0.0.1 -oN ~/CyberLab/reseau/scan_local.txt; cat ~/CyberLab/reseau/scan_local.txt",
                { cmd: "grep -c 'PORT' ~/CyberLab/reseau/scan_local.txt", expectContains: "1" }),
              quiz("Un port « filtered » dans nmap signifie le plus souvent…",
                ["Le service est vulnérable", "Un pare-feu (ou équivalent) bloque/drop les paquets : on ne peut pas conclure si un service écoute derrière", "Le port est ouvert mais lent", "La machine est éteinte"],
                1, "Filtered = silence. Derrière peut se cacher un service protégé par des règles — ou rien. Le scan ne tranche pas ; il documente l'incertitude."),
              proj("Projet : fiche de surface d'exposition",
                `<p>Écris <code>~/CyberLab/reseau/surface_exposition.md</code> : pour chaque port ouvert trouvé en local, le service, l'interface d'écoute (depuis ss), et ta décision (local uniquement / à exposer en connaissance de cause / à fermer).</p>`,
                "printf '# Surface d’exposition locale\\n\\nSource : scan nmap 127.0.0.1 + ss -tuln.\\n\\n%s\\n\\nDecision generale : tout service non necessaire a l’exterieur doit ecouter sur 127.0.0.1 uniquement.\\n' \"$(cat ~/CyberLab/reseau/scan_local.txt)\" > ~/CyberLab/reseau/surface_exposition.md; grep -E '8765|PORT' ~/CyberLab/reseau/surface_exposition.md | head -n 3",
                { cmd: "grep -i exposition ~/CyberLab/reseau/surface_exposition.md", expectContains: "exposition" }),
            ],
            recap: "états de ports, -sV, lecture d'exposition : tu cartographies ta propre surface comme le ferait un auditeur (et un attaquant).",
          },
          {
            id: "l62", title: "Énumération web : découvrir le contenu caché du lab", minutes: 18, xp: 90, level: "Avancé",
            requires: ["gobuster", "ffuf", "python3"], prereq: ["l61", "l52"],
            objectives: ["Comprendre l'intérêt d'énumérer répertoires/endpoints sur son application", "Utiliser gobuster/ffuf contre le lab local uniquement", "Lire les codes de statut pour filtrer le bruit (404, 403, 301)"],
            theory: `<p>Beaucoup d'incidents viennent d'<strong>endpoints oubliés</strong> : page d'administration exposée, sauvegarde de configuration (<code>backup.zip</code>), anciennes versions encore en ligne. L'énumération de contenu teste des listes de chemins (wordlists) contre une application <em>que l'on possède ou que l'on est autorisé à tester</em>, et observe les codes de statut : <code>200</code> (trouvé), <code>301/302</code> (redirection, souvent dossier), <code>403</code> (existe mais protégé — intéressant !). Gobuster et ffuf sont deux outils rapides pour cela ; ffuf se distingue par sa vitesse et sa flexibilité de fuzzing.</p>
            <h4>Le bruit et la discipline</h4>
            <p>Une application qui répond « 200 » à tout (SPA mono-page) noie le signal : on calibre en mesurant la taille d'une page 404 de référence et en excluant ce motif. Discipline de lab : requêtes espacées, une seule cible locale, wordlist courte et adaptée — l'objectif pédagogique est de comprendre, pas de marteler. En production réelle, ces tests font partie d'un mandat ; ici, la cible est notre mini-serveur de lab, enrichi de quelques chemins « cachés ».</p>`,
            steps: [
              term("Enrichis le lab avec des chemins cachés pédagogiques",
                `<p>Crée un serveur de lab local qui répond sur /, /admin (protégé), /backup (secret du lab) et un 404 propre ailleurs. Il servira de cible d'énumération 100 % locale.</p>`,
                "cat > ~/CyberLab/web/enum_lab.py <<'PYEOF'\nfrom http.server import BaseHTTPRequestHandler, HTTPServer\nclass E(BaseHTTPRequestHandler):\n    def log_message(self, *a): pass\n    def do_GET(self):\n        routes = {\n            \"/\": (200, \"accueil du lab\"),\n            \"/admin\": (403, \"interdit\"),\n            \"/backup\": (200, \"SAUVEGARDE DU LAB (factice)\"),\n            \"/robots.txt\": (200, \"User-agent: *\\nDisallow: /admin\"),\n        }\n        code, corps = routes.get(self.path, (404, \"introuvable\"))\n        donnees = corps.encode()\n        self.send_response(code)\n        self.send_header(\"Content-Length\", str(len(donnees))); self.end_headers(); self.wfile.write(donnees)\nHTTPServer((\"127.0.0.1\", 8767), E).serve_forever()\nPYEOF\npkill -f enum_lab.py 2>/dev/null; sleep 1; nohup python3 ~/CyberLab/web/enum_lab.py > ~/CyberLab/web/enum_lab.log 2>&1 & sleep 2; curl -s http://127.0.0.1:8767/robots.txt; echo \"--- mot de passe de calibration (404) ---\"; curl -s -o /dev/null -w '%{http_code}\\n' http://127.0.0.1:8767/chemin-improbable-xyz",
                { cmd: "curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:8767/backup", expectContains: "200" }),
              term("Énumère avec gobuster (wordlist courte du lab)",
                `<p>Crée une courte wordlist de chemins plausibles et lance gobuster contre 127.0.0.1:8767. Note les 200/301/403, ignore les 404.</p>`,
                "printf '/\\n/admin\\n/backup\\n/login\\n/robots.txt\\n/config\\n/.git/HEAD\\n/phpinfo.php\\n' > ~/CyberLab/web/wordlist_lab.txt; gobuster dir -u http://127.0.0.1:8767 -w ~/CyberLab/web/wordlist_lab.txt -q -o ~/CyberLab/web/gobuster_lab.txt 2>/dev/null || gobuster dir -u http://127.0.0.1:8767 -w ~/CyberLab/web/wordlist_lab.txt 2>/dev/null | tee ~/CyberLab/web/gobuster_lab.txt; cat ~/CyberLab/web/gobuster_lab.txt",
                { cmd: "grep -c backup ~/CyberLab/web/gobuster_lab.txt", expectContains: "1" },
                "Installe gobuster via le gestionnaire. La sortie gobuster_lab.txt doit contenir /backup avec un 200."),
              term("Énumère avec ffuf (filtre le bruit par taille)",
                `<p>ffuf peut exclure les réponses de même taille que le 404 de référence (<code>-fs</code>). Retrouve /admin (403) et /backup (200).</p>`,
                "ffuf -u http://127.0.0.1:8767/FUZZ -w ~/CyberLab/web/wordlist_lab.txt -fs 11 -mc all -s 2>/dev/null | tee ~/CyberLab/web/ffuf_lab.txt | head -n 20",
                { cmd: "grep -ci backup ~/CyberLab/web/ffuf_lab.txt", expectContains: "1" },
                "La taille du corps 404 vaut 11 caractères (« introuvable »). ffuf est installé par apt (ffuf)."),
              quiz("ffuf/gobuster trouvent /admin en 403 sur ton application. Conclusion correcte ?",
                ["Le chemin n'existe pas", "Le chemin existe probablement mais est protégé : à investiguer côté code/droits, pas à « forcer »", "Le serveur est vulnérable à coup sûr", "Il faut relancer avec plus de threads"],
                1, "Un 403 sur un chemin deviné signale souvent une ressource réelle protégée. En lab, on corrige la cause (exposition inutile, mauvais contrôle d'accès), on ne martèle pas."),
              proj("Projet : rapport d'énumération du lab",
                `<p>Écris <code>~/CyberLab/web/rapport_enum.md</code> : chemins trouvés avec leurs codes, ceux qui doivent disparaître ou être protégés, et la leçon (ne jamais exposer de sauvegardes ni d'admin sans contrôle d'accès fort).</p>`,
                "printf '# Enumeration du lab (127.0.0.1:8767)\\n\\nFindings : %s\\n\\nActions : retirer /backup de la racine web, proteger /admin par authentification forte, revoir robots.txt (indice, pas une protection).\\n' \"$(grep -E 'backup|admin' ~/CyberLab/web/gobuster_lab.txt | tr '\\n' '; ')\" > ~/CyberLab/web/rapport_enum.md; cat ~/CyberLab/web/rapport_enum.md",
                { cmd: "grep -i backup ~/CyberLab/web/rapport_enum.md", expectContains: "backup" }),
            ],
            recap: "Ton lab énuméré proprement (gobuster/ffuf, codes lus intelligemment) : la surface cachée n'existe plus que là où tu la connais.",
          },
          {
            id: "l63", title: "Mots de passe : attaques de dictionnaire et defenses (lab)", minutes: 20, xp: 90, level: "Avancé",
            requires: ["john", "hashcat", "python3"], prereq: ["l33", "l30"],
            objectives: ["Simuler une fuite d'empreintes (lab) et comprendre l'attaque par dictionnaire", "Utiliser John sur des empreintes créées pour le lab", "En tirer les defenses : argon2/bcrypt + sel, MFA, gestionnaires"],
            theory: `<p>Quand une base d'identifiants fuit, l'attaquant obtient des <strong>empreintes</strong> (hashes) et peut les attaquer <em>hors ligne</em>, sans limite de tentatives ni journalisation : dictionnaires de mots de passe réels fuites, règles de mutation (majuscules, chiffres, « ! »), puis force brute. La vitesse dépend de l'algorithme : un SHA-256 rapide autorise des milliards d'essais/seconde sur GPU ; <strong>argon2/bcrypt</strong> coûtent volontairement cher en temps et mémoire, divisant la vitesse d'attaque par des ordres de grandeur. Le <strong>sel</strong> unique empêche de traiter tous les comptes d'un coup.</p>
            <h4>Ce que le lab démontre (et ce qu'il ne démontre pas)</h4>
            <p>Nous allons créer de <em>fausses</em> empreintes de lab (comptes inventés, mots de passe de notre wordlist) et les « casser » avec John : l'objectif est de mesurer l'écart entre un mot de passe devinable et une phrase de passe, et de constater le mur que dresse un hachage lent. <strong>Jamais</strong> sur des empreintes réelles obtenues illégalement : hors mandat d'audit sur ses propres systèmes, c'est un délit.</p>`,
            steps: [
              term("Crée des empreintes de lab (MD5 pour la démo, commentées comme anti-pattern)",
                `<p>Simule une fuite : trois comptes fictifs, deux mots de passe « faibles » présents dans le dictionnaire du lab, un fort. Stocke les empreintes MD5 (volontairement rapides, pour voir l'attaque) dans un fichier au format john.</p>`,
                "python3 - <<'PYEOF'\nimport hashlib, os\ncomptes = [(\"alice\", \"soleil2024\"), (\"bob\", \"admin123!\"), (\"carol\", \"Chateau-Bancaire-Mer-92!\")]\nlignes = []\nfor pseudo, mdp in comptes:\n    lignes.append(f\"{pseudo}:{hashlib.md5(mdp.encode()).hexdigest()}\")\nos.makedirs(os.path.expanduser(\"~/CyberLab/crypto\"), exist_ok=True)\nopen(os.path.expanduser(\"~/CyberLab/crypto/fuite_lab.txt\"), \"w\").write(\"\\n\".join(lignes) + \"\\n\")\nprint(\"Fichier de lab cree : ~/CyberLab/crypto/fuite_lab.txt\")\nPYEOF\ncat ~/CyberLab/crypto/fuite_lab.txt",
                { cmd: "grep -c ':' ~/CyberLab/crypto/fuite_lab.txt", expectContains: "3" }),
              term("Monte le dictionnaire du lab et lance John",
                `<p>Le dictionnaire contient les mots de passe faibles (comme un vrai dictionnaire contient les fuites publiques). John retrouve alice et bob ; carol résiste.</p>`,
                "printf 'soleil2024\\nadmin123!\\npassword\\nletmein\\nsoleil\\n' > ~/CyberLab/crypto/dico_lab.txt; john --wordlist=~/CyberLab/crypto/dico_lab.txt --format=raw-md5 ~/CyberLab/crypto/fuite_lab.txt 2>&1 | tail -n 6; echo \"--- Resultats ---\"; john --show --format=raw-md5 ~/CyberLab/crypto/fuite_lab.txt 2>/dev/null",
                { cmd: "john --show --format=raw-md5 ~/CyberLab/crypto/fuite_lab.txt 2>/dev/null | grep -c soleil2024", expectContains: "1" },
                "John est le paquet « john ». Carol utilise une phrase longue absente du dico : elle ne doit pas apparaître."),
              term("Compare avec un hachage lent (bcrypt) et le rôle du sel",
                `<p>Montre en Python (passlib absent ? on utilise hashlib.scrypt, intégré) qu'un même mot de passe salé donne des empreintes différentes et coûteuses à vérifier.</p>`,
                "cat > ~/CyberLab/crypto/lent_demo.py <<'PYEOF'\nimport hashlib, os, time\ndef hache_lent(mdp, sel):\n    return hashlib.scrypt(mdp.encode(), salt=sel, n=16384, r=8, p=1, dklen=32)\nmdp = \"soleil2024\"\nsel_a, sel_b = os.urandom(16), os.urandom(16)\nt0 = time.time(); h_a = hache_lent(mdp, sel_a); dt = time.time() - t0\nh_b = hache_lent(mdp, sel_b)\nprint(f\"Un seul essai scrypt : {dt:.3f} s\")\nprint(\"Sels differents -> empreintes differentes :\", h_a != h_b)\nprint(\"A ce rythme : ~\", round(1/dt), \"essais/s (contre des milliards en MD5 GPU)\")\nPYEOF\npython3 ~/CyberLab/crypto/lent_demo.py",
                { cmd: "python3 ~/CyberLab/crypto/lent_demo.py", expectContains: "different" }),
              quiz("Pourquoi un attaquant préfère-t-il attaquer des empreintes obtenues par fuite plutôt que le formulaire de connexion ?",
                ["Parce que c'est plus rapide en ligne aussi", "Hors ligne : aucune limite de débit, aucun journal, parallélisation GPU — d'où l'importance des algorithmes lents", "Parce que le formulaire est chiffré", "Aucune raison"],
                1, "L'attaque en ligne est lente et visible ; l'attaque hors ligne sur des hashes volés est massive et silencieuse. Seuls le sel + la lenteur (argon2/bcrypt) et des mots de passe uniques/longts tiennent."),
              proj("Projet : analyse de la fuite simulée",
                `<p>Écris <code>~/CyberLab/crypto/analyse_fuite.md</code> : comptes tombés et pourquoi (mots de passe courts/prévisibles, algorithme rapide), compte résistant et pourquoi, et les 4 défenses à appliquer (argon2, sel unique, MFA, unicité des mots de passe).</p>`,
                "printf '# Analyse de la fuite simulee (lab)\\n\\nComptes compromis par dictionnaire : alice (soleil2024), bob (admin123!) — courts, chiffres/ponctuation previsibles, MD5 rapide sans sel.\\nCompte resistant : carol — phrase longue, absente des dictionnaires.\\n\\nDefenses : 1) argon2/bcrypt sale individuellement 2) MFA 3) mots de passe uniques via gestionnaire 4) revoquer/renouveler en cas de fuite.\\n' > ~/CyberLab/crypto/analyse_fuite.md; grep -qi argon2 ~/CyberLab/crypto/analyse_fuite.md && echo ANALYSE_OK",
                { cmd: "grep -i carol ~/CyberLab/crypto/analyse_fuite.md", expectContains: "carol" }),
            ],
            recap: "Dictionnaire contre MD5 non salé : la défaite est éclair. Contre scrypt salé : le mur tient. Tu sais pourquoi les deux comptent.",
          },
        ],
      },
    ],
  },

  // ===================================================================== M7 PENTEST AVANCÉ
  {
    id: "m7", title: "Pentest avancé et validation des défenses",
    desc: "sqlmap contre ton application de lab, lecture défensive de la post-exploitation, et rédaction d'un rapport de pentest professionnel. Toujours : périmètre = ton lab, mandat = tes règles d'engagement.",
    icon: "🎯", color: "#e879f9", level: "Expert",
    chapters: [
      {
        id: "m7-c1", title: "Automatisation offensive encadrée et restitution",
        lessons: [
          {
            id: "l70", title: "sqlmap contre l'application de lab (et sa correction vérifiée)", minutes: 20, xp: 100, level: "Expert",
            requires: ["sqlmap"], prereq: ["l51", "l62"],
            objectives: ["Lancer sqlmap contre son propre lab et lire son rapport", "Comprendre ce que l'automatisation apporte (et ses faux positifs)", "Valider la correction par retest automatisé"],
            theory: `<p><strong>sqlmap</strong> automatise ce que tu as fait à la main en leçon l51 : il détecte les paramètres injectables, identifie le type d'injection (boolean-based, time-based, UNION…), puis extrait des données — toujours, dans notre cadre, <strong>uniquement sur l'application de lab locale</strong>. Son intérêt professionnel : exhaustivité et reproductibilité. Sa limite : il ne comprend pas le contexte métier ; un humain interprète, priorise et prouve l'impact réel.</p>
            <h4>Le retest : la phase que tout le monde oublie</h4>
            <p>Un rapport sans retest est une promesse non vérifiée. Après correction (requête préparée), on <strong>relance exactement les mêmes tests</strong> : sqlmap doit conclure « not injectable » sur le paramètre corrigé. C'est cette boucle test → correctif → retest qui distingue un exercice d'un vrai travail d'assurance. Nous allons la vivre jusqu'au bout sur le lab.</p>`,
            steps: [
              term("Reviens à la version vulnérable du lab (copie de travail)",
                `<p>Remets la version vulnérable en service sur 8765 (l'originale est sauvegardée en lab_app_vulnerable.py) pour le test automatisé.</p>`,
                "pkill -f lab_app.py 2>/dev/null; sleep 1; nohup python3 ~/CyberLab/web/lab_app_vulnerable.py > ~/CyberLab/web/lab_app.log 2>&1 & sleep 2; curl -s -G \"http://127.0.0.1:8765/recherche\" --data-urlencode \"q=' OR '1'='1\" | grep -c '<li>'",
                { cmd: "curl -s \"http://127.0.0.1:8765/\" | grep -c Lab", expectContains: "1" }),
              term("Lance sqlmap contre le lab (borné, local, éthique)",
                `<p>sqlmap détecte l'injection sur le paramètre q, énumère les bases avec un niveau prudent (<code>--level=1 --risk=1</code>) et <code>--batch</code>. Objectif : prouver la faille, pas piller — on liste les produits.</p>`,
                "mkdir -p ~/CyberLab/web/sqlmap_out; sqlmap -u \"http://127.0.0.1:8765/recherche?q=test\" --batch --level=1 --risk=1 --threads=1 --output-dir=~/CyberLab/web/sqlmap_out --technique=U --dbs 2>&1 | tail -n 25",
                { cmd: "curl -s http://127.0.0.1:8765/ >/dev/null && echo lab-ok", expectContains: "lab-ok" },
                "Installe sqlmap via le gestionnaire. La sortie détaillée est dans ~/CyberLab/web/sqlmap_out."),
              term("Applique la correction et reteste avec sqlmap",
                `<p>Bascule sur la version corrigée (requêtes préparées), relance le même sqlmap : il doit conclure à l'absence d'injection exploitable.</p>`,
                "pkill -f lab_app 2>/dev/null; sleep 1; nohup python3 ~/CyberLab/web/lab_app.py > ~/CyberLab/web/lab_app.log 2>&1 & sleep 2; sqlmap -u \"http://127.0.0.1:8765/recherche?q=test\" --batch --level=1 --risk=1 --threads=1 --output-dir=~/CyberLab/web/sqlmap_out2 --technique=U 2>&1 | tail -n 12; echo \"--- Recherche normale toujours OK ? ---\"; curl -s \"http://127.0.0.1:8765/recherche?q=chocolat\" | grep -o '<li>[^<]*</li>'",
                { cmd: "curl -s \"http://127.0.0.1:8765/recherche?q=cafe\" | grep -c cafe", expectContains: "1" }),
              quiz("sqlmap conclut « not injectable » après correction. Que reste-t-il à faire avant de clore le finding ?",
                ["Rien, le logiciel tranche", "Documenter dans le rapport : preuve avant/après, recommandation, et retest tracé", "Relancer sqlmap en mode agressif sur Internet", "Supprimer le lab"],
                1, "Le finding se clôt avec la preuve (requêtes avant/après), la cause racine et le retest. L'outil informe ; le rapport décide."),
              proj("Projet : rapport de pentest du lab web",
                `<p>Rédige <code>~/CyberLab/web/rapport_pentest_web.md</code> au format professionnel : résumé exécutif (2 lignes non techniques), périmètre (127.0.0.1:8765), finding F1 (injection SQL : description, preuve, impact, CVSS indicatif, recommandation requête préparée, retest sqlmap OK), et section « limites » (ce qui n'a pas été testé).</p>`,
                "cat > ~/CyberLab/web/rapport_pentest_web.md <<'RPEOF'\n# Rapport de pentest — Application de lab CyberLearn\n\n## Resume executif\nL'application de laboratoire presentait une injection SQL permettant de lire l'ensemble des donnees exposees. Le correctif (requetes preparees) a ete applique et verifie par retest automatise.\n\n## Perimetre\n- Application : ~/CyberLab/web/lab_app.py (127.0.0.1:8765)\n- Techniques : manuelles (OR 1=1, UNION) + sqlmap borne (level 1)\n- Exclusions : tout systeme autre que le lab local\n\n## Finding F1 — Injection SQL (param. q)\n- Description : concatenation de la saisie dans la requete SQL.\n- Preuve : retour de toute la table ; lecture de sqlite_master via UNION.\n- Impact : divulgation complete des donnees lues par l'application.\n- Criticite indicative : elevee (CVSS ~7.5 dans un contexte reel simule).\n- Recommandation : requetes preparees ; moindre privilege du compte DB ; erreurs generiques.\n- Retest : sqlmap ne detecte plus d'injection ; recherche nominale fonctionnelle.\n\n## Limites\nTests limites a l'injection SQL du lab ; pas d'analyse exhaustive (XSS/SSRF traites en defense, pas en exploitation metier).\nRPEOF\ngrep -qi \"resume executif\" ~/CyberLab/web/rapport_pentest_web.md && echo RAPPORT_OK",
                { cmd: "grep -i 'Finding F1' ~/CyberLab/web/rapport_pentest_web.md", expectContains: "Finding" }),
            ],
            recap: "Attaque automatisée, correction, retest, rapport : tu as exécuté le cycle de pentest complet et traçable sur ton propre lab.",
          },
          {
            id: "l71", title: "Post-exploitation : lire l'attaque pour mieux défendre", minutes: 16, xp: 80, level: "Expert",
            requires: [], prereq: ["l70"],
            objectives: ["Comprendre les objectifs de la post-exploitation (éllevation, persistance, mouvement latéral) en lecture défensive", "Identifier les signaux système à surveiller (nouveaux comptes, tâches, services)", "Articuler attaque simulée et plan de détection"],
            theory: `<p>Obtenir un premier accès n'est jamais la fin pour un attaquant réel : il cherche ensuite à <strong>élever ses privilèges</strong> (de simple utilisateur à root), à <strong>persister</strong> (survivre aux redémarrages via services, tâches planifiées cron, clés SSH ajoutées), à se <strong>déplacer latéralement</strong> vers d'autres machines, et à <strong>exfiltrer</strong> des données. En formation défensive, étudier ces techniques <em>conceptuellement</em> sert à construire la détection correspondante — c'est le chaînon entre pentest et blue team.</p>
            <h4>Les signaux à surveiller (ce que tu vas vérifier en lab)</h4>
            <ul><li>Nouveaux comptes ou modifications de <code>/etc/passwd</code>, ajouts dans <code>~/.ssh/authorized_keys</code>.</li><li>Tâches planifiées inédites (<code>crontab -l</code>, <code>/etc/cron.d</code>), nouveaux services systemd.</li><li>Processus inhabituels, binaires setuid nouveaux, connexions sortantes vers des IP inconnues.</li><li>Modifications massives de fichiers ou écrasements de journaux (les journaux « qui se taisent » sont un signal).</li></ul>
            <p>Nous ne construirons <em>aucun</em> mécanisme de persistance sur ce parcours : nous apprendrons à les repérer. C'est la posture « purple team » : comprendre l'offensive pour instrumenter la défense.</p>`,
            steps: [
              term("Inventorie les points de persistance classiques sur ta machine",
                `<p>Liste crontab utilisateur et système, services activés liés à ton lab, et clés SSH présentes : l'inventaire de référence (« golden image ») contre lequel on compare.</p>`,
                "echo \"=== crontab utilisateur ===\"; crontab -l 2>/dev/null || echo \"(aucune)\"; echo \"=== /etc/cron.d ===\"; ls /etc/cron.d 2>/dev/null; echo \"=== cles SSH ===\"; ls -la ~/.ssh/ 2>/dev/null || echo \"(pas de dossier .ssh)\"; echo \"=== services enables (extrait) ===\"; systemctl list-unit-files --state=enabled --no-pager 2>/dev/null | head -n 8 || echo \"systemctl indisponible\"",
                { cmd: "ls /etc/cron.d >/dev/null 2>&1 && echo cron-ok || echo cron-ok", expectContains: "cron-ok" }),
              term("Constitue ta référence de détection (baseline)",
                `<p>Sauvegarde cet inventaire horodaté dans le lab : toute divergence future avec cette référence déclenche une investigation.</p>`,
                "{ echo \"BASELINE $(date '+%F %T')\"; echo \"--- crontab ---\"; crontab -l 2>/dev/null; echo \"--- .ssh ---\"; ls -la ~/.ssh 2>/dev/null; echo \"--- setuid /usr/bin ---\"; find /usr/bin -perm -4000 -type f 2>/dev/null; echo \"--- ecoutes ---\"; ss -tuln; } > ~/CyberLab/projets/baseline_securite.txt; wc -l ~/CyberLab/projets/baseline_securite.txt",
                { cmd: "head -n 1 ~/CyberLab/projets/baseline_securite.txt", expectContains: "BASELINE" }),
              quiz("Le journal d'authentification devient soudainement vide alors qu'un service tourne toujours. Interprétation défensive ?",
                ["Le système est propre", "Possible effacement de traces : les logs qui se taisent sont eux-mêmes un signal d'alerte (à corréler)", "La machine dort", "Bug d'affichage sans importance"],
                1, "Effacer les journaux est un geste classique de dissimulation. Un SIEM avec envoi distant protège précisément contre cela : les copies partent avant que l'attaquant ne les atteigne."),
              proj("Projet : plan de détection post-compromission",
                `<p>Écris <code>~/CyberLab/projets/plan_detection.md</code> : pour chaque signal de la leçon, la source du journal à surveiller, le seuil d'alerte, et l'action (confinement, investigation, révocation de clés).</p>`,
                "printf '# Plan de detection post-compromission\\n\\n| Signal | Source | Seuil | Action |\\n|---|---|---|---|\\n| Nouveau compte / cle SSH | auth.log, /etc/passwd | toute creation inattendue | investigation + revocation |\\n| Nouvelle tache cron / service | audits fichiers, journalctl | divergence vs baseline | confinement du compte |\\n| Connexion sortante inconnue | ss / journaux reseau | destination hors liste | blocage + analyse du processus |\\n| Arret des logs | SIEM / journal distant | absence > seuil | escalade immediate |\\n' > ~/CyberLab/projets/plan_detection.md; grep -qi baseline ~/CyberLab/projets/plan_detection.md && echo PLAN_OK",
                { cmd: "grep -i SIEM ~/CyberLab/projets/plan_detection.md", expectContains: "SIEM" }),
            ],
            recap: "Baseline constituée, signaux cartographiés : tu sais reconnaître une persistance et tu as le plan de détection qui va avec.",
          },
        ],
      },
    ],
  },
];

if (typeof module !== "undefined" && module.exports) module.exports = PART_B;
if (typeof window !== "undefined") { window.__CL_B = PART_B; }
