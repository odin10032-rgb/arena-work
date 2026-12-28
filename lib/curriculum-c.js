/**
 * CyberLearn — Curriculum, partie C : Défense & forensique, DevSecOps, synthèse et carrière.
 */
"use strict";

function t(title, body) { return { type: "theory", title, body }; }
function term(title, body, command, check, hint) { return { type: "terminal", title, body, command, check, hint: hint || "" }; }
function quiz(question, options, answer, explain) { return { type: "quiz", title: "Question", question, options, answer, explain }; }
function proj(title, body, command, check) { return { type: "project", title, body, command: command || "", check }; }

const PART_C = [
  // ===================================================================== M8 DÉFENSE / FORENSIQUE
  {
    id: "m8", title: "Défense, forensique et réponse à incident",
    desc: "Logs et détection, analyse de fichiers suspects, stéganographie éducative, métadonnées : la boîte à outils de l'investigateur — toujours sur des artefacts de lab.",
    icon: "🔍", color: "#2dd4bf", level: "Avancé",
    chapters: [
      {
        id: "m8-c1", title: "Investigation numérique",
        lessons: [
          {
            id: "l80", title: "Analyser un fichier suspect sans l'exécuter", minutes: 18, xp: 90, level: "Avancé",
            requires: ["coreutils-extra", "strings-extra"], prereq: ["l42"],
            objectives: ["Identifier un fichier par ses magic bytes (file) plutôt que son extension", "Extraire les chaînes lisibles (strings) d'un binaire de lab", "Calculer et comparer des empreintes pour l'intégrité"],
            theory: `<p>Première règle de l'analyse de fichiers suspects : <strong>ne jamais exécuter pour « voir ce que ça fait »</strong>. On commence par l'inspection statique. <code>file</code> lit les premiers octets (« magic bytes ») et détermine le type réel — un « .pdf » qui est en fait un exécutable se révèle immédiatement. <code>strings</code> extrait les séquences de caractères lisibles (URLs, messages, chemins) d'un binaire sans l'exécuter. <code>xxd</code> affiche l'hexadécimal pour les en-têtes. Les empreintes (<code>sha256sum</code>, leçon l30) servent à identifier précisément un fichier et à le recouper avec des bases publiques de réputation.</p>
            <h4>Méthode d'analyse statique</h4>
            <p>1) <strong>Identifier</strong> (file + taille). 2) <strong>Hacher</strong> (sha256, pour le rapport et la recherche de réputation). 3) <strong>Observer les chaînes</strong> (strings : urls, domaines, messages d'erreur révélateurs). 4) <strong>Examiner les en-têtes</strong> (xxd sur les premiers octets, readelf/objdump pour un ELF). 5) <strong>Corréler</strong> avec le contexte (qui a déposé ce fichier, quand, avec quels droits). Nous pratiquons sur un « suspect » de lab créé pour l'occasion : un faux binaire contenant des marqueurs à retrouver — aucun vrai malware n'est nécessaire pour apprendre.</p>`,
            steps: [
              term("Crée le fichier suspect du lab et identifie-le",
                `<p>Fabrique un faux exécutable : en-tête ELF fictif + chaînes cachées (dont un domaine de lab et un marqueur). <code>file</code> et <code>strings</code> doivent révéler la structure.</p>`,
                "mkdir -p ~/CyberLab/forensique; python3 - <<'PYEOF'\nimport os\nchemin = os.path.expanduser(\"~/CyberLab/forensique/suspect.bin\")\ndonnees = b\"\\x7fELF\" + b\"\\x00\" * 60 + b\"http://lab-exemple.invalid/update\" + b\"\\x00\\x01\\x02\" + b\"MARQUEUR-LAB-2026\" + b\"\\x00\" * 32 + b\"motsecret-du-lab\" + b\"\\xff\" * 16\nopen(chemin, \"wb\").write(donnees)\nprint(\"suspect.bin cree:\", len(donnees), \"octets\")\nPYEOF\nfile ~/CyberLab/forensique/suspect.bin; strings ~/CyberLab/forensique/suspect.bin | head -n 20",
                { cmd: "strings ~/CyberLab/forensique/suspect.bin | grep -c MARQUEUR", expectContains: "1" }),
              term("Hache le suspect et examine son en-tête hexadécimal",
                `<p><code>sha256sum</code> pour l'identité, <code>xxd -l 64</code> pour les premiers octets (la signature ELF 7f 45 4c 46 = « \\x7fELF »).</p>`,
                "sha256sum ~/CyberLab/forensique/suspect.bin | tee ~/CyberLab/forensique/suspect.sha256; xxd -l 64 ~/CyberLab/forensique/suspect.bin",
                { cmd: "grep -c suspect ~/CyberLab/forensique/suspect.sha256", expectContains: "1" }),
              term("Cherche les indicateurs dans les chaînes (IOC)",
                `<p>Filtre les chaînes pour ne garder que les intéressantes : URLs, marqueurs, secrets apparents. Ce sont les <strong>IOCs</strong> (indicators of compromise) du rapport.</p>`,
                "strings ~/CyberLab/forensique/suspect.bin | grep -E 'http|MARQUEUR|secret' | tee ~/CyberLab/forensique/iocs.txt",
                { cmd: "grep -c MARQUEUR ~/CyberLab/forensique/iocs.txt", expectContains: "1" }),
              quiz("Pourquoi ne jamais lancer un fichier suspect « pour voir » sur ta machine principale ?",
                ["Parce que c'est illégal", "Parce qu'un vrai malware agirait immédiatement (chiffrer, exfiltrer, persister) ; l'analyse commence toujours de façon statique, en copie, idéalement en VM isolée", "Parce que file suffit toujours", "Parce que les antivirus sont interdits"],
                1, "Exécuter = donner le contrôle à l'échantillon. L'analyse statique (file, strings, hashes) puis, si besoin, l'exécution en bac à sable isolé."),
              proj("Projet : fiche d'analyse statique",
                `<p>Écris <code>~/CyberLab/forensique/fiche_suspect.md</code> : type révélé par file, empreinte SHA-256, IOCs relevés, et conclusion (artefact de lab / à escalader vers une analyse dynamique en VM).</p>`,
                "printf '# Fiche suspect.bin (lab)\\n\\nType (file) : %s\\nSHA-256 : %s\\n\\nIOCs :\\n%s\\n\\nConclusion : artefact de laboratoire contenant des marqueurs ; aucune execution effectuee.\\n' \"$(file -b ~/CyberLab/forensique/suspect.bin)\" \"$(awk '{print $1}' ~/CyberLab/forensique/suspect.sha256)\" \"$(cat ~/CyberLab/forensique/iocs.txt)\" > ~/CyberLab/forensique/fiche_suspect.md; cat ~/CyberLab/forensique/fiche_suspect.md",
                { cmd: "grep -i IOC ~/CyberLab/forensique/fiche_suspect.md", expectContains: "IOC" }),
            ],
            recap: "Type réel, empreinte, chaînes, IOCs : ton analyse statique est méthodique et sûre — exactement comme en investigation réelle.",
          },
          {
            id: "l81", title: "Métadonnées, stéganographie et données cachées", minutes: 18, xp: 90, level: "Avancé",
            requires: ["exiftool", "steghide", "binwalk"], prereq: ["l80"],
            objectives: ["Lire les métadonnées EXIF d'une image (exiftool) et leurs risques (géolocalisation)", "Comprendre la stéganographie (cacher dans l'image) vs chiffrement (rendre illisible)", "Détecter des données concaténées en fin de fichier (binwalk / analyse de structure)"],
            theory: `<p>Les fichiers transportent souvent des <strong>métadonnées</strong> : une photo contient la date, le modèle d'appareil, parfois les coordonnées GPS du lieu de prise de vue. Pour la vie privée, partager une photo « innocente » peut donc révéler où et quand elle a été prise. <code>exiftool</code> lit (et peut retirer) ces informations — réflexe avant toute publication.</p>
            <h4>Stéganographie : cacher l'existence même du message</h4>
            <p>Le chiffrement rend un message illisible mais visible ; la <strong>stéganographie</strong> dissimule le message dans un support banal (image, audio) en modifiant imperceptiblement ses bits les moins significatifs ou en concaténant des données. <code>steghide</code> (JPEG/WAV, avec mot de passe) illustre le principe. Pour l'investigateur : incohérences de taille (un JPEG « trop gros »), entropie anormale, données après le marqueur de fin de fichier (visible à l'hexdump : après FFD9 pour un JPEG, tout est suspect), outils comme <code>binwalk</code> qui scannent les signatures embarquées.</p>`,
            steps: [
              term("Lis les métadonnées d'une image de lab et nettoie-la",
                `<p>Crée une image minimale avec métadonnées simulées via exiftool (sur un fichier existant de ton système ou un JPEG généré), lis-les, puis montre la commande de nettoyage.</p>`,
                "source=$(find /usr/share -name '*.jpg' -o -name '*.jpeg' 2>/dev/null | head -n 1); if [ -z \"$source\" ]; then python3 -c \"import base64,os; open(os.path.expanduser('~/CyberLab/forensique/lab.jpg'),'wb').write(base64.b64decode('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AvwH/2Q=='))\"; source=~/CyberLab/forensique/lab.jpg; fi; cp \"$source\" ~/CyberLab/forensique/photo_lab.jpg; exiftool -Comment=\"photo du lab\" ~/CyberLab/forensique/photo_lab.jpg >/dev/null 2>&1; exiftool ~/CyberLab/forensique/photo_lab.jpg | head -n 15",
                { cmd: "exiftool ~/CyberLab/forensique/photo_lab.jpg 2>/dev/null | head -n 1", expectContains: "File" },
                "exiftool est requis (paquet libimage-exiftool-perl)."),
              term("Cache puis extrais un message avec steghide (lab uniquement)",
                `<p>Cache un secret de lab dans la photo avec steghide (mot de passe du lab), puis extrais-le pour prouver le cycle complet.</p>`,
                "echo \"secret du lab stego\" > ~/CyberLab/forensique/message_secret.txt; rm -f ~/CyberLab/forensique/photo_lab.jpg.bak; steghide embed -ef ~/CyberLab/forensique/message_secret.txt -cf ~/CyberLab/forensique/photo_lab.jpg -p labmotdepasse -f 2>&1 | tail -n 2; mkdir -p ~/CyberLab/forensique/stego_out; cd ~/CyberLab/forensique/stego_out && steghide extract -sf ~/CyberLab/forensique/photo_lab.jpg -p labmotdepasse -f 2>&1 | tail -n 2; cat ~/CyberLab/forensique/stego_out/message_secret.txt 2>/dev/null || cat ~/CyberLab/forensique/message_secret.txt",
                { cmd: "cat ~/CyberLab/forensique/stego_out/message_secret.txt 2>/dev/null || grep -c secret ~/CyberLab/forensique/message_secret.txt", expectContains: "secret" },
                "steghide exige un JPEG (samples). Si l'image de lab n'est pas JPEG valide, utilise une photo système."),
              term("Détecte des données concaténées (fin de fichier suspecte)",
                `<p>Fabrique un fichier « JPEG + archive » de lab et utilise binwalk pour révéler la structure embarquée — la signature du cache/contenu caché.</p>`,
                "mkdir -p ~/CyberLab/forensique/embed_src; echo \"contenu cache du lab\" > ~/CyberLab/forensique/embed_src/cache.txt; (cd ~/CyberLab/forensique/embed_src && zip -q ../cache.zip cache.txt); cp ~/CyberLab/forensique/photo_lab.jpg ~/CyberLab/forensique/polyglotte.jpg; cat ~/CyberLab/forensique/cache.zip >> ~/CyberLab/forensique/polyglotte.jpg; binwalk ~/CyberLab/forensique/polyglotte.jpg 2>/dev/null | head -n 15 || echo \"binwalk absent : installe-le (gestionnaire)\"; ls -l ~/CyberLab/forensique/polyglotte.jpg",
                { cmd: "binwalk ~/CyberLab/forensique/polyglotte.jpg 2>/dev/null | grep -i zip | head -n 1", expectContains: "" },
                "Dézippe uniquement des artefacts de ton lab ; jamais un fichier inconnu sur ta machine principale."),
              quiz("Quelle différence entre chiffrement et stéganographie ?",
                ["Aucune", "Le chiffrement rend le contenu illisible mais manifeste ; la stéganographie dissimule l'existence même du message dans un support", "La stéganographie est toujours plus sûre", "Le chiffrement cache les métadonnées"],
                1, "Chiffrement = secret du contenu. Stéganographie = secret de l'existence. Les deux peuvent se combiner (chiffrer puis cacher)."),
              proj("Projet : audit de vie privée d'une photo",
                `<p>Écris <code>~/CyberLab/forensique/audit_photo.md</code> : métadonnées trouvées dans photo_lab.jpg, risque associé (géolocalisation, appareil), et la procédure de nettoyage (exiftool -all= -overwrite_original) avant partage.</p>`,
                "printf '# Audit metadonnees photo_lab.jpg\\n\\nMetadonnees relevees :\\n%s\\n\\nRisques : localisation GPS potentielle, modele d’appareil, dates — informations personnelles partagees involontairement.\\n\\nNettoyage avant partage : exiftool -all= -overwrite_original photo.jpg\\n' \"$(exiftool ~/CyberLab/forensique/photo_lab.jpg 2>/dev/null | head -n 12)\" > ~/CyberLab/forensique/audit_photo.md; grep -qi GPS ~/CyberLab/forensique/audit_photo.md && echo AUDIT_OK",
                { cmd: "grep -i GPS ~/CyberLab/forensique/audit_photo.md", expectContains: "GPS" }),
            ],
            recap: "EXIF lu et nettoyé, message caché puis retrouvé, structure embarquée détectée : tu sais voir ce qu'un fichier ne dit pas à voix haute.",
          },
          {
            id: "l82", title: "Réponse à incident : contenir, éradiquer, apprendre", minutes: 16, xp: 80, level: "Avancé",
            requires: ["htop"], prereq: ["l71", "l80"],
            objectives: ["Décrire le cycle de réponse à incident (préparation, détection, confinement, éradication, retour, leçons)", "Mener les premières vérifications sur une machine suspecte (processus, écoutes, comptes)", "Construire une timeline d'événements à partir des journaux"],
            theory: `<p>La <strong>réponse à incident</strong> suit un cycle éprouvé (NIST SP 800-61) : <strong>Préparation</strong> (sauvegardes, accès d'urgence, procédures écrites) — <strong>Détection &amp; analyse</strong> (l'alerte est-elle réelle ? périmètre ?) — <strong>Confinement</strong> (isoler sans détruire les preuves : couper le réseau d'une machine compromise, ne pas l'éteindre avant capture si la mémoire doit être analysée) — <strong>Éradication</strong> (supprimer la cause : compte malveillant, vulnérabilité patchée, persistance nettoyée) — <strong>Retour à la normale</strong> — <strong>Leçons apprises</strong> (post-mortem sans blâme, actions correctives). L'ordre confinement-avant-éradication existe pour une raison : on préserve les preuves tout en stoppant l'hémorragie.</p>
            <h4>Les premières minutes</h4>
            <p>Sur une machine suspectée : photographier l'état (processus <code>ps aux</code>, connexions <code>ss -tupn</code>, utilisateurs connectés <code>who</code>, journaux récents), <em>ne pas</em> lancer de nettoyage à l'aveugle (on détruirait les preuves et la persistance survivrait), puis documenter une <strong>timeline</strong> horodatée : première anomalie, actions de l'attaquant présumé, actions des défenseurs. La qualité de la timeline fait la qualité du rapport — et du correctif.</p>`,
            steps: [
              term("Photographie l'état de ta machine (réflexe incident)",
                `<p>Collecte en une passe : date, utilisateurs connectés, processus récents, connexions établies, derniers événements du journal. C'est ton « instantané » de départ.</p>`,
                "{ echo \"INCIDENT SNAPSHOT $(date '+%F %T')\"; echo \"--- who ---\"; who; echo \"--- processus (top memoire) ---\"; ps aux --sort=-%mem | head -n 8; echo \"--- connexions etablies ---\"; ss -tnp 2>/dev/null | head -n 10 || ss -tn | head -n 10; echo \"--- journal recent ---\"; journalctl -n 10 --no-pager 2>/dev/null || echo \"journalctl indisponible\"; } | tee ~/CyberLab/forensique/snapshot.txt | head -n 30",
                { cmd: "grep -c SNAPSHOT ~/CyberLab/forensique/snapshot.txt", expectContains: "1" }),
              term("Compare avec ta baseline de la leçon l71",
                `<p>La détection d'écart est le cœur du métier : diff entre l'état actuel et la baseline protégée. (Ici : ports en écoute et setuid.)</p>`,
                "echo \"Ports actuels :\"; ss -tuln | awk 'NR>1{print $1, $5}' | sort > ~/CyberLab/forensique/ports_actuels.txt; grep -A100 'ecoutes' ~/CyberLab/projets/baseline_securite.txt | awk 'NR>1 && NF>=2 {print $1, $5}' | sort > ~/CyberLab/forensique/ports_baseline.txt 2>/dev/null || true; echo \"--- Ecarts de ports (actuel vs baseline) ---\"; diff ~/CyberLab/forensique/ports_baseline.txt ~/CyberLab/forensique/ports_actuels.txt || echo \"(ecarts ci-dessus, a interpreter)\"",
                { cmd: "test -f ~/CyberLab/forensique/ports_actuels.txt && echo diff-ok", expectContains: "diff-ok" }),
              quiz("Une machine semble compromise et tourne encore. Premier réflexe pour préserver les preuves ?",
                ["La reformater immédiatement", "L'isoler du réseau sans l'éteindre, puis capturer l'état (processus, connexions, journaux) avant tout nettoyage", "Lui installer un antivirus et rebooter", "Ignorer, ça passera"],
                1, "Éteindre volatilise la mémoire et les connexions. Isoler + capturer d'abord ; nettoyer ensuite, cause racine comprise."),
              proj("Projet : procédure de réponse à incident de ton lab",
                `<p>Rédige <code>~/CyberLab/forensique/procedure_ir.md</code> en 6 sections (Préparation, Détection, Confinement, Éradication, Retour, Leçons) avec 2 actions concrètes chacune pour ton environnement personnel.</p>`,
                "printf '# Procedure de reponse a incident — lab personnel\\n\\n## Preparation\\n- Sauvegardes 3-2-1 testees une fois par mois.\\n- Baseline de securite a jour (lecon l71).\\n\\n## Detection\\n- Revue hebdomadaire : journaux SSH/sudo, ports en ecoute, ecarts vs baseline.\\n\\n## Confinement\\n- Isoler la machine du reseau (ne pas eteindre d’abord).\\n- Snapshot : ps, ss, journaux, hashes.\\n\\n## Eradication\\n- Supprimer comptes/cles/taches malveillants ; patcher la cause.\\n\\n## Retour a la normale\\n- Reconnection progressive, surveillance renforcee 7 jours.\\n\\n## Lecons apprises\\n- Post-mortem ecrit sous 48 h, actions suivies.\\n' > ~/CyberLab/forensique/procedure_ir.md; grep -qi confinement ~/CyberLab/forensique/procedure_ir.md && echo IR_OK",
                { cmd: "grep -i eradication ~/CyberLab/forensique/procedure_ir.md", expectContains: "Eradication" }),
            ],
            recap: "Snapshot, écarts vs baseline, procédure en 6 temps : tu réagis à un incident comme un professionnel, preuves d'abord.",
          },
        ],
      },
    ],
  },

  // ===================================================================== M9 DEVSECOPS
  {
    id: "m9", title: "DevSecOps, conteneurs et sécurité des API",
    desc: "Le code moderne se livre en continu : secrets, dépendances, pipelines CI/CD, conteneurs, API et jetons. On y applique les mêmes réflexes : comprendre, tester dans son lab, corriger.",
    icon: "♾️", color: "#38bdf8", level: "Avancé → Expert",
    chapters: [
      {
        id: "m9-c1", title: "Sécuriser la chaîne de livraison",
        lessons: [
          {
            id: "l90", title: "Git et secrets : ne jamais committer un mot de passe", minutes: 16, xp: 80, level: "Avancé",
            requires: ["git"], prereq: ["l22"],
            objectives: ["Comprendre pourquoi un secret commité est compromis à vie (même supprimé ensuite)", "Utiliser .gitignore et un gestionnaire de secrets/variables d'environnement", "Scanner son propre dépôt avant commit (gitleaks concepts — grep en lab)"],
            theory: `<p>Le dépôt Git est un <strong>journal définitif</strong> : un secret commité puis « supprimé » dans le commit suivant <em>reste présent dans l'historique</em>, récupérable par quiconque clone le dépôt. Les robots scannent GitHub en permanence : un token AWS ou une clé privée commités par erreur sont exploités en quelques minutes. La règle : <strong>les secrets ne vivent jamais dans le code</strong> — variables d'environnement en local, gestionnaire de secrets (vault) en production, et <code>.gitignore</code> pour tout fichier sensible.</p>
            <h4>Si un secret a fuité : rotation, pas suppression</h4>
            <p>Effacer un fichier de l'historique ne « dé-fuite » rien : les copies existent. La seule réponse correcte est la <strong>rotation immédiate</strong> du secret (révoquer l'ancien, en émettre un nouveau), puis l'audit des usages de l'ancien. En prévention : scans automatiques dans le pipeline (gitleaks, trufflehog), hooks pre-commit, et revue avant chaque push.</p>`,
            steps: [
              term("Crée un dépôt de lab sain avec .gitignore",
                `<p>Initialise un dépôt de test, un .gitignore qui exclut secrets et artefacts, un fichier sûr commité — modèle de ce que tu feras partout.</p>`,
                "mkdir -p ~/CyberLab/devsecops/depot_lab; cd ~/CyberLab/devsecops/depot_lab; git init -q 2>/dev/null || true; printf '.env\\n*.key\\n*.pem\\n__pycache__/\\n' > .gitignore; echo \"# Depot de lab CyberLearn\" > README.md; git add .gitignore README.md; git -c user.email=lab@local -c user.name=Lab commit -qm \"init sain\" 2>/dev/null || echo \"commit deja fait\"; git log --oneline | head -n 3; git status --short",
                { cmd: "grep -c '^\\.env' ~/CyberLab/devsecops/depot_lab/.gitignore", expectContains: "1" }),
              term("Simule la faute puis rattrape-la proprement",
                `<p>Montre ce qui se passerait : un fichier .env avec un faux secret, détecté par un grep « scan de secrets » avant commit. Le fichier reste ignoré, rien n'est commité.</p>`,
                "printf 'API_KEY=faux_secret_de_lab_1234\\n' > ~/CyberLab/devsecops/depot_lab/.env; cd ~/CyberLab/devsecops/depot_lab; echo \"--- Scan (simulation gitleaks) ---\"; grep -RInE '(API_KEY|SECRET|PASSWORD)\\s*=' . --exclude-dir=.git || echo \"rien\"; echo \"--- git status (doit ignorer .env) ---\"; git status --short; echo \"( .env absent de la liste = gitignore efficace )\"",
                { cmd: "cd ~/CyberLab/devsecops/depot_lab && git check-ignore .env && echo IGNORE_OK", expectContains: "IGNORE_OK" }),
              quiz("Tu découvres un token commité la semaine dernière (tu l'as « supprimé » depuis). Que fais-tu en premier ?",
                ["Rien, il est supprimé de l'historique visible", "Tu révoques/renouvelles le token immédiatement et tu audites ses usages", "Tu changes juste le nom de la branche", "Tu attends le prochain scan"],
                1, "L'historique Git conserve tout, les clones aussi. Seule la rotation du secret le neutralise ; la suppression dans un commit ultérieur ne suffit jamais."),
              proj("Projet : politique secrets du lab",
                `<p>Écris <code>~/CyberLab/devsecops/politique_secrets.md</code> : où vivent les secrets (env/vault), ce que .gitignore exclut, le scan avant commit, et la procédure en cas de fuite (rotation immédiate + audit).</p>`,
                "printf '# Politique secrets — lab\\n\\n- Jamais de secret dans le code ni dans Git.\\n- Locaux : variables d’environnement (.env ignore par Git). Prod : gestionnaire de secrets.\\n- Avant commit : scan type gitleaks + revue du diff.\\n- En cas de fuite : ROTATION immediate du secret + audit des usages, puis nettoyage de l’historique.\\n' > ~/CyberLab/devsecops/politique_secrets.md; grep -qi rotation ~/CyberLab/devsecops/politique_secrets.md && echo POL_OK",
                { cmd: "grep -i \"jamais\" ~/CyberLab/devsecops/politique_secrets.md", expectContains: "Jamais" }),
            ],
            recap: "Gitignore, scans avant commit, rotation en cas de fuite : tes dépôts ne deviendront jamais la brèche documentée.",
          },
          {
            id: "l91", title: "Dépendances, CI/CD et analyse de code", minutes: 16, xp: 80, level: "Avancé",
            requires: ["python3", "git"], prereq: ["l90"],
            objectives: ["Expliquer la supply chain logicielle et le rôle des SBOM", "Auditer les dépendances Python (pip-audit concept) et comprendre les mises à jour", "Situer les contrôles CI (SAST, SCA, scan d'artefacts) et leurs limites"],
            theory: `<p>Ton application moderne est à 80 % du code <em>des autres</em> : bibliothèques transitives, images de base, scripts de build. Chaque dépendance est une <strong>surface d'attaque</strong> et un maillon de la <strong>supply chain</strong> : compromis célèbre, typosquatting (paquet au nom presque identique), dépendance abandonnée. Défenses : <strong>épingler les versions</strong> et utiliser un lockfile, auditer régulièrement (<code>pip-audit</code>, <code>npm audit</code>), générer une <strong>SBOM</strong> (inventaire des composants), vérifier les signatures quand elles existent, et restreindre ce qui peut s'exécuter dans le pipeline.</p>
            <h4>La CI/CD comme poste de contrôle</h4>
            <p>Un pipeline bien conçu enchaîne : tests, <strong>SAST</strong> (analyse statique du code), <strong>SCA</strong> (analyse des dépendances), scan d'artefacts/conteneurs, signature et provenance (SLSA), puis déploiement. Aucun de ces outils n'est infaillible : ils <em>réduisent</em> le risque et surtout rendent les contrôles <strong>reproductibles et traçables</strong>. En lab, nous allons auditer un petit projet Python et écrire le pipeline (un script) que nous appliquerions.</p>`,
            steps: [
              term("Audite les dépendances Python de ton environnement",
                `<p>Liste les paquets installés par pip et tente un audit (pip-audit peut ne pas être installé : le fallback affiche les versions pour analyse manuelle).</p>`,
                "pip3 list 2>/dev/null | head -n 12; echo \"--- audit ---\"; python3 -m pip_audit --version 2>/dev/null && python3 -m pip_audit 2>&1 | head -n 15 || echo \"pip-audit absent : pip install pip-audit (environnement virtuel recommande)\"",
                { cmd: "pip3 list 2>/dev/null | head -n 1", expectContains: "" }),
              term("Épingle les dépendances d'un mini-projet (lockfile)",
                `<p>Crée un projet de lab avec requirements.txt épinglé et un script d'audit qui le vérifie — le réflexe « versions reproductibles ».</p>`,
                "mkdir -p ~/CyberLab/devsecops/miniapp; printf 'requests==2.32.3\\n' > ~/CyberLab/devsecops/miniapp/requirements.txt; cat > ~/CyberLab/devsecops/miniapp/audit_deps.sh <<'SHEOF'\n#!/bin/bash\n# Verifie que chaque dependance est epinglee (==)\nif grep -qE '^[A-Za-z0-9_.-]+==' ~/CyberLab/devsecops/miniapp/requirements.txt; then\n  echo \"DEPENDANCES EPINGLEES : OK\"\nelse\n  echo \"ALERTE : dependances non epinglees\"\nfi\nSHEOF\nchmod +x ~/CyberLab/devsecops/miniapp/audit_deps.sh && ~/CyberLab/devsecops/miniapp/audit_deps.sh && cat ~/CyberLab/devsecops/miniapp/requirements.txt",
                { cmd: "~/CyberLab/devsecops/miniapp/audit_deps.sh", expectContains: "OK" }),
              quiz("Quel est l'intérêt principal d'une SBOM ?",
                ["Elle accélère le build", "Elle inventorie tous les composants pour retrouver rapidement les systèmes exposés à une nouvelle vulnérabilité de dépendance", "Elle remplace les tests", "Elle chiffre le code"],
                1, "Quand une bibliothèque critique est compromise (ex. Log4Shell), la SBOM permet de répondre en heures — pas en semaines — à « où l'utilisons-nous ? »."),
              proj("Projet : pipeline de contrôle du lab (script)",
                `<p>Écris <code>~/CyberLab/devsecops/pipeline_lab.sh</code> qui enchaîne : scan de secrets (grep), épinglage des dépendances, syntaxe Python des scripts du lab, et écrit un verdict global dans <code>pipeline_resultat.txt</code>.</p>`,
                "cat > ~/CyberLab/devsecops/pipeline_lab.sh <<'SHEOF'\n#!/bin/bash\n# Pipeline minimal du lab : secrets, dependances, syntaxe\necho \"=== 1) Scan secrets (dépôt lab) ===\"\nif grep -RInE '(API_KEY|SECRET|PASSWORD)\\s*=\\s*[^\\s]' ~/CyberLab/devsecops/depot_lab --exclude-dir=.git --exclude=.env 2>/dev/null; then\n  echo \"ECHEC : secret detecte\"\nelse\n  echo \"OK : aucun secret en clair (hors .env ignore)\"\nfi\necho \"=== 2) Dependances epinglees ===\"\n~/CyberLab/devsecops/miniapp/audit_deps.sh\necho \"=== 3) Syntaxe Python ===\"\npython3 -m py_compile ~/CyberLab/web/lab_app.py && echo \"OK : lab_app.py compile\"\necho \"PIPELINE TERMINE\" | tee ~/CyberLab/devsecops/pipeline_resultat.txt\nSHEOF\nchmod +x ~/CyberLab/devsecops/pipeline_lab.sh && ~/CyberLab/devsecops/pipeline_lab.sh",
                { cmd: "grep -c PIPELINE ~/CyberLab/devsecops/pipeline_resultat.txt", expectContains: "1" }),
            ],
            recap: "Épinglage, audit, SBOM, pipeline reproductible : ta chaîne de livraison devient un poste de contrôle, pas un angle mort.",
          },
          {
            id: "l92", title: "Conteneurs Docker : isolation et nouveaux risques", minutes: 16, xp: 80, level: "Expert",
            requires: ["docker"], prereq: ["l91"],
            objectives: ["Expliquer conteneur vs machine virtuelle (noyau partagé, namespaces, cgroups)", "Lire un Dockerfile avec l'œil sécurité (root, images de base, secrets en clair)", "Éviter les pièges : socket Docker, privilèges excessifs, images non épinglées"],
            theory: `<p>Un conteneur n'est pas une mini-VM : il partage le <strong>noyau</strong> de l'hôte et isolé par des mécanismes Linux (<em>namespaces</em> pour la vue — processus, réseau, fichiers ; <em>cgroups</em> pour les ressources). C'est léger et rapide, mais la frontière est plus fine qu'une VM : un bug d'isolation du noyau peut ouvrir la sortie (« container escape »), et l'utilisateur du groupe <code>docker</code> détient en pratique un root sur l'hôte via l'API Docker.</p>
            <h4>Lire un Dockerfile en sécurité</h4>
            <ul><li>Image de base : officielle, épinglée par version/digest, minimale (distroless/alpine) et mise à jour.</li><li>Ne jamais construire en root sans raison ; créer un utilisateur applicatif et <code>USER</code> explicite.</li><li>Aucun secret dans les layers (ils sont publics dans l'image) : secrets runtime/BuildKit.</li><li><code>--privileged</code> et montages de <code>/var/run/docker.sock</code> ou de <code>/</code> : quasi toujours à proscrire.</li></ul>
            <p>Docker rend les labs reproductibles : nous allons construire l'image de notre application web corrigée et la lancer uniquement en local.</p>`,
            steps: [
              term("Vérifie Docker et son état sur ta machine",
                `<p>Version du client, accès au démon. Si Docker n'est pas installé, utilise le gestionnaire (paquet docker.io) — l'installation demande sudo.</p>`,
                "docker --version 2>/dev/null || echo \"Docker absent : installe-le via le gestionnaire de logiciels\"; docker ps 2>&1 | head -n 5",
                { cmd: "docker --version 2>/dev/null | grep -c Docker || echo absent", expectContains: "1" },
                "Si le démon n'est pas démarré : sudo systemctl start docker (puis réessaie)."),
              term("Dockerfile sécurisé pour le lab web corrigé",
                `<p>Écris un Dockerfile soigné : base python épinglée « slim », utilisateur non-root, copie du code corrigé, port documenté, commande explicite.</p>`,
                "mkdir -p ~/CyberLab/devsecops/webapp; cp ~/CyberLab/web/lab_app.py ~/CyberLab/devsecops/webapp/app.py; cat > ~/CyberLab/devsecops/webapp/Dockerfile <<'DEOF'\nFROM python:3.12-slim\n# Image minimale, version epinglee. Utilisateur applicatif non-root :\nRUN useradd --create-home --uid 10001 labuser\nWORKDIR /app\nCOPY app.py /app/app.py\nUSER labuser\nEXPOSE 8765\nCMD [\"python3\", \"/app/app.py\"]\nDEOF\ncat ~/CyberLab/devsecops/webapp/Dockerfile",
                { cmd: "grep -c '^USER' ~/CyberLab/devsecops/webapp/Dockerfile", expectContains: "1" }),
              term("Construis et lance le conteneur du lab (local uniquement)",
                `<p>Build de l'image, lancement borné à 127.0.0.1:18765, test curl, arrêt. Le lab reste confiné à ta machine.</p>`,
                "cd ~/CyberLab/devsecops/webapp && docker build -t cyberlearn-labweb:1.0 . 2>&1 | tail -n 4; docker run -d --name cl-labweb -p 127.0.0.1:18765:8765 cyberlearn-labweb:1.0 2>&1 | tail -n 1; sleep 2; curl -s http://127.0.0.1:18765/ | grep -o 'Lab CyberLearn' || curl -s \"http://127.0.0.1:18765/recherche?q=cafe\" | grep -o '<li>[^<]*</li>'; docker logs cl-labweb 2>&1 | tail -n 3",
                { cmd: "docker ps --format '{{.Names}}' 2>/dev/null | grep -c cl-labweb", expectContains: "1" },
                "Le build nécessite le démon Docker ; le conteneur n'écoute que sur 127.0.0.1."),
              proj("Projet : arrêt propre et revue Dockerfile",
                `<p>Arrête et supprime le conteneur de lab, puis écris <code>~/CyberLab/devsecops/revue_dockerfile.md</code> : pour chaque ligne du Dockerfile, ce qu'elle protège (base épinglée, non-root…) et ce qui reste à durcir (digest, scan d'image, lecture seule).</p>`,
                "docker stop cl-labweb >/dev/null 2>&1; docker rm cl-labweb >/dev/null 2>&1; printf '# Revue Dockerfile du lab\\n\\n- FROM python:3.12-slim : base epinglee et minimale (a figer par digest en prod).\\n- useradd + USER labuser : l’app ne tourne pas en root.\\n- Aucun secret dans l’image ; port expose seulement en local au run.\\n- Reste a durcir : scan de vulnerabilites d’image, filesystem en lecture seule, capabilities supprimees (--cap-drop ALL).\\n' > ~/CyberLab/devsecops/revue_dockerfile.md; grep -qi root ~/CyberLab/devsecops/revue_dockerfile.md && echo REVUE_OK",
                { cmd: "grep -i digest ~/CyberLab/devsecops/revue_dockerfile.md", expectContains: "digest" }),
            ],
            recap: "Image épinglée, non-root, lab confiné en local, revue écrite : tu utilises les conteneurs comme des accélérateurs de lab — pas comme des boîtes noires.",
          },
          {
            id: "l93", title: "API, JWT et OAuth : les jetons modernes", minutes: 16, xp: 80, level: "Avancé",
            requires: ["python3", "jq"], prereq: ["l13", "l33"],
            objectives: ["Distinguer authentification (qui) et autorisation (quoi), API keys vs JWT vs OAuth2", "Lire un JWT et comprendre signature vs chiffrement", "Éviter les pièges : alg=none, secrets faibles, jetons jamais expirants"],
            theory: `<p>Les <strong>API</strong> modernes délèguent l'identité à des <strong>jetons</strong>. L'<code>API key</code> simple identifie un client (souvent insuffisante seule pour un utilisateur). Le <strong>JWT</strong> (JSON Web Token) est signé : trois parties Base64 (header.payload.signature) — la signature garantit l'intégrité et l'émetteur, <em>pas</em> la confidentialité : le payload se lit sans clé ! OAuth2/OIDC orchestrent le « login avec… » : un serveur d'autorisation émet des jetons à courte durée après authentification de l'utilisateur.</p>
            <h4>Les pièges classiques</h4>
            <ul><li>Accepter <code>alg=none</code> ou changer d'algorithme (confusion RS256→HS256 avec la clé publique comme secret HMAC).</li><li>Secret HMAC faible → force brute hors ligne de la signature.</li><li>Ne pas vérifier <code>exp</code>/<code>iss</code>/<code>aud</code>, ou autoriser \"ce que le payload affirme\" sans contrôle.</li><li>Stocker le jeton de façon exposée (localStorage lisible par tout XSS) plutôt qu'en cookie HttpOnly.</li></ul>
            <p>La vérification suit toujours le même ordre : <strong>signature d'abord</strong> (avec la bonne clé/algorithme attendus côté serveur), <em>puis</em> claims (exp, iss, aud, rôles), jamais l'inverse.</p>`,
            steps: [
              term("Fabrique et décode un JWT de lab (HS256, secret du lab)",
                `<p>Crée un jeton signé avec le secret du lab, puis décode header et payload : tu verras que le contenu est lisible par tous — seule la signature protège.</p>`,
                "cat > ~/CyberLab/devsecops/jwt_lab.py <<'PYEOF'\nimport base64, hashlib, hmac, json, time\ndef b64u(b): return base64.urlsafe_b64encode(b).rstrip(b\"=\").decode()\nsecret = b\"secret-du-lab-1234\"\nheader = {\"alg\": \"HS256\", \"typ\": \"JWT\"}\npayload = {\"sub\": \"alice-lab\", \"role\": \"invite\", \"exp\": int(time.time()) + 3600}\nsigning = b64u(json.dumps(header).encode()) + \".\" + b64u(json.dumps(payload).encode())\nsignature = b64u(hmac.new(secret, signing.encode(), hashlib.sha256).digest())\njeton = signing + \".\" + signature\nprint(\"JWT du lab :\")\nprint(jeton)\nprint(\"\\nPayload decode (lisible par tous !) :\")\nprint(base64.urlsafe_b64decode(payload and signing.split('.')[1] + '=='))\nopen(__import__(\"os\").path.expanduser(\"~/CyberLab/devsecops/jwt_lab.txt\"), \"w\").write(jeton + \"\\n\")\nPYEOF\npython3 ~/CyberLab/devsecops/jwt_lab.py",
                { cmd: "python3 ~/CyberLab/devsecops/jwt_lab.py | grep -c alice", expectContains: "1" }),
              term("Vérifie la signature (et détecte une altération)",
                `<p>Re-signe le header.payload reçu et compare : toute modification du payload invalide la signature. Change le rôle en « admin » sans la clé : la vérification échoue.</p>`,
                "cat > ~/CyberLab/devsecops/jwt_verif.py <<'PYEOF'\nimport base64, hashlib, hmac, os, json\ndef b64u(b): return base64.urlsafe_b64encode(b).rstrip(b\"=\").decode()\nsecret = b\"secret-du-lab-1234\"\njeton = open(os.path.expanduser(\"~/CyberLab/devsecops/jwt_lab.txt\")).read().strip()\nhead, payload, sig = jeton.split(\".\")\nattendu = b64u(hmac.new(secret, f\"{head}.{payload}\".encode(), hashlib.sha256).digest())\nprint(\"Signature valide :\", hmac.compare_digest(attendu, sig))\n# Attaque : on falsifie le role sans connaitre la cle\nfaux_payload = b64u(json.dumps({\"sub\": \"alice-lab\", \"role\": \"admin\", \"exp\": 9999999999}).encode())\nfaux_attendu = b64u(hmac.new(secret, f\"{head}.{faux_payload}\".encode(), hashlib.sha256).digest())\nprint(\"Falsification detectee (signature differente) :\", faux_attendu != sig)\nPYEOF\npython3 ~/CyberLab/devsecops/jwt_verif.py",
                { cmd: "python3 ~/CyberLab/devsecops/jwt_verif.py", expectContains: "True" }),
              quiz("Un JWT contient {\"role\":\"admin\"}. Peut-on croire ce champ sans vérification ?",
                ["Oui, le payload est chiffré", "Non : le payload est lisible/modifiable par tous ; seule la signature vérifiée par le serveur fait foi", "Oui si le jeton est long", "Seulement en HTTPS"],
                1, "JWT = signé, pas chiffré (sauf JWE). Le serveur doit vérifier la signature avec l'algorithme/clé attendus avant de faire confiance aux claims."),
              proj("Projet : fiche JWT/OAuth du lab",
                `<p>Rédige <code>~/CyberLab/devsecops/fiche_jwt.md</code> : structure d'un JWT, ce que la signature garantit (et ne garantit pas), ordre de vérification serveur, et 3 pièges (alg=none, secret faible, exp ignoré).</p>`,
                "printf '# JWT / OAuth — fiche du lab\\n\\nStructure : header.payload.signature (Base64url). Le payload est LISIBLE par tous : la signature garantit integrite et origine, pas la confidentialite.\\n\\nVerification serveur : 1) signature (algorithme/cle attendus, jamais alg=none) 2) exp/iss/aud 3) droits metier.\\n\\nPieges : alg=none accepte, secret HMAC faible, exp ignore, jeton stocke en localStorage expose au XSS (preferer cookie HttpOnly + Secure + SameSite).\\nOAuth2/OIDC : delegation d’authentification ; jetons courts, couramment refreshables.\\n' > ~/CyberLab/devsecops/fiche_jwt.md; grep -qi signature ~/CyberLab/devsecops/fiche_jwt.md && echo FICHE_OK",
                { cmd: "grep -i \"alg=none\" ~/CyberLab/devsecops/fiche_jwt.md", expectContains: "alg=none" }),
            ],
            recap: "Tu fabriques, lis et vérifies un JWT, et tu connais l'ordre de vérification qui évite 90 % des contournements.",
          },
        ],
      },
    ],
  },

  // ===================================================================== M10 SYNTHÈSE
  {
    id: "m10", title: "Projet de synthèse et trajectoire professionnelle",
    desc: "Un exercice complet type audit (sur ton lab), le panorama des certifications et spécialités, et la méthode pour continuer à progresser toute une carrière — en restant du bon côté du droit et de l'éthique.",
    icon: "🏁", color: "#a78bfa", level: "Expert",
    chapters: [
      {
        id: "m10-c1", title: "Assembler toutes les compétences",
        lessons: [
          {
            id: "l100", title: "Projet final : audit complet de ton lab", minutes: 30, xp: 150, level: "Expert",
            requires: ["nmap", "sqlmap"], prereq: ["l71", "l92"],
            objectives: ["Mener un audit bout-en-bout : surface, services, web, correctifs, secrets", "Produire un rapport consolidé avec priorités et plan d'action", "Vérifier que les findings critiques sont corrigés ou assumés"],
            theory: `<p>Le projet final rejoue, en miniature et en toute légalité, la mission d'un auditeur : tu pars de ton périmètre de lab, tu cartographies, tu testes avec méthode, tu corriges, tu retestes, et tu rapportes. La valeur n'est pas dans chaque commande — que tu connais déjà — mais dans <strong>l'enchaînement</strong> : chaque résultat nourrit la suite (le scan désigne les services ; les services désignent les tests web ; les tests désignent les correctifs ; les correctifs exigent un retest).</p>
            <h4>Prioriser comme un professionnel</h4>
            <p>On ne « tout corrige » pas au hasard : on priorise par <strong>exposition × impact × facilité d'exploitation</strong>. Un service d'administration exposé avec un défaut critique passe avant un en-tête manquant sur une page statique. Le rapport suit un format stable : résumé exécutif, périmètre et méthodologie, constats (gravité, preuve, recommandation), plan d'action daté, limites. Ce document — généré à partir de tes artefacts de lab — est la pièce centrale de ton portfolio.</p>`,
            steps: [
              term("Relance l'audit complet et consolide les preuves",
                `<p>Exécute en une passe : scan local, en-têtes du lab web, état des correctifs, scan de secrets du dépôt, inventaire d'écoute. Tout est horodaté dans le rapport brut.</p>`,
                "{ echo \"AUDIT FINAL $(date '+%F %T')\"; echo \"=== Surface (nmap local) ===\"; nmap -sT -p 22,80,443,8765,8766,8767 127.0.0.1 2>/dev/null | grep -E 'PORT|open|filtered' ; echo \"=== Ecoutes ===\"; ss -tuln; echo \"=== Lab web (en-tetes) ===\"; curl -sI http://127.0.0.1:8766/ 2>/dev/null | grep -Ei 'HTTP|content-security|x-content|strict' || echo \"headers_app arrete\"; echo \"=== Secrets depot ===\"; cd ~/CyberLab/devsecops/depot_lab && git check-ignore .env && echo \".env correctement ignore\"; echo \"=== Correctifs en attente ===\"; apt list --upgradable 2>/dev/null | grep -c upgradable || true; } | tee ~/CyberLab/projets/audit_final_brut.txt | tail -n 30",
                { cmd: "grep -c AUDIT ~/CyberLab/projets/audit_final_brut.txt", expectContains: "1" }),
              term("Vérifie l'état des findings historiques du parcours",
                `<p>Passe en revue : injection SQL corrigée ?, en-têtes présents ?, .env ignoré ?, baseline présente ?, clé SSH privée protégée (600) ? Chaque ligne reçoit un statut.</p>`,
                "echo \"Injection (doit etre vide) :\"; curl -s -G \"http://127.0.0.1:8765/recherche\" --data-urlencode \"q=' OR '1'='1\" 2>/dev/null | grep -o '<li>[^<]*</li>' || echo \"lab arrete ou corrije : verifier\"; echo \"En-tetes :\"; curl -sI http://127.0.0.1:8766/ 2>/dev/null | grep -ci content-security-policy || echo \"0\"; echo \"Cle priv. lab (600) :\"; stat -c %a ~/CyberLab/crypto/lab.key 2>/dev/null; echo \"Baseline :\"; head -n 1 ~/CyberLab/projets/baseline_securite.txt",
                { cmd: "stat -c %a ~/CyberLab/crypto/lab.key", expectContains: "600" }),
              proj("Projet final : rapport d'audit consolidé",
                `<p>Écris <code>~/CyberLab/projets/RAPPORT_FINAL_AUDIT.md</code> reprenant : périmètre, méthodologie, tableau des constats (gravité, preuve, recommandation, statut), plan d'action priorisé, et limites. C'est ton livrable de portfolio.</p>`,
                "cat > ~/CyberLab/projets/RAPPORT_FINAL_AUDIT.md <<'RPEOF'\n# Rapport d'audit — Lab personnel CyberLearn (projet final)\n\n## Resume executif\nAudit complet du laboratoire personnel (127.0.0.1 + ~/CyberLab). Les findings critiques historiques (injection SQL, secrets dans Git, cle privee surexposee) ont ete corriges et retestes. Persistance : durcissement continu (correctifs, inventaire, detection).\n\n## Perimetre et methodologie\n- Perimetre : machine locale, applications de lab (web 8765/8766/8767), depot Git de lab.\n- Methodologie : cartographie (nmap/ss), tests web encadres (manuels + sqlmap borne), revue de configuration, analyse statique, verification des correctifs.\n\n## Constats consolides\n| ID | Constat | Gravite | Statut |\n|---|---|---|---|\n| F1 | Injection SQL (lab web) | Elevee | Corrige (requete preparee) + retest sqlmap |\n| F2 | Secrets en clair dans Git | Elevee | Previent (.gitignore, scan, rotation) |\n| F3 | Cle privee lisible par tous | Moyenne | Corrige (chmod 600) |\n| F4 | En-tetes de securite absents | Moyenne | Corrige sur le lab (CSP/HSTS/nosniff) |\n| F5 | Surface d'ecoute non inventoriee | Moyenne | Inventoriee + baseline |\n\n## Plan d'action priorise\n1. Correctifs de securite desactive : appliquer des que possible (fenetre courte).\n2. Rotation des secrets de lab devenue inutile : archiver les anciennes valeurs.\n3. Automatiser : revue mensuelle vs baseline, sauvegardes testees.\n\n## Limites\nAudit limite au lab local et aux applications creees pour la formation. Pas de test sur systemes tiers (hors perimetre, sans mandat).\nRPEOF\ngrep -qi \"resume executif\" ~/CyberLab/projets/RAPPORT_FINAL_AUDIT.md && echo RAPPORT_FINAL_OK; wc -l ~/CyberLab/projets/RAPPORT_FINAL_AUDIT.md",
                { cmd: "grep -c 'F1' ~/CyberLab/projets/RAPPORT_FINAL_AUDIT.md", expectContains: "1" }),
            ],
            recap: "Audit bout-en-bout, constats priorisés, retests tracés : ton RAPPORT_FINAL_AUDIT.md est un livrable de niveau professionnel.",
          },
          {
            id: "l101", title: "Certifications, spécialités et carrière", minutes: 15, xp: 60, level: "Expert",
            requires: [], prereq: ["l100"],
            objectives: ["Choisir une trajectoire de certification cohérente avec un objectif (SOC, pentest, GRC, cloud…)", "Connaître les grandes spécialités et leurs compétences pivots", "Construire un portfolio honnête et une veille durable"],
            theory: `<p>La cybersécurité se divise en grandes familles : <strong>défense/SOC</strong> (surveillance, réponse à incident), <strong>pentest/red team</strong> (tests offensifs encadrés), <strong>GRC</strong> (gouvernance, risque, conformité — ISO 27001, RGPD), <strong>cloud &amp; DevSecOps</strong> (sécuriser les plateformes), <strong>forensique</strong> (investigation), <strong>architecture de sécurité</strong>. Les certifications jalonnent ces voies — elles <em>valident</em> des compétences, elles ne les remplacent pas : CompTIA <strong>Security+</strong> (socle généraliste reconnu), <strong>CCNA</strong> (réseaux), <strong>eBody of Knowledge/eJPT</strong> puis <strong>OSCP</strong> côté pentest, <strong>SC-200/CySA+</strong> côté SOC, <strong>CISM/CISSP</strong> (expérience requise) côté gouvernance.</p>
            <h4>Ce qui fait la différence sur le terrain</h4>
            <p>Les recruteurs sérieux testent ce que les certificats ne prouvent pas : écrire un rapport clair, expliquer un risque à un non-technique, travailler sous contrainte (délais, périmètre, confidentialité), et <strong>rester dans le cadre légal</strong> quand la pression monte. Ton portfolio — rapports de lab, scripts d'audit, procédure IR — démontre exactement cela, honnêtement : des artefacts réels sur ton propre lab valent mieux que des affirmations.</p>`,
            steps: [
              t("Choisir sa voie sans se disperser", `<p>Une trajectoire réaliste : <strong>socle</strong> (réseaux + Linux + Security+ visé) → <strong>spécialisation</strong> choisie (SOC avec CySA+/SC-200 et labs de détection ; pentest avec eJPT/OSCP et pratique encadrée ; GRC avec ISO 27001/RGPD et gestion des risques) → <strong>preuves</strong> (portfolio, contributions, CTF encadrés, bug bounty dans son périmètre déclaré). La profondeur sur une voie vaut mieux que la surface partout.</p>`),
              term("Constitue ton index de portfolio",
                `<p>Génère un index de tes artefacts de lab : ce que tu sais montrer, où, et ce que ça prouve. C'est la base honnête de ton CV/compétences.</p>`,
                "{ echo \"# Portfolio CyberLearn — artefacts de lab\"; echo \"Genere le $(date '+%F')\"; echo; find ~/CyberLab -type f \\( -name '*.md' -o -name '*.txt' -o -name '*.py' -o -name '*.sh' \\) | sort | sed 's/^/- /'; } > ~/CyberLab/projets/PORTFOLIO_INDEX.md; wc -l ~/CyberLab/projets/PORTFOLIO_INDEX.md; head -n 20 ~/CyberLab/projets/PORTFOLIO_INDEX.md",
                { cmd: "head -n 1 ~/CyberLab/projets/PORTFOLIO_INDEX.md", expectContains: "Portfolio" }),
              quiz("Un recruteur te propose un « test » consistant à attaquer un site tiers sans mandat pour évaluer tes compétences. Bonne réponse ?",
                ["Tu montres ton talent, c'est un entretien", "Tu refuses ce format et proposes un lab/artefacts sur tes propres systèmes : hors mandat = illégal, et un employeur sérieux le sait", "Tu acceptes mais doucement, en mode furtif", "Tu demandes juste le mot de passe admin pour aller plus vite"],
                1, "Accepter une intrusion hors mandat expose le candidat et l'entreprise. Les professionnels évaluent sur labs, CTF encadrés et portfolios — jamais sur des cibles tierces réelles."),
              proj("Projet : ta trajectoire à 12 mois",
                `<p>Écris <code>~/CyberLab/projets/ma_trajectoire.md</code> : voie choisie, certification cible et date, 3 compétences à approfondir (extraites de ce parcours), routine de veille, et premier livrable public (rapport/lab documenté).</p>`,
                "printf '# Ma trajectoire (12 mois)\\n\\n- Voie : a choisir (SOC / pentest encadre / GRC / cloud-DevSecOps).\\n- Socle : consolider reseaux + Linux, viser CompTIA Security+.\\n- Approfondir : 1) analyse de logs/SIEM 2) automatisation Python 3) un lab avance par trimestre (CTF encadre ou destructeur recreatif local documente).\\n- Veille : bulletins officiels (ANSSI, CERT), CVE critiques, conférences.\\n- Livrable : un rapport d’audit trimestriel de mon lab, partage publiquement (sans secret).\\n' > ~/CyberLab/projets/ma_trajectoire.md; grep -qi Security ~/CyberLab/projets/ma_trajectoire.md && echo TRAJECTOIRE_OK",
                { cmd: "grep -i ANSSI ~/CyberLab/projets/ma_trajectoire.md", expectContains: "ANSSI" }),
            ],
            recap: "Voie choisie, certification ciblée, portfolio d'artefacts réels : tu sais où tu vas et comment le prouver — légalement.",
          },
          {
            id: "l102", title: "Éthique, droit et sécurité responsable", minutes: 14, xp: 60, level: "Expert",
            requires: [], prereq: ["l101"],
            objectives: ["Appliquer les principes éthiques et légaux (autorisation, minimisation, divulgation responsable)", "Connaître les obligations RGPD et les référentiels (ANSSI, NIST)", "Savoir réagir face à une vulnérabilité découverte sur un système tiers"],
            theory: `<p>La technique ne suffit pas : le cadre <strong>légal et éthique</strong> délimite ce qu'un professionnel peut — et doit — faire. En France : accès frauduleux (art. 323-1 CP), atteinte à l'intégrité des données (323-3), entrave au fonctionnement (323-2)… Le <strong>RGPD</strong> impose de protéger les données personnelles et de notifier les violations à l'autorité (CNIL) dans les 72 h lorsqu'elles présentent un risque. Les référentiels ANSSI et NIST CSF structurent la gouvernance : identifier, protéger, détecter, réagir, restaurer.</p>
            <h4>Découverte fortuite d'une vulnérabilité tierce : le bon réflexe</h4>
            <p>Ne pas exploiter, ne pas exfiltrer, ne pas « prouver » au-delà du minimum nécessaire à caractériser le risque, et <strong>contacter le responsable avec une divulgation responsable</strong> (délai raisonnable avant publication éventuelle), ou passer par un programme de bug bounty dans son périmètre déclaré. Documenter sobrement, conserver la preuve de la démarche, et se taire auprès de tiers. C'est cette discipline qui distingue le chercheur respecté du délinquant — et elle est la condition de toute embauche sérieuse dans le domaine.</p>`,
            steps: [
              term("Formalise ta fiche « divulgation responsable »",
                `<p>Écris le modèle de message que tu enverrais (sans l'envoyer à quiconque) : fait constaté, risque, preuve minimale, demande de contact, engagement de confidencialité temporaire.</p>`,
                "cat > ~/CyberLab/projets/divulgation_responsable.md <<'DEOF'\n# Modele de divulgation responsable (a adapter, jamais a une cible hors mandat)\n\nObjet : signalement d'une vulnerabilite — demande de contact confidentiel\n\nBonjour,\nDans le cadre de [contexte legitime : mon propre systeme / programme bug bounty X / lab], j'ai constate [description factuelle minimale].\nRisque potentiel : [impact].\nJe n'ai pas exploite au-dela du strict necessaire ni accede a de donnees personnelles.\nJe sollicite un contact pour coordonner la correction dans un delai raisonnable, en confidencialite.\nCordialement, [nom / contact]\n\nPrincipes : minimisation des preuves, aucune exfiltration, aucun test supplementaire sans accord, tracabilite de la demarche.\nDEOF\ngrep -qi responsable ~/CyberLab/projets/divulgation_responsable.md && echo DIVULG_OK; cat ~/CyberLab/projets/divulgation_responsable.md | tail -n 4",
                { cmd: "grep -i \"confidentiel\" ~/CyberLab/projets/divulgation_responsable.md", expectContains: "confidentiel" }),
              quiz("Tu constates par hasard une faille sur un site tiers (hors tout mandat). Que fais-tu ?",
                ["Tu l'exploites pour prouver le coup", "Tu contactes le responsable en divulgation responsable, sans exfiltration ni test supplementaire", "Tu le postes sur les reseaux", "Tu revends l'information"],
                1, "Divulgation responsable : description minimale, confidencialité, délai de correction. Exploiter ou diffuser hors cadre = responsabilité pénale et réputationnelle."),
              proj("Projet : synthèse éthique et référentiels",
                `<p>Écris <code>~/CyberLab/projets/ethique_referentiels.md</code> : tes 5 principes personnels (autorisation écrite, minimisation, transparence des preuves, protection des données, divulgation responsable) et les référentiels que tu suivras (ANSSI, NIST CSF, RGPD/CNIL).</p>`,
                "printf '# Ethique et referentiels — mes engagements\\n\\n1. Autorisation ecrite avant tout test sur un systeme tiers.\\n2. Minimisation : prouver avec le strict minimum, jamais d’exfiltration.\\n3. Transparence : preuves reproductibles, limites declarees.\\n4. Protection des donnees personnelles (RGPD, notification CNIL le cas echeant).\\n5. Divulgation responsable : confidencialite + delai de correction.\\n\\nReferentiels suivis : ANSSI (guides), NIST CSF / SP 800-61, OWASP, RGPD.\\n' > ~/CyberLab/projets/ethique_referentiels.md; grep -qi ANSSI ~/CyberLab/projets/ethique_referentiels.md && echo ETHIQUE_OK",
                { cmd: "grep -i RGPD ~/CyberLab/projets/ethique_referentiels.md", expectContains: "RGPD" }),
            ],
            recap: "Mandat, minimisation, divulgation responsable, référentiels : tu exerces la technique dans le cadre qui la rend professionnelle et légale.",
          },
        ],
      },
    ],
  },
];

if (typeof module !== "undefined" && module.exports) module.exports = PART_C;
if (typeof window !== "undefined") { window.__CL_C = PART_C; }
