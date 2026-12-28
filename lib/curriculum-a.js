/**
 * CyberLearn — Curriculum, partie A : Fondamentaux, Réseaux, Programmation, Cryptographie.
 * Structure : Module > Chapitres > Leçons > Étapes (theory | terminal | quiz | project)
 * Pour ajouter une leçon : copier un objet existant et l'ajouter dans `lessons`.
 */
"use strict";

function t(title, body) { return { type: "theory", title, body }; }
function term(title, body, command, check, hint) { return { type: "terminal", title, body, command, check, hint: hint || "" }; }
function quiz(question, options, answer, explain) { return { type: "quiz", title: "Question", question, options, answer, explain }; }
function proj(title, body, command, check) { return { type: "project", title, body, command: command || "", check }; }

const PART_A = [
  {
    id: "m0", title: "Fondamentaux — machine, Linux et terminal",
    desc: "Avant d'attaquer ou de défendre quoi que ce soit, il faut comprendre la machine : architecture, système d'exploitation, fichiers, permissions, processus. C'est le socle de tout le reste du parcours.",
    icon: "🧱", color: "#38bdf8", level: "Débutant",
    chapters: [
      {
        id: "m0-c1", title: "Comprendre la machine",
        lessons: [
          {
            id: "l00", title: "Bienvenue : cadre, éthique et légalité", minutes: 8, xp: 30, level: "Débutant",
            requires: [], prereq: [],
            objectives: ["Comprendre ce qu'est la cybersécurité (confidentialité, intégrité, disponibilité)", "Connaître le cadre légal français et international", "Mettre en place ton environnement de lab local"],
            theory: `<p>La <strong>cybersécurité</strong> est l'ensemble des techniques, processus et comportements qui protègent les systèmes d'information contre trois menaces majeures, souvent résumées par le triptyque <strong>CIA</strong> : <em>Confidentiality</em> (confidentialité : seules les personnes autorisées accèdent aux données), <em>Integrity</em> (intégrité : les données ne sont pas modifiées sans détection), <em>Availability</em> (disponibilité : le service reste accessible quand on en a besoin). Toutes les attaques — vol de données, rançongiciel, déni de service — visent au moins une de ces trois propriétés, et toutes les défenses cherchent à les préserver.</p>
            <p><strong>Le cadre légal est non négociable.</strong> En France, l'accès ou le maintien frauduleux dans un système informatique est puni par l'article 323-1 du Code pénal (jusqu'à 2 ans d'emprisonnement et 60 000 € d'amende, davantage si des données sont modifiées ou supprimées). Scanner, tester ou attaquer un système qui ne vous appartient pas — même « juste pour voir », même sans rien casser — peut constituer une infraction. Le RGPD ajoute des obligations de protection des données personnelles. La règle d'or du pentesteur professionnel : <strong>un mandat écrit, un périmètre défini, des règles d'engagement signées</strong>, avant la moindre commande.</p>
            <h4>Notre environnement de travail : le lab local</h4>
            <p>Dans ce parcours, toutes les manipulations offensives se feront <strong>uniquement sur ta propre machine</strong> ou sur les applications de lab créées dans <code>~/CyberLab</code>. C'est à la fois légal, reproductible et pédagogiquement supérieur : tu contrôles les deux côtés (attaquant et défenseur) et tu peux observer exactement ce qui se passe.</p>`,
            steps: [
              t("Le triptyque CIA", `<p>Chaque incident réel peut se classer : fuite de base de données = perte de <strong>confidentialité</strong> ; modification silencieuse d'un relevé bancaire = perte d'<strong>intégrité</strong> ; site rendu inaccessible par saturation = perte de <strong>disponibilité</strong>. Avant de choisir un outil, un professionnel commence toujours par demander : « quelle propriété est menacée ici, et pour qui ? »</p>`),
              t("Légal avant technique", `<p>Retiens la séquence professionnelle : <strong>autorisation écrite → périmètre (adresses IP, applications incluses/exclues) → règles d'engagement (horaires, techniques interdites, contact d'urgence) → exécution → rapport</strong>. Sans mandat, un « test de sécurité » reste une intrusion. Ce parcours te donne les compétences ; à toi de les exercer dans un cadre légitime : tes machines, tes applications, des plateformes d'entraînement dédiées (CTF, labs encadrés), ou le Bug Bounty dans son périmètre déclaré.</p>`),
              term("Crée ton dossier de lab",
                `<p>Crée l'arborescence qui accueillera tous tes travaux : <code>~/CyberLab</code> avec des sous-dossiers par thème. La vérification confirmera la création.</p>`,
                "mkdir -p ~/CyberLab/{reseau,web,crypto,forensique,projets} && ls ~/CyberLab",
                { cmd: "ls ~/CyberLab", expectContains: "web" },
                "mkdir -p ~/CyberLab (sans les sous-dossiers) fonctionne aussi si l'expansion {a,b,c} pose problème."),
              quiz("Un inconnu te demande de « scanner le site d'une entreprise pour voir si c'est vulnérable », sans aucun document. Que fais-tu ?",
                ["Tu lances nmap pour aider, c'est sans conséquence", "Tu refuses et expliques qu'il faut un mandat écrit précisant le périmètre", "Tu scannes uniquement le port 443, c'est légal", "Tu demandes juste une confirmation orale"],
                1, "Un scan non autorisé peut constituer un accès/préparation d'accès frauduleux. La pratique professionnelle exige un mandat écrit : périmètre, techniques autorisées, fenêtre d'intervention."),
              proj("Mini-projet : ta charte de lab",
                `<p>Crée <code>~/CyberLab/MANIFESTE.md</code> contenant ton engagement : « Je ne teste que mes propres systèmes et le lab local ~/CyberLab. Je demande toujours une autorisation écrite avant tout test sur un système tiers. » Ajoute la date du jour.</p>`,
                "printf '# Manifeste CyberLearn\\n\\nJe ne teste que mes propres systemes et le lab local ~/CyberLab. Je demande toujours une autorisation ecrite avant tout test sur un systeme tiers.\\n\\nDate de debut : %s\\n' \"$(date +%F)\" > ~/CyberLab/MANIFESTE.md && cat ~/CyberLab/MANIFESTE.md",
                { cmd: "cat ~/CyberLab/MANIFESTE.md", expectContains: "autorisation" }),
            ],
            recap: "Tu connais le triptyque CIA, l'impératif légal (mandat écrit, périmètre) et ton lab local est prêt. Toute la suite du parcours s'appuie dessus.",
          },
          {
            id: "l01", title: "Architecture d'un ordinateur et systèmes d'exploitation", minutes: 12, xp: 40, level: "Débutant",
            requires: [], prereq: ["l00"],
            objectives: ["Distinguer matériel, système d'exploitation et logiciel", "Comprendre CPU, RAM, stockage et leur rôle", "Saisir la différence entre un processus et un programme"],
            theory: `<p>Un ordinateur est une superposition de couches. En bas, le <strong>matériel</strong> : processeur (CPU) qui exécute les instructions, mémoire vive (RAM) rapide et volatile où vivent les données en cours de traitement, stockage (SSD/HDD) durable mais plus lent, périphériques. Par-dessus vient le <strong>système d'exploitation</strong> (Linux, Windows, macOS) : un logiciel privilégié qui abstraie le matériel, alloue CPU/mémoire aux programmes, gère les fichiers, les droits et le réseau. Enfin les <strong>applications</strong> s'exécutent via le système, sans jamais toucher directement au matériel.</p>
            <p>Cette séparation explique beaucoup de choses en sécurité : une application compromise est contenue par le système seulement si celui-ci est bien configuré (permissions, isolation). À l'inverse, une faille du système lui-même (noyau, drivers) donne potentiellement les pleins pouvoirs. Quand on parle d'« escalade de privilèges », on parle de franchir ces frontières entre couches.</p>
            <h4>Programmes, processus, threads</h4>
            <p>Un <strong>programme</strong> est un fichier (un exécutable sur disque). Un <strong>processus</strong> est un programme en cours d'exécution : il possède son propre espace mémoire, un identifiant (PID), un propriétaire (UID). Un processus peut créer des <strong>threads</strong> (fils d'exécution partageant la même mémoire) pour travailler en parallèle. Surveiller les processus — c'est ce que fait <code>ps</code> ou <code>top</code> — est un réflexe de base en administration et en réponse à incident : un programme malveillant finit toujours par devenir un processus.</p>
            <h4>Pourquoi Linux domine la sécurité</h4>
            <p>Linux équipe la majorité des serveurs, des infrastructures cloud et des objets connectés. C'est un système multi-utilisateurs dès sa conception : chaque action est liée à un utilisateur et à des droits. Maîtriser Linux, c'est donc maîtriser le terrain de jeu principal de la cybersécurité moderne.</p>`,
            steps: [
              t("Vue d'ensemble des couches", `<p>Pense à un immeuble : les fondations (matériel), la structure (noyau Linux), les appartements (applications). Un incendie dans un appartement (application compromise) ne détruit pas forcément l'immeuble si les cloisons coupe-feu (permissions, sandbox) tiennent. Toute la sécurité système consiste à construire de bonnes cloisons.</p>`),
              term("Observe ta machine : noyau, CPU, mémoire",
                `<p><code>uname -a</code> affiche le noyau ; <code>lscpu</code> le processeur ; <code>free -h</code> la mémoire. Ces commandes de lecture existent sur toute Debian/Ubuntu.</p>`,
                "uname -a; echo ---; lscpu | head -n 5; echo ---; free -h; echo ---; df -h ~ | tail -1",
                { cmd: "uname -s", expectContains: "Linux" }),
              term("Liste tes processus",
                `<p><code>ps aux</code> liste tous les processus avec leur propriétaire (USER), leur PID et leur consommation. Cherche ton utilisateur dans la sortie.</p>`,
                "ps aux | head -n 15",
                { cmd: "ps -eo user | head -n 1", expectContains: "USER" },
                "ps -ef est une alternative lisible."),
              quiz("Quelle affirmation est correcte ?",
                ["Un processus et un programme sont la même chose", "Un processus est un programme en exécution, avec sa mémoire et son propriétaire", "Le noyau est une application comme les autres", "La RAM conserve les données après extinction"],
                1, "Le programme est le fichier ; le processus est son incarnation en mémoire (PID, UID, espace mémoire propre). La RAM est volatile : tout est perdu à l'extinction."),
              t("Le rôle des permissions (aperçu)", `<p>Sur Linux, chaque fichier appartient à un utilisateur et à un groupe, avec des droits de lecture/écriture/exécution pour le propriétaire, le groupe et les autres. C'est ce mécanisme — que tu vas manipuler dès la leçon suivante — qui sépare les « appartements » et empêche une application compromise d'accéder à tout le système.</p>`),
            ],
            recap: "Matériel → noyau → applications : tu sais situer chaque élément et tu as observé les processus réels de ta machine.",
          },
          {
            id: "l02", title: "Le terminal et le shell bash", minutes: 15, xp: 60, level: "Débutant",
            requires: [], prereq: ["l01"],
            objectives: ["Naviguer dans l'arborescence (pwd, cd, ls)", "Lire un fichier (cat, moins, head, tail)", "Combiner les commandes : pipes, redirections, enchaînements", "Trouver de l'aide (man, --help, history)"],
            theory: `<p>Le <strong>terminal</strong> est l'interface texte ; le <strong>shell</strong> (ici bash) est le programme qui interprète tes commandes et orchestre les programmes entre eux. La puissance du terminal vient de la <strong>composition</strong> : chaque commande fait une chose simple et produit un flux de texte qu'une autre commande peut transformer. Le <strong>pipe</strong> <code>|</code> envoie la sortie d'une commande vers l'entrée de la suivante ; les redirections <code>&gt;</code>, <code>&gt;&gt;</code> et <code>2&gt;</code> écrivent respectivement la sortie standard et les erreurs dans des fichiers.</p>
            <h4>Les commandes essentielles</h4>
            <ul><li><code>pwd</code> : répertoire courant — on s'y perd vite, c'est ton boussole.</li><li><code>ls -la</code> : liste détaillée, y compris les fichiers cachés (ceux qui commencent par un point).</li><li><code>cd</code> : changer de répertoire ; <code>cd ..</code> remonte, <code>cd ~</code> rentre à la maison.</li><li><code>cat</code>, <code>head -n 20</code>, <code>tail -n 20</code>, <code>less</code> : lire des fichiers.</li><li><code>echo</code> : afficher un texte — la base de tous les scripts.</li></ul>
            <p>Deux réflexes de professionnel : <code>man commande</code> (le manuel complet) et <code>commande --help</code> (l'aide courte). Un troisième : <code>history</code> retrouve tes commandes passées, et <code>Ctrl+R</code> les recherche interactivement. En sécurité, le terminal n'est pas un gadget : c'est l'interface native de Linux, de ses journaux et de la plupart des outils.</p>`,
            steps: [
              term("Navigation de base",
                `<p>Va dans ton lab, crée un dossier, déplace-toi, reviens. Enchaîne avec <code>;</code> pour exécuter plusieurs commandes.</p>`,
                "cd ~/CyberLab && pwd && mkdir -p navigation && cd navigation && touch fichier1.txt fichier2.log && ls -la",
                { cmd: "ls ~/CyberLab/navigation", expectContains: "fichier1.txt" }),
              term("Pipes : compter et filtrer",
                `<p>Le pipe permet d'enchaîner : liste tous les fichiers du lab, puis compte-les. <code>wc -l</code> compte les lignes.</p>`,
                "ls ~/CyberLab/navigation | wc -l; ls -1 ~/CyberLab/navigation | grep txt; echo \"chaine de test\" | tr a-z A-Z",
                { cmd: "printf 'a\\nb\\nc\\n' | wc -l", expectContains: "3" },
                "grep txt filtre les lignes contenant « txt »."),
              term("Redirections : écrire dans un fichier",
                `<p><code>&gt;</code> écrase, <code>&gt;&gt;</code> ajoute à la fin. Écris un journal de bord de ta session.</p>`,
                "echo \"Debut de session $(date)\" > ~/CyberLab/navigation/journal.txt && echo \"Objectif : maitriser bash\" >> ~/CyberLab/navigation/journal.txt && cat ~/CyberLab/navigation/journal.txt",
                { cmd: "cat ~/CyberLab/navigation/journal.txt", expectContains: "bash" }),
              term("Chercher dans un fichier : grep",
                `<p><code>grep</code> est l'outil de recherche de texte le plus utilisé en sécurité (analyse de logs !). <code>-i</code> ignore la casse, <code>-c</code> compte, <code>-n</code> numérote les lignes.</p>`,
                "printf 'INFO systeme ok\\nERREUR disque\\nINFO reseau ok\\nERREUR acces refuse\\n' > ~/CyberLab/navigation/appli.log; grep -i erreur ~/CyberLab/navigation/appli.log; grep -c ERREUR ~/CyberLab/navigation/appli.log",
                { cmd: "grep -c ERREUR ~/CyberLab/navigation/appli.log", expectContains: "2" }),
              quiz("Que produit la commande <code>cat journal.txt | grep -c bash</code> ?",
                ["Elle affiche le fichier journal.txt", "Elle supprime les lignes contenant bash", "Elle compte les lignes de journal.txt contenant « bash »", "Elle copie journal.txt"],
                2, "cat envoie le contenu dans le pipe ; grep -c compte les lignes correspondantes. Composition de deux commandes simples = outil puissant."),
              proj("Mini-projet : tes notes de navigation",
                `<p>Crée <code>~/CyberLab/navigation/bilan.md</code> résumant en 3 lignes ce que font pwd/cd, ls, grep et les pipes. La vérification cherche le mot « pipe ».</p>`,
                "printf '# Bilan bash\\n\\npwd/cd : se reperer. ls : lister. grep : chercher du texte.\\nLe pipe | connecte la sortie d’une commande a l’entree de la suivante.\\n' > ~/CyberLab/navigation/bilan.md && cat ~/CyberLab/navigation/bilan.md",
                { cmd: "grep -i pipe ~/CyberLab/navigation/bilan.md", expectContains: "pipe" }),
            ],
            recap: "Tu navigues, lis, filtres et combines les commandes avec pipes et redirections — le vocabulaire de base de tout travail en sécurité.",
          },
          {
            id: "l03", title: "Fichiers, permissions et sudo", minutes: 15, xp: 60, level: "Débutant",
            requires: [], prereq: ["l02"],
            objectives: ["Lire les droits d'un fichier (rwx, propriétaire, groupe)", "Modifier les droits avec chmod et comprendre la notation octale", "Comprendre sudo, l'UID 0 et le principe du moindre privilège"],
            theory: `<p>Chaque fichier Linux a un <strong>propriétaire</strong> (un utilisateur), un <strong>groupe</strong> et trois ensembles de droits : <code>r</code> (read, lire), <code>w</code> (write, modifier), <code>x</code> (execute, exécuter ou traverser un dossier). <code>ls -l</code> affiche par exemple <code>-rw-r--r--</code> : fichier ordinaire, lisible par tous, modifiable uniquement par son propriétaire.</p>
            <h4>Notation octale</h4>
            <p>On convertit souvent les droits en chiffres : <code>r=4</code>, <code>w=2</code>, <code>x=1</code>. <code>chmod 755</code> donne <code>rwx</code> au propriétaire, <code>r-x</code> au groupe et aux autres — typique d'un exécutable ou d'un dossier. <code>600</code> (<code>rw-------</code>) est le réglage d'une clé privée SSH : seul le propriétaire lit le fichier. Ce n'est pas un détail : une clé privée lisible par tout le monde est rejetée par SSH, et un fichier sensible « world-readable » est une faille classique.</p>
            <h4>sudo et le moindre privilège</h4>
            <p>L'utilisateur <code>root</code> (UID 0) peut tout faire, y compris détruire le système. <code>sudo</code> permet d'exécuter <strong>une</strong> commande en administrateur, après authentification, sans donner un shell root permanent. Le principe du <strong>moindre privilège</strong> dit : n'accorder que les droits strictement nécessaires, le temps nécessaire. C'est pourquoi cette application te demandera ton mot de passe uniquement pour les installations et les actions système — jamais en permanence. Vérifie toujours <em>ce que</em> tu exécutes en sudo.</p>`,
            steps: [
              term("Lire les droits",
                `<p>Crée un fichier secret et examine ses droits. Remarque le propriétaire : c'est toi.</p>`,
                "echo \"mot de passe du lab\" > ~/CyberLab/navigation/secret.txt && ls -l ~/CyberLab/navigation/secret.txt && whoami && id",
                { cmd: "ls -l ~/CyberLab/navigation/secret.txt", expectContains: "secret" }),
              term("Restreindre avec chmod 600",
                `<p>Un fichier de mots de passe ne doit être lisible que par son propriétaire. Applique <code>chmod 600</code> puis vérifie.</p>`,
                "chmod 600 ~/CyberLab/navigation/secret.txt && ls -l ~/CyberLab/navigation/secret.txt",
                { cmd: "stat -c %a ~/CyberLab/navigation/secret.txt", expectContains: "600" }),
              term("Rendre un script exécutable (700)",
                `<p>Le droit <code>x</code> est indispensable pour lancer un script directement. Crée un script, rends-le exécutable par toi seul, exécute-le.</p>`,
                "printf '#!/bin/bash\\necho script-ok\\n' > ~/CyberLab/navigation/monscript.sh && chmod 700 ~/CyberLab/navigation/monscript.sh && ~/CyberLab/navigation/monscript.sh",
                { cmd: "~/CyberLab/navigation/monscript.sh", expectContains: "script-ok" }),
              quiz("Un fichier affiché <code>-rwx------</code> par ls -l signifie…",
                ["Il est lisible par tout le monde", "Seul le propriétaire peut le lire, écrire et l'exécuter", "Il est supprimé", "Il appartient à root"],
                1, "rwx pour le propriétaire, rien pour le groupe ni les autres. C'est le réglage typique (700) d'un répertoire contenant des clés privées."),
              t("Réflexe sécurité : avant de lancer du sudo", `<p>Relis la commande, vérifie le chemin des fichiers concernés, demande-toi si une version sans sudo suffirait. Une grande partie des incidents « je me suis cassé le système » vient d'un <code>rm</code> ou d'un <code>chmod</code> de travers lancé en root. Le terminal intégré de cette application est un vrai shell : le système ne te protégera pas de tes propres commandes administratives — c'est exactement pour cela que le moindre privilège existe.</p>`),
              proj("Mini-projet : coffre-fort du lab",
                `<p>Crée <code>~/CyberLab/coffre</code> (droits 700) contenant un fichier <code>confidentiel.txt</code> (droits 600) avec ton objectif de formation.</p>`,
                "mkdir -p ~/CyberLab/coffre && echo \"Mon objectif : devenir expert cybersecurite, ethiquement.\" > ~/CyberLab/coffre/confidentiel.txt && chmod 700 ~/CyberLab/coffre && chmod 600 ~/CyberLab/coffre/confidentiel.txt && ls -ld ~/CyberLab/coffre && ls -l ~/CyberLab/coffre/",
                { cmd: "stat -c %a ~/CyberLab/coffre", expectContains: "700" }),
            ],
            recap: "Tu sais lire et régler les permissions (rwx, octal) et tu comprends pourquoi sudo doit rester ponctuel : c'est le moindre privilège en pratique.",
          },
          {
            id: "l04", title: "Processus, services et journaux système", minutes: 12, xp: 50, level: "Débutant",
            requires: ["htop"], prereq: ["l03"],
            objectives: ["Superviser les processus (ps, top/htop)", "Comprendre les services système (systemd)", "Lire les journaux (journalctl, /var/log)"],
            theory: `<p>Un système vivant est un fourmillement de processus : serveur web, base de données, services réseau… Les administrer et les surveiller fait partie du quotidien de la sécurité : un processus inconnu qui consomme beaucoup de CPU ou qui écoute sur un port inhabituel est un signal d'alerte classique.</p>
            <h4>systemd et les services</h4>
            <p>Sur Debian/Ubuntu, <strong>systemd</strong> est le processus n°1 (PID 1) qui démarre et supervise les services. <code>systemctl status ssh</code> montre l'état d'un service ; <code>systemctl enable/disable</code> contrôle son démarrage automatique. Un service mal configuré qui écoute sur toutes les interfaces est une porte d'entrée : inventorier les services exposés fait partie de l'audit de base.</p>
            <h4>Les journaux : la mémoire du système</h4>
            <p><code>journalctl</code> centralise les événements (démarrages, erreurs, connexions). Les fichiers de <code>/var/log</code> (<code>auth.log</code> pour l'authentification sur Debian, <code>syslog</code>…) sont la première source d'une investigation. Savoir lire un journal — filtrer par service, par priorité, par date — est une compétence défensive fondamentale, que nous approfondirons dans le module Forensique.</p>`,
            steps: [
              term("Observer les processus",
                `<p><code>ps aux --sort=-%mem</code> trie par consommation mémoire. Repère les processus de ton utilisateur et ceux de root.</p>`,
                "ps aux --sort=-%mem | head -n 12",
                { cmd: "ps -eo pid,user,comm | head -n 3", expectContains: "PID" }),
              term("État d'un service avec systemctl",
                `<p>Sur une machine Debian/Ubuntu classique, systemctl répond. (Dans certains environnements conteneurisés, systemd peut être absent : la vérification accepte alors une sortie informative.)</p>`,
                "systemctl --version | head -1; systemctl list-units --type=service --state=running --no-pager 2>/dev/null | head -n 12 || echo \"systemd inactif dans cet environnement\"",
                { cmd: "command -v systemctl || echo systemctl-absent" }),
              term("Lire le journal système",
                `<p><code>journalctl -n 20 --no-pager</code> affiche les 20 derniers événements. Filtre ensuite par priorité d'erreur.</p>`,
                "journalctl -n 15 --no-pager 2>/dev/null || journalctl --no-pager -p err -n 10 2>/dev/null || echo \"journalctl indisponible ici (environnement sans systemd)\"; ls /var/log | head",
                { cmd: "ls /var/log | head -n 1", expectContains: "." }),
              quiz("Pourquoi surveille-t-on les processus en sécurité ?",
                ["Pour éteindre l'écran plus vite", "Un logiciel malveillant ou compromis se manifeste souvent comme un processus inhabituel (consommation, propriétaire, connexions)", "Pour gagner de la place disque", "Uniquement pour le fun"],
                1, "Surveillance des processus = détection d'anomalies : PID inconnu, utilisateur root inattendu, processus qui ouvre des connexions vers l'extérieur. C'est un pilier de la réponse à incident."),
            ],
            recap: "Tu sais observer processus, services et journaux : les trois sources de vérité d'un système Linux.",
          },
        ],
      },
    ],
  },

  // ===================================================================== M1 RÉSEAUX
  {
    id: "m1", title: "Réseaux et protocoles (TCP/IP, DNS, HTTP)",
    desc: "Impossible de défendre ou d'attaquer ce qu'on ne comprend pas : adressage IP, routage, TCP/UDP, DNS et HTTP sont le langage des machines. Ce module pose ces fondations, puis les met en pratique avec curl, dig et netcat.",
    icon: "🌐", color: "#34d399", level: "Débutant → Intermédiaire",
    chapters: [
      {
        id: "m1-c1", title: "Les fondations du réseau",
        lessons: [
          {
            id: "l10", title: "Modèle OSI, adressage IP et routage", minutes: 18, xp: 70, level: "Débutant",
            requires: ["unix-basics"], prereq: ["l04"],
            objectives: ["Situer les couches OSI/TCP-IP et leur rôle en sécurité", "Lire une adresse IPv4 et un masque de sous-réseau", "Comprendre le routage et les adresses privées/publiques"],
            theory: `<p>Le réseau est organisé en <strong>couches</strong>. Le modèle OSI compte sept couches (physique, liaison, réseau, transport, session, présentation, application) ; le modèle TCP/IP utilisé en pratique en simplifie quatre. Chaque couche ajoute son en-tête : l'adresse MAC pour la liaison locale, l'adresse IP pour le routage de bout en bout, les ports pour désigner l'application. En sécurité, savoir <em>à quelle couche</em> se joue un problème (un pare-feu filtrage IP ? une inspection HTTP ?) est la première étape du diagnostic.</p>
            <h4>IPv4, masques et sous-réseaux</h4>
            <p>Une adresse IPv4 est un nombre de 32 bits écrit en décimal pointé (<code>192.168.1.15</code>). Le <strong>masque de sous-réseau</strong> sépare la partie réseau de la partie hôte : <code>255.255.255.0</code> (<code>/24</code>) signifie que les 24 premiers bits identifient le réseau local, les 8 derniers la machine. Deux machines ne communiquent directement que si elles partagent le même réseau ; sinon, leurs paquets passent par un <strong>routeur</strong> (la « passerelle »), qui choisit le meilleur chemin vers la destination.</p>
            <h4>Adresses privées et publiques</h4>
            <p>Les plages <code>10.0.0.0/8</code>, <code>172.16.0.0/12</code> et <code>192.168.0.0/16</code> sont <strong>privées</strong> : non routables sur Internet, elles servent dans les réseaux locaux (derrière une box/NAT). Les adresses publiques sont uniques sur Internet. Comprendre le <strong>NAT</strong> (Network Address Translation) explique pourquoi « ma machine n'est pas directement accessible depuis Internet » — et pourquoi exposer un service demande une règle explicite, donc une décision de sécurité.</p>`,
            steps: [
              term("Observe ton adressage IP",
                `<p><code>ip addr</code> liste les interfaces ; <code>ip route</code> montre les routes et la passerelle par défaut.</p>`,
                "ip -br addr; echo ---; ip route | head -n 5",
                { cmd: "ss -tuln | head -n 1", expectContains: "State" },
                "Sur certaines machines ip peut être remplacé par ifconfig (net-tools)."),
              term("Ping : la connectivité de base",
                `<p><code>ping</code> envoie des requêtes ICMP. Pingue ta passerelle puis une machine publique connue (1.1.1.1).</p>`,
                "ping -c 2 -W 2 127.0.0.1; ping -c 2 -W 3 1.1.1.1 || echo \"ping externe sans reponse (pare-feu ou ICMP bloque : normal)\"",
                { cmd: "ping -c 1 -W 2 127.0.0.1", expectContains: "127.0.0.1" }),
              quiz("Que signifie le masque /24 dans 192.168.1.15/24 ?",
                ["24 machines maximum sur le réseau", "Les 24 premiers bits désignent le réseau, 256 adresses d'hôtes possibles", "Le port 24 doit être ouvert", "Rien, c'est décoratif"],
                1, "/24 = 24 bits de partie réseau, 8 bits d'hôtes : 2^8 = 256 adresses (254 utilisables) dans le sous-réseau 192.168.1.0/24."),
              t("La résolution d'adresses MAC (aperçu)", `<p>Sur un réseau local, le passage de l'adresse IP à l'adresse physique de la carte réseau (MAC) se fait par le protocole <strong>ARP</strong>. Sa simplicité historique (aucune authentification) en fait la cible d'attaques dites « ARP spoofing » / « man-in-the-middle » sur les réseaux locaux — nous y reviendrons dans le module offensive. Retiens : sur un Wi-Fi public, le trafic local n'est pas automatiquement digne de confiance ; d'où l'importance du chiffrement (HTTPS, VPN) de bout en bout.</p>`),
            ],
            recap: "Adresses, masques, passerelles, NAT : tu sais décrire le chemin d'un paquet et repérer ce qui est local, privé ou exposé.",
          },
          {
            id: "l11", title: "TCP vs UDP, ports et sockets", minutes: 16, xp: 70, level: "Débutant",
            requires: ["netcat", "unix-basics"], prereq: ["l10"],
            objectives: ["Différencier TCP (fiable, connecté) et UDP (rapide, sans connexion)", "Lire une table de ports et les ports bien connus", "Ouvrir une connexion avec netcat et écouter sur un port"],
            theory: `<p>Au-dessus d'IP, deux protocoles de transport structurent tout Internet. <strong>TCP</strong> établit une connexion (poignée de main en trois étapes : SYN, SYN-ACK, ACK), garantit l'ordre et la fiabilité des données, et régule le débit. C'est le protocole du web, de SSH, des e-mails. <strong>UDP</strong> est sans connexion : chaque datagramme part indépendamment, sans garantie — idéal pour le streaming, les jeux, le DNS et certaines messageries temps réel, car la rapidité prime sur la perfection.</p>
            <h4>Les ports : adresses des applications</h4>
            <p>Une adresse IP désigne une machine ; un <strong>port</strong> (numéroté de 0 à 65535) désigne un service sur cette machine. Les ports « bien connus » (&lt; 1024) sont conventionnels : 22 SSH, 53 DNS, 80 HTTP, 443 HTTPS, 25 SMTP, 3306 MySQL. C'est la première chose qu'un attaquant cartographie (« quels services écoutent ? ») et la première chose qu'un défenseur inventorie. Sur ta machine, <code>ss -tlnp</code> liste les ports TCP en écoute.</p>
            <h4>Sockets : les deux extrémités de la conversation</h4>
            <p>Un <strong>socket</strong> est le couple (adresse IP, port) d'un côté de la connexion. Ouvrir un socket en écoute sur 0.0.0.0:8080 expose le service à tout le réseau ; l'écouter seulement sur 127.0.0.1 le limite à ta machine — une différence de sécurité énorme pour un simple choix de configuration. <code>netcat</code> permet de manipuler ces sockets à la main, ce qui en fait un outil d'apprentissage irremplaçable.</p>`,
            steps: [
              term("Inventorie les ports en écoute",
                `<p><code>ss -tuln</code> affiche les sockets TCP/UDP en écoute. Repère les adresses : 127.0.0.1 = local uniquement, 0.0.0.0 = toutes les interfaces.</p>`,
                "ss -tuln | head -n 15",
                { cmd: "ss -tuln | head -n 1", expectContains: "State" }),
              term("Sonde un port avec netcat",
                `<p>Teste si le port 22 (SSH) ou 80 répond en local. <code>nc -vz</code> tente une connexion et rapporte le résultat.</p>`,
                "nc -vz -w 2 127.0.0.1 22 2>&1 || echo \"port 22 ferme ou filtre ici : resultat normal, nc a rapporte\"; nc -vz -w 2 127.0.0.1 80 2>&1 || echo \"port 80 ferme ici\"",
                { cmd: "ss -tuln >/dev/null && echo ok", expectContains: "ok" }),
              proj("Lab : mini-serveur TCP avec netcat",
                `<p>Lance un écouteur netcat sur 127.0.0.1:9001 en arrière-plan, connecte-toi avec un second netcat, envoie un message, puis arrête le tout. Tout reste sur ta machine.</p>`,
                "bash -c 'timeout 8 nc -l -p 9001 > ~/CyberLab/reseau/message_nc.txt 2>/dev/null & NC_PID=$!; sleep 1; echo \"bonjour du client\" | nc -w 2 127.0.0.1 9001; wait $NC_PID 2>/dev/null; cat ~/CyberLab/reseau/message_nc.txt'",
                { cmd: "cat ~/CyberLab/reseau/message_nc.txt", expectContains: "bonjour" }),
              quiz("Un serveur de jeu vidéo en ligne utilise UDP plutôt que TCP. Pourquoi ?",
                ["Parce qu'UDP chiffre les données", "Parce que perdre un paquet occasionnel est moins grave qu'attendre une retransmission : la latence prime", "Parce qu'UDP n'utilise pas d'adresse IP", "Parce que TCP est interdit sur Internet"],
                1, "UDP sacrifie la fiabilité pour la latence : pas de poignée de main, pas d'attente de retransmission. TCP garantirait tout, mais avec des délais inacceptables pour du temps réel."),
            ],
            recap: "TCP/UDP, ports, sockets : tu sais inventorier ce qui écoute sur une machine et ouvrir une connexion à la main.",
          },
          {
            id: "l12", title: "DNS : l'annuaire d'Internet (et ses attaques)", minutes: 15, xp: 60, level: "Intermédiaire",
            requires: ["unix-basics"], prereq: ["l11"],
            objectives: ["Expliquer la résolution DNS et la hiérarchie des serveurs", "Interroger les enregistrements A, AAAA, MX, TXT avec dig", "Identifier les attaques DNS (usurpation, empoisonnement) et leurs défenses"],
            theory: `<p>Les humains retiennent des noms (<code>www.example.com</code>) ; les machines n'utilisent que des adresses IP. Le <strong>DNS</strong> (Domain Name System) fait la traduction, via une hiérarchie mondiale : serveurs racines, serveurs de domaines de premier niveau (.fr, .com), serveurs autoritaires du domaine, et caches locaux (dont celui de ton fournisseur d'accès ou ton résolveur). Un enregistrement <strong>A</strong> donne l'IPv4, <strong>AAAA</strong> l'IPv6, <strong>MX</strong> les serveurs de messagerie, <strong>TXT</strong> des textes libres (utilisés pour SPF/DKIM anti-spoofing e-mail), <strong>CNAME</strong> un alias.</p>
            <h4>Pourquoi le DNS est un enjeu de sécurité</h4>
            <p>Le DNS historique ne chiffre ni n'authentifie ses réponses : un attaquant sur le chemin (« man-in-the-middle ») ou sur le réseau local peut y répondre à la place du vrai serveur et rediriger ton navigateur vers un site piégé. C'est l'<strong>empoisonnement de cache</strong> et l'usurpation DNS. Les défenses modernes : <strong>DNS over HTTPS/TLS (DoH/DoT)</strong> qui chiffrent les requêtes vers un résolveur de confiance, et la validation <strong>DNSSEC</strong> qui signe les enregistrements. À l'inverse, le DNS est aussi un outil de reconnaissance défensif et offensif : cartographier les sous-domaines et enregistrements d'un domaine révèle son infrastructure (c'est de l'OSINT légitime sur ses propres actifs).</p>`,
            steps: [
              term("Interroge le DNS avec dig",
                `<p><code>dig</code> montre la réponse complète, le serveur utilisé et même le temps de réponse. Commence par un A, puis un MX.</p>`,
                "which dig || sudo apt-get install -y dnsutils; dig +short example.com A; echo ---MX---; dig +short example.com MX; echo ---TXT---; dig +short example.com TXT | head -n 3",
                { cmd: "dig +short example.com A | head -n 1", expectContains: "." },
                "Installe dnsutils si dig manque (bouton logiciels ou sudo apt)."),
              term("Trace la résolution complète",
                `<p><code>dig example.com</code> sans <code>+short</code> révèle la section ANSWER (TTL, classe, type) et le serveur interrogé. Le TTL (time-to-live) indique combien de temps la réponse peut être mise en cache.</p>`,
                "dig example.com | sed -n '1,25p'",
                { cmd: "dig example.com | grep -c ANSWER", expectContains: "1" }),
              quiz("Que se passe-t-il lors d'un empoisonnement de cache DNS réussi ?",
                ["Le site visé est supprimé d'Internet", "Le résolveur croit une fausse correspondance nom→IP et y redirige les visiteurs", "Les adresses IP deviennent publiques", "Le câble réseau est coupé"],
                1, "Le cache du résolveur contient une réponse forgée : toutes les requêtes suivantes partent vers l'IP de l'attaquant, jusqu'à expiration du TTL. DoH/DoT et DNSSEC visent à l'empêcher."),
              proj("Mini-projet : fiche DNS de ton domaine de lab",
                `<p>Choisis un domaine que tu contrôles (ou example.com) et écris dans <code>~/CyberLab/reseau/dns.md</code> ses enregistrements A, MX et TXT relevés avec dig, avec une phrase d'interprétation chacun.</p>`,
                "printf '# Fiche DNS\\n\\nA:\\n%s\\n\\nMX:\\n%s\\n\\nInterpretation : le DNS est l’annuaire d’Internet ; ses enregistrements revelent l’infrastructure (web, mail) d’un domaine.\\n' \"$(dig +short example.com A)\" \"$(dig +short example.com MX)\" > ~/CyberLab/reseau/dns.md && cat ~/CyberLab/reseau/dns.md",
                { cmd: "grep -i exemple ~/CyberLab/reseau/dns.md || grep -i DNS ~/CyberLab/reseau/dns.md", expectContains: "DNS" }),
            ],
            recap: "Tu interroges le DNS comme un professionnel (dig, types d'enregistrements, TTL) et tu comprends ses risques et ses défenses (DoH, DNSSEC).",
          },
          {
            id: "l13", title: "HTTP(S) : le web vu de l'intérieur", minutes: 18, xp: 70, level: "Intermédiaire",
            requires: ["curl"], prereq: ["l12"],
            objectives: ["Décomposer une requête/réponse HTTP (méthode, en-têtes, corps, codes)", "Utiliser curl pour inspecter le web et ses certificats", "Comprendre l'apport du chiffrement TLS (HTTPS)"],
            theory: `<p><strong>HTTP</strong> est un protocole texte, sans état, organisé en requêtes du client et réponses du serveur. Une requête commence par une ligne de méthode (<code>GET</code>, <code>POST</code>, <code>PUT</code>, <code>DELETE</code>…), suivie d'en-têtes (<code>Host</code>, <code>User-Agent</code>, <code>Content-Type</code>, <code>Cookie</code>, <code>Authorization</code>) et éventuellement d'un corps. La réponse contient un code de statut (<code>200</code> OK, <code>301</code> redirection, <code>404</code> introuvable, <code>403</code> interdit, <code>500</code> erreur serveur), des en-têtes (<code>Set-Cookie</code>, <code>Content-Security-Policy</code>…) et le corps (HTML, JSON…).</p>
            <h4>HTTPS = HTTP + TLS</h4>
            <p>HTTP transmet tout en clair : mots de passe, cookies de session, données personnelles lisibles par quiconque est sur le chemin. <strong>HTTPS</strong> ajoute <strong>TLS</strong> : un chiffrement négocié après vérification de l'identité du serveur via son <strong>certificat</strong>. On obtient confidentialité (personne ne lit), intégrité (personne ne modifie sans détection) et authentification du serveur. Nous détaillerons la cryptographie au module suivant ; retiens ici que la quasi-totalité des attaques web suppose qu'on sait lire une requête HTTP — c'est le langage sur lequel repose la sécurité web moderne.</p>
            <p><code>curl</code> est l'outil de référence pour explorer le web en ligne de commande : <code>curl -i</code> affiche les en-têtes, <code>-v</code> raconte la connexion TLS en détail, <code>-X POST -d</code> envoie des données. Combiné à <code>jq</code>, il permet d'analyser n'importe quelle API.</p>`,
            steps: [
              term("Inspecte une réponse HTTP",
                `<p>Interroge example.com avec curl en mode verbeux sur les en-têtes seulement.</p>`,
                "curl -sI https://example.com | head -n 12",
                { cmd: "curl -sI https://example.com | head -n 1", expectContains: "HTTP" },
                "curl -sI = silencieux + en-têtes seulement."),
              term("Regarde la négociation TLS",
                `<p><code>curl -v</code> raconte tout : résolution DNS, connexion TCP, handshake TLS, certificat du serveur, requête puis réponse.</p>`,
                "curl -sv https://example.com -o /dev/null 2>&1 | grep -E 'SSL connection|subject:|issuer:|Connected|HTTP/' | head -n 10",
                { cmd: "curl -sv https://example.com -o /dev/null 2>&1 | grep -i ssl | head -n 1", expectContains: "SSL" }),
              term("Envoie une requête POST JSON",
                `<p>Crée un corps JSON et envoie-le à un service d'écho (httpbin.org/anything). Observe la réponse formatée.</p>`,
                "curl -s -X POST https://httpbin.org/anything -H 'Content-Type: application/json' -d '{\"lab\":\"cyberlearn\",\"niveau\":1}' | head -c 600; echo",
                { cmd: "curl -s https://httpbin.org/anything | grep -c lab || true", expectContains: "0" },
                "Si httpbin est injoignable, la vérification sur les en-têtes HTTPS reste valide."),
              quiz("Un site transmet un formulaire de mot de passe en HTTP (sans S) sur un Wi-Fi de café. Quel est le risque principal ?",
                ["Le site sera plus lent", "Quiconque écoute le réseau peut lire le mot de passe et le cookie de session en clair", "Le navigateur révélera le mot de passe à Google", "Aucun risque, HTTP est chiffré par défaut"],
                1, "HTTP est en clair : TLS (HTTPS) est ce qui fournit confidentialité et intégrité. Sur un réseau non fiable, c'est la différence entre une conversation privée et une carte postale."),
              proj("Mini-projet : journal d'observation HTTP",
                `<p>Écris dans <code>~/CyberLab/reseau/http.md</code> : méthode, code de retour et 3 en-têtes observés sur https://example.com, plus une phrase sur ce que TLS a protégé.</p>`,
                "printf '# Observation HTTP\\n\\n%s\\n\\nTLS protege la confidentialite et l’integrite de l’echange et authentifie le serveur.\\n' \"$(curl -sI https://example.com | head -n 4)\" > ~/CyberLab/reseau/http.md && cat ~/CyberLab/reseau/http.md",
                { cmd: "grep -i TLS ~/CyberLab/reseau/http.md", expectContains: "TLS" }),
            ],
            recap: "Tu lis HTTP comme une partition (méthodes, codes, en-têtes) et tu sais ce que TLS y ajoute. C'est la base de toute la sécurité web à venir.",
          },
        ],
      },
    ],
  },

  // ===================================================================== M2 PROGRAMMATION
  {
    id: "m2", title: "Programmation pour la cybersécurité",
    desc: "Automatiser, comprendre les failles de l'intérieur, construire ses outils : Python, Bash, SQL et un aperçu du web/JavaScript. On écrit du code dès la première leçon — toujours avec des objectifs de sécurité en tête.",
    icon: "💻", color: "#f472b6", level: "Débutant → Intermédiaire",
    chapters: [
      {
        id: "m2-c1", title: "Python et Bash : les deux langages de l'administrateur sécurité",
        lessons: [
          {
            id: "l20", title: "Python : les fondamentaux", minutes: 20, xp: 80, level: "Débutant",
            requires: ["python3"], prereq: ["l10"],
            objectives: ["Écrire et exécuter un premier script Python proprement", "Maîtriser variables, listes, boucles et fonctions", "Lire et écrire des fichiers depuis Python"],
            theory: `<p>Python est le langage de référence de l'automatisation sécurité : lisible, riche en bibliothèques, présent partout. Sa syntaxe repose sur <strong>l'indentation</strong> pour délimiter les blocs — le code se lit presque comme du français, ce qui réduit les erreurs. Les concepts à maîtriser en premier : les <strong>variables</strong> (noms qui désignent des valeurs), les <strong>types</strong> de base (chaînes <code>str</code>, nombres <code>int</code>, listes, dictionnaires), les <strong>conditions</strong> (<code>if/elif/else</code>), les <strong>boucles</strong> (<code>for</code>, <code>while</code>) et les <strong>fonctions</strong> (des blocs réutilisables, testables).</p>
            <h4>Pourquoi programmer change tout en sécurité</h4>
            <p>Un outil imposant comme sqlmap ou nmap est, au fond, un programme Python ou C qui envoie des requêtes et interprète des réponses. Comprendre le code permet de : personnaliser un outil à son contexte, écrire un vérificateur d'audit sur mesure, et surtout <strong>comprendre les vulnérabilités de l'intérieur</strong> — une injection SQL n'a de secret que pour qui n'a jamais construit une requête. Nous écrirons donc des programmes, pas seulement des commandes.</p>
            <p>Les chaînes <code>f\"...{variable}...\"</code> (f-strings) insèrent des valeurs dans du texte — pratique mais, attention dès maintenant : concaténer ainsi des entrées utilisateur dans une requête SQL est <em>la</em> cause classique d'injection SQL. Nous le démontrerons dans le module web.</p>`,
            steps: [
              term("Premier script : variables et affichage",
                `<p>Crée <code>salutation.py</code> qui définit un nom, un objectif, et les affiche avec une f-string. Exécute-le avec python3.</p>`,
                "cat > ~/CyberLab/salutation.py <<'PYEOF'\nnom = \"apprenant CyberLearn\"\nobjectif = \"maitriser la cybersecurite\"\nprint(f\"Bonjour {nom} : objectif = {objectif}\")\nPYEOF\npython3 ~/CyberLab/salutation.py",
                { cmd: "python3 ~/CyberLab/salutation.py", expectContains: "objectif" }),
              term("Boucles et listes : compter les ports ouverts classiques",
                `<p>Écris un script qui parcourt une liste de (service, port) et affiche chacun. C'est exactement la structure d'un mini-scan… côté affichage.</p>`,
                "cat > ~/CyberLab/ports.py <<'PYEOF'\nservices = [(\"SSH\", 22), (\"HTTP\", 80), (\"HTTPS\", 443), (\"DNS\", 53)]\nfor nom, port in services:\n    print(f\"{nom} -> port {port}\")\nprint(f\"Total : {len(services)} services\")\nPYEOF\npython3 ~/CyberLab/ports.py",
                { cmd: "python3 ~/CyberLab/ports.py", expectContains: "HTTPS" }),
              term("Fonctions et fichiers : un journal automatique",
                `<p>Une fonction <code>journal()</code> qui date et écrit une ligne dans un fichier : la base de toute journalisation applicative.</p>`,
                "cat > ~/CyberLab/journal.py <<'PYEOF'\nfrom datetime import datetime\n\ndef journal(message):\n    horodatage = datetime.now().strftime(\"%Y-%m-%d %H:%M:%S\")\n    ligne = f\"[{horodatage}] {message}\"\n    with open(\"/home/\" + __import__(\"getpass\").getuser() + \"/CyberLab/journal.log\", \"a\", encoding=\"utf-8\") as f:\n        f.write(ligne + \"\\n\")\n    print(ligne)\n\njournal(\"Script journal.py execute\")\nPYEOF\npython3 ~/CyberLab/journal.py && tail -n 2 ~/CyberLab/journal.log",
                { cmd: "tail -n 1 ~/CyberLab/journal.log", expectContains: "journal.py" },
                "Le chemin est construit avec getuser() pour fonctionner quel que soit ton nom d'utilisateur."),
              quiz("Dans <code>for nom, port in services:</code>, que se passe-t-il à chaque tour ?",
                ["La liste est vidée", "nom et port reçoivent chacun un élément du couple en cours", "Python affiche une erreur", "La boucle s'arrête"],
                1, "C'est le dépaquetage (unpacking) : chaque élément de la liste est un tuple (nom, port), décomposé dans les deux variables."),
              proj("Projet : mini analyseur de journal",
                `<p>Écris <code>~/CyberLab/analyse_logs.py</code> qui lit <code>~/CyberLab/navigation/appli.log</code> (créé en leçon terminal) et compte les lignes contenant « ERREUR ». Il doit afficher le compte et l'écrire dans <code>~/CyberLab/rapport_logs.txt</code>.</p>`,
                "cat > ~/CyberLab/analyse_logs.py <<'PYEOF'\nimport os\nchemin = os.path.expanduser(\"~/CyberLab/navigation/appli.log\")\ncompteur = 0\nwith open(chemin, encoding=\"utf-8\") as f:\n    for ligne in f:\n        if \"ERREUR\" in ligne:\n            compteur += 1\nrapport = f\"Lignes ERREUR : {compteur}\"\nprint(rapport)\nwith open(os.path.expanduser(\"~/CyberLab/rapport_logs.txt\"), \"w\", encoding=\"utf-8\") as sortie:\n    sortie.write(rapport + \"\\n\")\nPYEOF\npython3 ~/CyberLab/analyse_logs.py && cat ~/CyberLab/rapport_logs.txt",
                { cmd: "cat ~/CyberLab/rapport_logs.txt", expectContains: "ERREUR" }),
            ],
            recap: "Variables, boucles, fonctions, fichiers : tu écris tes premiers programmes d'analyse — la porte d'entrée de l'automatisation sécurité.",
          },
          {
            id: "l21", title: "Python réseau et HTTP : sockets et requêtes", minutes: 20, xp: 80, level: "Intermédiaire",
            requires: ["python3", "curl"], prereq: ["l20", "l13"],
            objectives: ["Ouvrir une connexion TCP avec le module socket", "Tester un port (première sonde, sur ta machine uniquement)", "Récupérer une page HTTP avec urllib et analyser son statut"],
            theory: `<p>Savoir programmer <em>et</em> comprendre le réseau se combinent dans les <strong>sockets</strong> : en Python, le module <code>socket</code> donne accès aux connexions TCP/UDP de bas niveau. <code>socket.create_connection((hôte, port))</code> tente une connexion TCP — exactement ce que fait un outil de scan, en plus lent et pédagogique. Lève une exception <code>ConnectionRefusedError</code> si rien n'écoute : c'est le signe « port fermé », distinct d'un port « filtré » (pas de réponse).</p>
            <h4>HTTP en Python</h4>
            <p>Pour le niveau applicatif, <code>urllib.request</code> (inclus) ou la bibliothèque <code>requests</code> (à installer via pip) envoient des requêtes HTTP et lisent les réponses. Un bon client de sécurité gère toujours les erreurs réseau (<code>URLError</code>, délais dépassés) : un scan robuste ne plante jamais sur la première machine éteinte. <strong>Règle du lab</strong> : ces sondes ne visent que 127.0.0.1 ou des systèmes t'appartenant, avec <code>timeout</code> court et jamais en rafale agressive.</p>`,
            steps: [
              term("Sonde de port en Python (127.0.0.1 uniquement)",
                `<p>Teste les ports 22, 80, 443 de ta propre machine avec un timeout de 0,5 s. Le script distingue ouvert / fermé / filtré.</p>`,
                "cat > ~/CyberLab/sonde.py <<'PYEOF'\nimport socket\nfor port in (22, 80, 443, 9001):\n    s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)\n    s.settimeout(0.5)\n    try:\n        s.connect((\"127.0.0.1\", port))\n        print(f\"port {port} : OUVERT\")\n    except ConnectionRefusedError:\n        print(f\"port {port} : ferme\")\n    except OSError:\n        print(f\"port {port} : filtre/indisponible\")\n    finally:\n        s.close()\nPYEOF\npython3 ~/CyberLab/sonde.py",
                { cmd: "python3 ~/CyberLab/sonde.py", expectContains: "port" }),
              term("Client HTTP minimal avec urllib",
                `<p>Récupère https://example.com, affiche le code de statut et la présence du mot « Example » dans le corps.</p>`,
                "cat > ~/CyberLab/client_http.py <<'PYEOF'\nimport urllib.request\ntry:\n    with urllib.request.urlopen(\"https://example.com\", timeout=10) as r:\n        corps = r.read().decode(\"utf-8\", \"replace\")\n        print(\"Statut :\", r.status)\n        print(\"Contient 'Example' :\", \"Example\" in corps)\nexcept Exception as e:\n    print(\"Erreur reseau :\", e)\nPYEOF\npython3 ~/CyberLab/client_http.py",
                { cmd: "python3 ~/CyberLab/client_http.py", expectContains: "Statut" }),
              quiz("Une connexion refusée (ConnectionRefusedError) signifie le plus souvent…",
                ["Le réseau est coupé", "La machine répond mais rien n'écoute sur ce port (ou un pare-feu rejette activement)", "Le câble est débranché", "Le port est ouvert"],
                1, "Refusé = réponse immédiate « personne ici ». Filtré = silence (timeout) : un pare-feu laisse tomber les paquets sans répondre."),
              proj("Projet : vérificateur de service local",
                `<p>Écris <code>~/CyberLab/verif_service.py</code> : il tente de se connecter à 127.0.0.1:22 (SSH) et écrit le résultat dans <code>~/CyberLab/etat_service.txt</code> (« SSH ouvert » ou « SSH ferme »).</p>`,
                "cat > ~/CyberLab/verif_service.py <<'PYEOF'\nimport socket, os\ns = socket.socket(); s.settimeout(1.0)\ntry:\n    s.connect((\"127.0.0.1\", 22)); resultat = \"SSH ouvert\"\nexcept OSError:\n    resultat = \"SSH ferme\"\nfinally:\n    s.close()\nprint(resultat)\nwith open(os.path.expanduser(\"~/CyberLab/etat_service.txt\"), \"w\", encoding=\"utf-8\") as f:\n    f.write(resultat + \"\\n\")\nPYEOF\npython3 ~/CyberLab/verif_service.py && cat ~/CyberLab/etat_service.txt",
                { cmd: "cat ~/CyberLab/etat_service.txt", expectContains: "SSH" }),
            ],
            recap: "Sockets, sondes et client HTTP en Python : tu construis les briques élémentaires des outils de sécurité.",
          },
          {
            id: "l22", title: "Bash scripting : automatiser l'administration", minutes: 18, xp: 70, level: "Intermédiaire",
            requires: ["python3"], prereq: ["l03", "l20"],
            objectives: ["Écrire un script bash (shebang, variables, arguments)", "Utiliser conditions et boucles en bash", "Automatiser un audit simple sur sa propre machine"],
            theory: `<p>Bash est le langage d'administration de Linux : il orchestre les commandes système, les fichiers et les services. Un script commence par le <strong>shebang</strong> <code>#!/bin/bash</code> qui indique au noyau quel interprète lancer. Les variables se déclarent sans type (<code>nom=\"valeur\"</code>) et se référencent avec <code>$nom</code> ; les arguments du script sont <code>$1</code>, <code>$2</code>… La sortie d'une commande se capture avec <code>$(...)</code>.</p>
            <h4>Conditions et pièges classiques</h4>
            <p>Les tests se font entre crochets : <code>[ \"$x\" = \"oui\" ]</code>, <code>[ -f fichier ]</code> (existe), <code>[ -z \"$var\" ]</code> (vide). Deux pièges à connaître dès le départ : les <strong>espaces</strong> autour de <code>=</code> sont obligatoires dans les tests, et une variable non protégée par des guillemets se découpe sur les espaces — source classique de bugs… et parfois de failles quand un script d'administration manipule des noms de fichiers fournis par un utilisateur. En sécurité, un script privilégié (sudo) est du code comme un autre : il doit valider ses entrées.</p>`,
            steps: [
              term("Premier script bash avec argument",
                `<p>Crée <code>salut.sh</code> qui affiche « Bonjour &lt;argument&gt; » et la date. Rends-le exécutable et lance-le.</p>`,
                "cat > ~/CyberLab/salut.sh <<'SHEOF'\n#!/bin/bash\n# salut.sh : premier script bash\nnom=\"${1:-apprenant}\"\necho \"Bonjour $nom\"\necho \"Nous sommes le $(date '+%F')\"\nSHEOF\nchmod +x ~/CyberLab/salut.sh && ~/CyberLab/salut.sh CyberLearn",
                { cmd: "~/CyberLab/salut.sh Test", expectContains: "Test" }),
              term("Condition : tester un fichier",
                `<p>Écris un script qui vérifie la présence d'un fichier passé en argument et réagit en conséquence.</p>`,
                "cat > ~/CyberLab/verif_fichier.sh <<'SHEOF'\n#!/bin/bash\ncible=\"$1\"\nif [ -f \"$cible\" ]; then\n  echo \"FICHIER PRESENT : $cible ($(stat -c %s \"$cible\") octets)\"\nelse\n  echo \"FICHIER ABSENT : $cible\"\nfi\nSHEOF\nchmod +x ~/CyberLab/verif_fichier.sh && ~/CyberLab/verif_fichier.sh ~/CyberLab/salutation.py && ~/CyberLab/verif_fichier.sh ~/CyberLab/n-existe-pas.txt",
                { cmd: "~/CyberLab/verif_fichier.sh ~/CyberLab/salutation.py", expectContains: "PRESENT" }),
              term("Boucle : inventaire des fichiers du lab",
                `<p>Une boucle <code>for</code> sur les fichiers du lab affiche nom et taille. C'est le motif de tous les scripts d'audit.</p>`,
                "for f in ~/CyberLab/*.py; do echo \"$(basename \"$f\") : $(stat -c %s \"$f\") octets\"; done",
                { cmd: "ls ~/CyberLab/*.py >/dev/null && echo ok", expectContains: "ok" }),
              proj("Projet : script d'audit système du lab",
                `<p>Crée <code>~/CyberLab/audit_lab.sh</code> qui produit un rapport <code>~/CyberLab/audit_lab.txt</code> contenant : date, utilisateur, nombre de fichiers du lab, et les 3 processus les plus gourmands en mémoire (ps). Exécute-le.</p>`,
                "cat > ~/CyberLab/audit_lab.sh <<'SHEOF'\n#!/bin/bash\nrapport=\"$HOME/CyberLab/audit_lab.txt\"\n{\necho \"=== RAPPORT D'AUDIT LAB ===\"\necho \"Date : $(date '+%F %T')\"\necho \"Utilisateur : $(whoami)\"\necho \"Fichiers dans CyberLab (recursif) : $(find ~/CyberLab -type f | wc -l)\"\necho \"Top memoire :\"\nps aux --sort=-%mem | head -n 4\necho \"Ports en ecoute :\"\nss -tuln | head -n 6\n} > \"$rapport\"\ncat \"$rapport\"\nSHEOF\nchmod +x ~/CyberLab/audit_lab.sh && ~/CyberLab/audit_lab.sh",
                { cmd: "cat ~/CyberLab/audit_lab.txt", expectContains: "AUDIT" }),
            ],
            recap: "Tu écris des scripts bash sûrs et utiles (arguments, tests, boucles) : l'arme quotidienne de l'administrateur — et du défenseur.",
          },
          {
            id: "l23", title: "Bases de données SQL et aperçu JavaScript/TypeScript", minutes: 18, xp: 70, level: "Intermédiaire",
            requires: ["sqlite3", "nodejs"], prereq: ["l20"],
            objectives: ["Créer une base SQLite et des tables, insérer et interroger (SELECT, WHERE)", "Comprendre pourquoi la concaténation SQL est dangereuse (requêtes préparées)", "Situer JavaScript/TypeScript dans le développement web moderne"],
            theory: `<p>Presque toute application web repose sur une <strong>base de données relationnelle</strong> interrogée en <strong>SQL</strong>. Quatre opérations couvrent l'essentiel : <code>CREATE TABLE</code> (structure), <code>INSERT</code> (ajouter), <code>SELECT ... WHERE</code> (lire avec condition), <code>UPDATE/DELETE</code>. SQLite est idéal pour apprendre : la base est un simple fichier, sans serveur.</p>
            <h4>Le point critique : comment la requête est construite</h4>
            <p>Une requête sûre sépare le <em>code</em> (la structure SQL, fixe) des <em>données</em> (valeurs, fournies à part) : ce sont les <strong>requêtes préparées</strong>. Une requête construite par concaténation de texte (<code>\"SELECT * FROM users WHERE name = '\" + saisie + \"'\"</code>) confond code et données : un attaquant peut alors injecter du SQL dans la saisie. C'est l'injection SQL, que nous exploiterons en lab au module web — en la comprenant d'abord de l'intérieur, ici, du côté de la base.</p>
            <h4>JavaScript et TypeScript : l'autre moitié du web</h4>
            <p><strong>JavaScript</strong> est le langage du navigateur (et, via Node.js, du serveur). <strong>TypeScript</strong> ajoute un système de types statique qui attrape des erreurs avant l'exécution — de plus en plus la norme pour les applications critiques. En sécurité web, JavaScript est incontournable : XSS, cookies, politique de même origine (same-origin policy) se jouent côté navigateur. Tu n'as pas besoin de devenir développeur front-end ici, mais lire du JS et lancer un serveur Node font partie du bagage.</p>`,
            steps: [
              term("Crée ta première base SQLite",
                `<p>Crée <code>lab.db</code> avec une table <code>utilisateurs</code>, insère deux comptes de lab, puis interroge-les.</p>`,
                "rm -f ~/CyberLab/lab.db; sqlite3 ~/CyberLab/lab.db \"CREATE TABLE utilisateurs (id INTEGER PRIMARY KEY, nom TEXT, role TEXT); INSERT INTO utilisateurs (nom, role) VALUES ('alice','admin'), ('bob','invite'); SELECT id, nom, role FROM utilisateurs;\"",
                { cmd: "sqlite3 ~/CyberLab/lab.db \"SELECT nom FROM utilisateurs WHERE role='admin';\"", expectContains: "alice" }),
              term("WHERE : la condition qui change tout",
                `<p>Observe la différence entre « tous les enregistrements » et « ceux qui vérifient une condition ». C'est cette condition que manipule l'injection SQL…</p>`,
                "sqlite3 ~/CyberLab/lab.db \"SELECT * FROM utilisateurs WHERE role='invite';\"; echo \"--- compteur ---\"; sqlite3 ~/CyberLab/lab.db \"SELECT COUNT(*) FROM utilisateurs;\"",
                { cmd: "sqlite3 ~/CyberLab/lab.db \"SELECT COUNT(*) FROM utilisateurs;\"", expectContains: "2" }),
              term("Vérifie ton environnement JavaScript",
                `<p>Node.js et npm permettent d'écrire et lancer du JavaScript côté serveur. Affiche leurs versions.</p>`,
                "node --version; npm --version",
                { cmd: "node --version", expectContains: "v" },
                "Installe le paquet « Node.js + npm » depuis le gestionnaire de logiciels si besoin."),
              quiz("Pourquoi les requêtes préparées protègent-elles contre l'injection SQL ?",
                ["Elles chiffrent la base", "Elles séparent la structure SQL (code fixe) des données : la saisie ne peut jamais être interprétée comme du code", "Elles sont plus rapides", "Elles suppriment le mot de passe"],
                1, "Avec une requête préparée, le pilote envoie séparément la structure et les valeurs : une valeur contenant ' OR 1=1 -- reste une simple chaîne, jamais une instruction."),
              proj("Projet : requête préparée en Python (sqlite3)",
                `<p>Écris <code>~/CyberLab/requete_sure.py</code> qui cherche un utilisateur par son nom en utilisant un paramètre <code>?</code> (requête préparée), puis teste avec « alice » et avec une tentative d'injection <code>' OR 1=1 --</code> : la seconde ne doit rien retourner.</p>`,
                "cat > ~/CyberLab/requete_sure.py <<'PYEOF'\nimport sqlite3, os\nbase = os.path.expanduser(\"~/CyberLab/lab.db\")\nconn = sqlite3.connect(base)\ndef chercher(nom):\n    curseur = conn.execute(\"SELECT nom, role FROM utilisateurs WHERE nom = ?\", (nom,))\n    return curseur.fetchall()\nprint(\"Recherche alice :\", chercher(\"alice\"))\nprint(\"Tentative injection :\", chercher(\"' OR 1=1 --\"))\nconn.close()\nPYEOF\npython3 ~/CyberLab/requete_sure.py",
                { cmd: "python3 ~/CyberLab/requete_sure.py", expectContains: "alice" }),
            ],
            recap: "SQL maîtrisé côté base + requêtes préparées comprises : tu as les deux faces de la pièce avant d'exploiter la faille en lab web.",
          },
        ],
      },
    ],
  },

  // ===================================================================== M3 CRYPTO
  {
    id: "m3", title: "Cryptographie et authentification",
    desc: "Hasher, chiffrer, signer, authentifier : les primitives sur lesquelles repose toute la sécurité moderne. On les manipule avec openssl et GnuPG, en distinguant toujours les concepts des outils.",
    icon: "🔐", color: "#fbbf24", level: "Intermédiaire",
    chapters: [
      {
        id: "m3-c1", title: "Primitives cryptographiques",
        lessons: [
          {
            id: "l30", title: "Fonctions de hachage, sel et stockage de mots de passe", minutes: 18, xp: 80, level: "Intermédiaire",
            requires: ["openssl", "python3"], prereq: ["l13"],
            objectives: ["Expliquer ce qu'est une fonction de hachage (empreinte, avalanche, préimage)", "Distinguer hachage rapide (SHA-256) et hachage lent de mots de passe (bcrypt, argon2)", "Comprendre le rôle du sel contre les tables arc-en-ciel"],
            theory: `<p>Une <strong>fonction de hachage</strong> transforme n'importe quelle donnée en empreinte de taille fixe (SHA-256 → 256 bits, soit 64 caractères hexadécimaux). Trois propriétés la définissent : elle est <strong>rapide</strong> à calculer dans le sens direct, <strong>irréversible</strong> en pratique (retrouver l'entrée depuis l'empreinte est infaisable), et <strong>sensible</strong> (changer un bit d'entrée change ~la moitié des bits de sortie : l'« effet avalanche »). Usages : vérifier l'intégrité d'un téléchargement, identifier un fichier, construire des signatures.</p>
            <h4>Et les mots de passe ?</h4>
            <p>Stocker un mot de passe en clair est une faute professionnelle grave (les fuites de bases le rappellent régulièrement). Stocker son SHA-256 est presque aussi mauvais : les attaquants testent des milliards de candidats par seconde sur GPU. La bonne pratique : un algorithme <strong>lent et salé</strong> conçu pour les mots de passe (<strong>bcrypt</strong>, <strong>scrypt</strong>, <strong>argon2</strong>), avec un <strong>sel</strong> unique et aléatoire par utilisateur. Le sel empêche les tables arc-en-ciel précalculées et fait qu'un même mot de passe donne des empreintes différentes pour chaque compte. Au moment de la connexion, on re-hache la saisie avec le même sel et on compare.</p>`,
            steps: [
              term("Calcule des empreintes SHA-256",
                `<p>Hache le fichier manifeste du lab avant/après une modification d'un caractère : l'empreinte change complètement (avalanche).</p>`,
                "echo \"message du lab\" > ~/CyberLab/crypto_msg.txt; sha256sum ~/CyberLab/crypto_msg.txt | tee ~/CyberLab/crypto_msg.sha256; echo \"message du lab2\" >> ~/CyberLab/crypto_msg.txt; sha256sum ~/CyberLab/crypto_msg.txt",
                { cmd: "cat ~/CyberLab/crypto_msg.sha256", expectContains: "crypto_msg" }),
              term("Observe l'avalanche en Python (hashlib)",
                `<p>Compare SHA-256 de « a » et « b » : aucune ressemblance, alors que les entrées diffèrent d'un seul caractère.</p>`,
                "python3 -c \"import hashlib; print('a ->', hashlib.sha256(b'a').hexdigest()[:20]+'...'); print('b ->', hashlib.sha256(b'b').hexdigest()[:20]+'...')\"",
                { cmd: "python3 -c \"import hashlib; print(hashlib.sha256(b'a').hexdigest())\"", expectContains: "ca978112" }),
              term("Le sel change tout : même mot de passe, empreintes différentes",
                `<p>Simule deux comptes avec le même mot de passe mais des sels différents : les empreintes stockées sont incomparables.</p>`,
                "cat > ~/CyberLab/sel_demo.py <<'PYEOF'\nimport hashlib\ndef empreinte(mdp, sel):\n    return hashlib.sha256((sel + mdp).encode()).hexdigest()\nmdp = \"lab-secret-123\"\nprint(\"alice (sel A) :\", empreinte(mdp, \"sel-ALPHA-9f\")[:24])\nprint(\"bob   (sel B) :\", empreinte(mdp, \"sel-BETA-77x\")[:24])\nprint(\"Meme mdp, empreintes differentes grace au sel :\", empreinte(mdp,\"sel-ALPHA-9f\") != empreinte(mdp,\"sel-BETA-77x\"))\nPYEOF\npython3 ~/CyberLab/sel_demo.py",
                { cmd: "python3 ~/CyberLab/sel_demo.py", expectContains: "True" }),
              quiz("Pourquoi ne jamais stocker un mot de passe en SHA-256 simple ?",
                ["SHA-256 est trop lent", "Les GPU testent des milliards de SHA-256/sec : un mot de passe faible tombe vite ; il faut un algorithme lent et salé (argon2, bcrypt)", "SHA-256 ne fonctionne pas sur Linux", "Parce que c'est interdit par la loi"],
                1, "La vitesse de SHA-256 — une qualité pour les fichiers — est un défaut pour les mots de passe. Les fonctions dédiées (argon2id…) rendent chaque essai coûteux en temps et mémoire."),
              proj("Projet : vérificateur d'intégrité de fichier",
                `<p>Écris <code>~/CyberLab/crypto/verifie_integrite.py</code> qui calcule le SHA-256 d'un fichier passé en argument et le compare à une empreinte de référence stockée dans <code>reference.sha256</code> ; il écrit « INTEGRE » ou « MODIFIE » dans <code>resultat.txt</code>. Teste-le sur ton manifeste.</p>`,
                "mkdir -p ~/CyberLab/crypto; sha256sum ~/CyberLab/MANIFESTE.md | awk '{print $1}' > ~/CyberLab/crypto/reference.sha256; cat > ~/CyberLab/crypto/verifie_integrite.py <<'PYEOF'\nimport hashlib, os, sys\nbase = os.path.expanduser(\"~/CyberLab\")\ncible = sys.argv[1] if len(sys.argv) > 1 else os.path.join(base, \"MANIFESTE.md\")\nref = open(os.path.join(base, \"crypto/reference.sha256\"), encoding=\"utf-8\").read().strip()\nempreinte = hashlib.sha256(open(cible, \"rb\").read()).hexdigest()\nverdict = \"INTEGRE\" if empreinte == ref else \"MODIFIE\"\nprint(verdict)\nopen(os.path.join(base, \"crypto/resultat.txt\"), \"w\", encoding=\"utf-8\").write(verdict + \"\\n\")\nPYEOF\npython3 ~/CyberLab/crypto/verifie_integrite.py; cat ~/CyberLab/crypto/resultat.txt",
                { cmd: "cat ~/CyberLab/crypto/resultat.txt", expectContains: "INTEGRE" }),
            ],
            recap: "Hachage, avalanche, sel, fonctions lentes : tu sais pourquoi et comment stocker un mot de passe correctement.",
          },
          {
            id: "l31", title: "Chiffrement symétrique et asymétrique (RSA, GPG)", minutes: 20, xp: 90, level: "Intermédiaire",
            requires: ["openssl", "gnupg"], prereq: ["l30"],
            objectives: ["Distinguer chiffrement symétrique (AES) et asymétrique (RSA)", "Expliquer la distribution de clés et le problème de l'échange de clés", "Chiffrer/déchiffrer un fichier avec openssl et GnuPG"],
            theory: `<p>Le <strong>chiffrement symétrique</strong> (AES) utilise la même clé pour chiffrer et déchiffrer : rapide, idéal pour les gros volumes, mais il faut partager la clé secrètement — le fameux <strong>problème de la distribution de clés</strong>. Le <strong>chiffrement asymétrique</strong> (RSA, ECC) utilise une <strong>paire</strong> : une clé publique (diffusable) qu'on utilise pour chiffrer, et une clé privée (secrète) pour déchiffrer. N'importe qui peut chiffrer pour toi ; seul toi peux déchiffrer. En sens inverse, signer avec la clé privée permet à tous de vérifier l'origine (signature).</p>
            <h4>Le compromis moderne : hybride</h4>
            <p>Les systèmes réels combinent les deux : une clé asymétrique protège l'<em>échange</em> d'une <strong>clé de session</strong> symétrique éphémère, qui chiffre ensuite le trafic (c'est exactement le principe de TLS). <strong>GnuPG/OpenPGP</strong> applique ce modèle aux fichiers et e-mails : chacun publie sa clé publique, les messages sont chiffrés pour le destinataire et signés par l'expéditeur.</p>
            <p>Deux pièges à retenir : la sécurité repose sur la <strong>gestion des clés privées</strong> (jamais commises dans un dépôt, jamais envoyées en clair) et sur la <strong>génération aléatoire</strong> de celles-ci. Un algorithme parfait avec une clé faible ou mal gardée ne protège rien.</p>`,
            steps: [
              term("Chiffrement symétrique AES avec openssl",
                `<p>Chiffre le fichier message avec AES-256-CBC et un mot de passe de lab, puis déchiffre-le et compare.</p>`,
                "echo \"Rendez-vous au lab a 18h - donnee confidentielle\" > ~/CyberLab/crypto/secret.txt; openssl enc -aes-256-cbc -salt -pbkdf2 -in ~/CyberLab/crypto/secret.txt -out ~/CyberLab/crypto/secret.txt.enc -pass pass:lab-secret-123; ls -l ~/CyberLab/crypto/secret.txt.enc; openssl enc -d -aes-256-cbc -pbkdf2 -in ~/CyberLab/crypto/secret.txt.enc -out ~/CyberLab/crypto/secret_dechiffre.txt -pass pass:lab-secret-123; cat ~/CyberLab/crypto/secret_dechiffre.txt",
                { cmd: "cat ~/CyberLab/crypto/secret_dechiffre.txt", expectContains: "lab" }),
              term("Génère une paire de clés GPG de lab",
                `<p>Crée une clé GPG rapide (batch, sans phrase secrète — uniquement pour le lab) et liste-la.</p>`,
                "cat > ~/CyberLab/crypto/gpg_batch.txt <<'GPGEOF'\nKey-Type: RSA\nKey-Length: 2048\nName-Real: Lab CyberLearn\nName-Email: lab@cyberlearn.local\nExpire-Date: 0\n%no-protection\n%commit\nGPGEOF\ngpg --batch --gen-key ~/CyberLab/crypto/gpg_batch.txt 2>&1 | tail -n 3; gpg --list-keys --with-colons | grep -E 'pub|uid' | head -n 4",
                { cmd: "gpg --list-keys lab@cyberlearn.local 2>/dev/null | grep -c Lab", expectContains: "1" },
                "Si une clé existe déjà, gpg le signale : la vérification passera quand même."),
              term("Chiffre pour la clé publique, déchiffre avec la privée",
                `<p>Le message chiffré avec ta clé publique ne peut être lu qu'avec ta clé privée. Vérifie le cycle complet.</p>`,
                "echo \"Message pour le lab\" > ~/CyberLab/crypto/pour_gpg.txt; gpg --batch --yes --trust-model always -e -r lab@cyberlearn.local -o ~/CyberLab/crypto/pour_gpg.txt.gpg ~/CyberLab/crypto/pour_gpg.txt; gpg --batch --yes -d ~/CyberLab/crypto/pour_gpg.txt.gpg > ~/CyberLab/crypto/pour_gpg_lu.txt; cat ~/CyberLab/crypto/pour_gpg_lu.txt",
                { cmd: "cat ~/CyberLab/crypto/pour_gpg_lu.txt", expectContains: "lab" }),
              quiz("À quoi sert la clé publique dans un schéma asymétrique ?",
                ["À déchiffrer les messages de tout le monde", "À être diffusée largement : elle sert à chiffrer pour le propriétaire (et à vérifier ses signatures)", "À remplacer le mot de passe", "À rien, seule la privée compte"],
                1, "La clé publique peut être publiée partout : chiffrer avec elle ne donne accès qu'au détenteur de la privée. C'est elle aussi qui vérifie les signatures."),
              proj("Projet : coffre GPG du lab",
                `<p>Écris dans <code>~/CyberLab/crypto/coffre_gpg.md</code> : comment tu chiffrerais un fichier pour un collègue (étapes : obtenir sa clé publique, vérifier son empreinte par un canal sûr, chiffrer, lui transmettre). Vérification : le fichier mentionne « publique ».</p>`,
                "printf '# Coffre GPG du lab\\n\\n1. Obtenir la cle publique du collegue.\\n2. Verifier son empreinte par un deuxieme canal (telephone, en personne).\\n3. Chiffrer le fichier avec gpg -e -r collegue.\\n4. Transmettre : seul le collegue dechiffre avec sa cle privee.\\n' > ~/CyberLab/crypto/coffre_gpg.md && cat ~/CyberLab/crypto/coffre_gpg.md",
                { cmd: "grep -i publique ~/CyberLab/crypto/coffre_gpg.md", expectContains: "publique" }),
            ],
            recap: "AES pour la vitesse, RSA/GPG pour l'échange de clés : tu as manipulé les deux mondes et compris le modèle hybride de TLS.",
          },
          {
            id: "l32", title: "TLS et certificats : l'identité sur Internet", minutes: 18, xp: 80, level: "Intermédiaire",
            requires: ["openssl", "curl"], prereq: ["l31"],
            objectives: ["Décrire la poignée de main TLS (négociation + échange de clés)", "Lire un certificat X.509 (émetteur, sujet, dates, empreintes)", "Créer un certificat auto-signé pour un lab local"],
            theory: `<p>Quand ton navigateur affiche un cadenas, une négociation <strong>TLS</strong> a eu lieu : le client et le serveur se sont mis d'accord sur des algorithmes, le serveur a présenté son <strong>certificat</strong> (un document signé par une autorité de certification, CA, qui lie un nom de domaine à une clé publique), le client a vérifié la signature et la validité, puis les deux ont dérivé des clés de session symétriques pour chiffrer tout le trafic. Résultat : confidentialité, intégrité, et preuve que tu parles au vrai serveur.</p>
            <h4>Lire un certificat</h4>
            <p>Un certificat X.509 contient : le sujet (nom de domaine), l'émetteur (la CA), les dates de validité, la clé publique et la signature de la CA. <code>openssl s_client</code> interroge un serveur réel ; <code>curl -v</code> montre la même négociation. Les <strong>certificats auto-signés</strong> (signés par ta propre clé) sont parfaits pour un lab local, mais les navigateurs les signalent comme non fiables : pas de CA tierce pour les valider. Comprendre cette alerte évite de la contourner aveuglément sur de vrais sites.</p>`,
            steps: [
              term("Inspecte le certificat d'un vrai serveur",
                `<p>Interroge example.com:443 avec openssl s_client et extrais sujet/émetteur/dates. (Ctrl+D ferme si besoin.)</p>`,
                "echo | openssl s_client -connect example.com:443 -servername example.com 2>/dev/null | openssl x509 -noout -subject -issuer -dates -fingerprint -sha256",
                { cmd: "echo | openssl s_client -connect example.com:443 -servername example.com 2>/dev/null | openssl x509 -noout -subject", expectContains: "CN" },
                "Vérifie la connexion Internet ; la commande aboutit en quelques secondes."),
              term("Crée un certificat auto-signé pour ton lab",
                `<p>Génère une clé privée et un certificat pour 127.0.0.1, valides 365 jours. C'est ce que ferait un mini-serveur HTTPS de lab.</p>`,
                "openssl req -x509 -newkey rsa:2048 -keyout ~/CyberLab/crypto/lab.key -out ~/CyberLab/crypto/lab.crt -days 365 -nodes -subj \"/CN=127.0.0.1\" -addext \"subjectAltName=IP:127.0.0.1\" 2>&1 | tail -n 2; openssl x509 -in ~/CyberLab/crypto/lab.crt -noout -subject -dates",
                { cmd: "openssl x509 -in ~/CyberLab/crypto/lab.crt -noout -subject", expectContains: "127.0.0.1" }),
              term("Protège ta clé privée (600) et vérifie le couple",
                `<p>Une clé privée lisible par tous annule toute la protection. Restreins-la, puis vérifie que clé et certificat partagent le même module.</p>`,
                "chmod 600 ~/CyberLab/crypto/lab.key; ls -l ~/CyberLab/crypto/lab.key; echo \"Cert :\"; openssl x509 -in ~/CyberLab/crypto/lab.crt -noout -modulus | sha256sum; echo \"Cle :\"; openssl rsa -in ~/CyberLab/crypto/lab.key -noout -modulus 2>/dev/null | sha256sum",
                { cmd: "stat -c %a ~/CyberLab/crypto/lab.key", expectContains: "600" }),
              quiz("Que garantit principalement un certificat signé par une CA reconnue ?",
                ["Que le site est légal", "Que la clé publique présentée appartient bien au domaine annoncé (authentification), via la chaîne de confiance", "Que le site est rapide", "Que personne ne peut pirater le serveur"],
                1, "La CA atteste le lien domaine↔clé publique. Cela authentifie le serveur, mais ne dit rien de la sécurité du code du site lui-même."),
              proj("Projet : fiche du certificat de lab",
                `<p>Génère <code>~/CyberLab/crypto/fiche_certificat.txt</code> contenant sujet, dates et empreinte SHA-256 de ton certificat de lab, plus une ligne expliquant pourquoi un navigateur le marquerait « non fiable ».</p>`,
                "{ openssl x509 -in ~/CyberLab/crypto/lab.crt -noout -subject -issuer -dates; openssl x509 -in ~/CyberLab/crypto/lab.crt -noout -fingerprint -sha256; echo \"Auto-signe : aucune CA tierce ne le valide, d'ou l'alerte du navigateur.\"; } > ~/CyberLab/crypto/fiche_certificat.txt; cat ~/CyberLab/crypto/fiche_certificat.txt",
                { cmd: "cat ~/CyberLab/crypto/fiche_certificat.txt", expectContains: "CN" }),
            ],
            recap: "Handshake TLS, chaîne de confiance, certificats auto-signés : tu sais lire, créer et protéger un certificat.",
          },
          {
            id: "l33", title: "Authentification, mots de passe et MFA", minutes: 16, xp: 70, level: "Intermédiaire",
            requires: ["python3"], prereq: ["l30"],
            objectives: ["Distinguer les facteurs d'authentification (connaissance, possession, biométrie)", "Évaluer la solidité d'un mot de passe (entropie, longueur, gestionnaire)", "Comprendre le MFA/TOTP et ses limites (phishing)"],
            theory: `<p><strong>S'authentifier</strong>, c'est prouver son identité par un <strong>facteur</strong> : quelque chose que l'on <em>sait</em> (mot de passe), que l'on <em>possède</em> (téléphone, clé de sécurité), ou que l'on <em>est</em> (biométrie). Le <strong>MFA</strong> (authentification multifacteur) combine au moins deux catégories : un code TOTP reçu sur une application après le mot de passe rend le compte bien plus difficile à compromettre, même si le mot de passe fuit.</p>
            <h4>Ce que les attaques cherchent vraiment</h4>
            <p>La majorité des compromissions de comptes ne cassent <em>aucun</em> algorithme : elles exploitent des mots de passe réutilisés (fuites d'autres sites), le phishing (pages factices qui récoltent identifiants + code MFA en temps réel), ou l'absence de second facteur. Les défenses efficaces sont donc : <strong>gestionnaire de mots de passe</strong> (un mot de passe unique, long et aléatoire par service), MFA partout où c'est proposé, clés de sécurité FIDO2 anti-phishing pour les comptes critiques, et vigilance sur les demandes de code. La longueur prime sur la complexité farfelue : « château-bancaire-mer » vaut mieux que « P@ssw0rd! ».</p>`,
            steps: [
              term("Évalue l'entropie d'un mot de passe en Python",
                `<p>Écris un petit estimateur : l'entropie ≈ longueur × log2(taille de l'alphabet utilisé). Compare un mot faible et une phrase de passe.</p>`,
                "cat > ~/CyberLab/eval_mdp.py <<'PYEOF'\nimport math\ndef entropie(mdp):\n    alphabet = 0\n    if any(c.islower() for c in mdp): alphabet += 26\n    if any(c.isupper() for c in mdp): alphabet += 26\n    if any(c.isdigit() for c in mdp): alphabet += 10\n    if any(not c.isalnum() for c in mdp): alphabet += 33\n    return round(len(mdp) * math.log2(alphabet), 1) if alphabet else 0\nfor candidat in [\"123456\", \"P@ssw0rd!\", \"chateau-bancaire-mer\"]:\n    print(candidat, \"->\", entropie(candidat), \"bits\")\nPYEOF\npython3 ~/CyberLab/eval_mdp.py",
                { cmd: "python3 ~/CyberLab/eval_mdp.py", expectContains: "chateau" }),
              term("Vérifie la solidité de la politique locale",
                `<p>Contrôle qui peut lire /etc/shadow sur ta machine : seuls root (et le groupe shadow) le devraient. C'est un exemple d'audit d'authentification système.</p>`,
                "ls -l /etc/shadow; stat -c '%a %U:%G' /etc/shadow",
                { cmd: "stat -c %U /etc/shadow", expectContains: "root" }),
              quiz("Le MFA protège contre la fuite d'un mot de passe, mais reste vulnérable à…",
                ["Rien du tout", "Le phishing en temps réel (proxy qui relaie identifiant + code TOTP pendant la session)", "Les certificats expirés", "Les mises à jour"],
                1, "Un site piégé peut relayer en direct tes identifiants et ton code TOTP vers le vrai service. Les clés FIDO2 (authentification liée au domaine) neutralisent ce relais."),
              proj("Projet : ta politique personnelle d'authentification",
                `<p>Écris <code>~/CyberLab/crypto/ma_politique_mdp.md</code> : gestionnaire utilisé, règle « un mot de passe unique par service », phrase de passe type, MFA activé sur les comptes critiques, et 2 réflexes anti-phishing. Vérification : le mot « MFA » ou « gestionnaire » est présent.</p>`,
                "printf '# Ma politique d’authentification\\n\\n- Gestionnaire de mots de passe : un secret unique et long par service.\\n- Phrases de passe plutot que des motifs complexes reutilises.\\n- MFA active sur les comptes critiques (mail, banque, cloud).\\n- Anti-phishing : verifier le domaine avant de saisir un code.\\n' > ~/CyberLab/crypto/ma_politique_mdp.md && grep -qi MFA ~/CyberLab/crypto/ma_politique_mdp.md && echo POLITIQUE_OK",
                { cmd: "grep -i gestionnaire ~/CyberLab/crypto/ma_politique_mdp.md", expectContains: "Gestionnaire" }),
            ],
            recap: "Facteurs, entropie, gestionnaires et MFA : tu sais construire (et auditer) une authentification qui résiste au réel, pas seulement à la théorie.",
          },
        ],
      },
    ],
  },
];

if (typeof module !== "undefined" && module.exports) module.exports = PART_A;
if (typeof window !== "undefined") { window.__CL_A = PART_A; }
