/**
 * CyberLearn — Catalogue de logiciels requis/utilisés par le parcours.
 *
 * Chaque outil est décrit par :
 *  - id        : identifiant stable utilisé dans les leçons (requires)
 *  - name      : nom affiché
 *  - apt       : paquet(s) Debian/Ubuntu à installer (vide = installation manuelle)
 *  - binaries  : exécutables dont la présence signe une installation réussie
 *  - desc      : à quoi ça sert (affiché dans le gestionnaire de logiciels)
 *  - usage     : dans quelles leçons on l'utilise
 *  - caution   : avertissement légal/éthique éventuel (outils offensifs)
 *  - manualUrl : si apt ne suffit pas, page officielle
 *
 * La détection est multi-critères : dpkg (paquet installé) OU which (binaire
 * présent). Voir lib/services.js > detectTool().
 */
"use strict";

const SOFTWARE = [
  // ------------------------------------------------------------- Système / base
  { id: "curl", name: "curl", apt: ["curl"], binaries: ["curl"],
    desc: "Client HTTP en ligne de commande : requêtes HTTP(S), téléchargements, inspection des en-têtes et du TLS.",
    usage: "Réseaux, HTTP, sécurité web, API" },
  { id: "wget", name: "wget", apt: ["wget"], binaries: ["wget"],
    desc: "Téléchargement de fichiers et de ressources web en ligne de commande.",
    usage: "Réseaux, labs divers" },
  { id: "git", name: "git", apt: ["git"], binaries: ["git"],
    desc: "Gestion de versions : récupérer du code, suivre l'historique, travailler en équipe.",
    usage: "Programmation, DevSecOps, projets" },
  { id: "python3", name: "Python 3", apt: ["python3", "python3-pip", "python3-venv"], binaries: ["python3", "pip3"],
    desc: "Langage des scripts d'automatisation et de nombreux outils de sécurité.",
    usage: "Module Programmation, presque tous les labs" },
  { id: "build-tools", name: "Outils de compilation (gcc…)", apt: ["build-essential"], binaries: ["gcc", "make"],
    desc: "Compilateurs C/C++ : compiler du code, comprendre le bas niveau, certains outils natifs.",
    usage: "Fondamentaux, analyse de binaires" },
  { id: "openssl", name: "OpenSSL", apt: ["openssl"], binaries: ["openssl"],
    desc: "Cryptographie et TLS en ligne de commande : certificats, clés, signatures, chiffrement de fichiers.",
    usage: "Cryptographie, TLS, authentification" },
  { id: "gnupg", name: "GnuPG", apt: ["gnupg"], binaries: ["gpg"],
    desc: "Chiffrement et signatures OpenPGP : confidentialité des e-mails/fichiers, vérification d'intégrité.",
    usage: "Cryptographie, confidentialité" },
  { id: "jq", name: "jq", apt: ["jq"], binaries: ["jq"],
    desc: "Manipulation de JSON en ligne de commande : indispensable pour traiter les sorties d'API et d'outils.",
    usage: "Programmation, API, logs" },
  { id: "tree", name: "tree", apt: ["tree"], binaries: ["tree"],
    desc: "Affiche l'arborescence des fichiers de façon lisible.",
    usage: "Linux, fichiers, forensique" },
  { id: "coreutils-extra", name: "file + xxd", apt: ["file", "xxd"], binaries: ["file", "xxd"],
    desc: "file identifie le type réel d'un fichier (magic bytes) ; xxd affiche son contenu hexadécimal.",
    usage: "Forensique, analyse de fichiers" },
  { id: "unix-basics", name: "Utilitaires réseau de base", apt: ["iproute2", "net-tools", "iputils-ping", "dnsutils", "whois"],
    binaries: ["ip", "ifconfig", "ping", "dig", "whois"],
    desc: "ip/ifconfig (interfaces), ping (connectivité), dig (DNS), whois (propriétaires de domaines/IP).",
    usage: "Réseaux, diagnostic, OSINT" },
  { id: "htop", name: "htop", apt: ["htop"], binaries: ["htop"],
    desc: "Moniteur de processus interactif : CPU, mémoire, processus suspects.",
    usage: "Administration système, réponse à incident" },
  { id: "sqlite3", name: "SQLite 3", apt: ["sqlite3"], binaries: ["sqlite3"],
    desc: "Base de données SQL embarquée dans un fichier : parfaite pour apprendre SQL et tester les injections en local.",
    usage: "Bases de données, injection SQL (lab local)" },
  { id: "nodejs", name: "Node.js + npm", apt: ["nodejs", "npm"], binaries: ["node", "npm"],
    desc: "JavaScript côté serveur : développement web, scripts, outillage. Aperçu dans le module programmation.",
    usage: "Développement web, JavaScript/TypeScript" },

  // ------------------------------------------------------------- Réseau / analyse
  { id: "nmap", name: "Nmap", apt: ["nmap"], binaries: ["nmap"],
    desc: "Découverte d'hôtes, scan de ports, détection de services et de vulnérabilités connues.",
    usage: "Reconnaissance, pentest (lab local uniquement)",
    caution: "Nmap ne doit être utilisé que sur vos propres machines ou avec autorisation écrite explicite du propriétaire du système." },
  { id: "tcpdump", name: "tcpdump", apt: ["tcpdump"], binaries: ["tcpdump"],
    desc: "Capture et analyse de paquets (fichiers .pcap) en ligne de commande.",
    usage: "Analyse de trafic, détection" },
  { id: "tshark", name: "TShark (Wireshark CLI)", apt: ["tshark"], binaries: ["tshark"],
    desc: "Version ligne de commande de Wireshark : dissection fine des protocoles (TCP/IP, DNS, HTTP, TLS…).",
    usage: "Réseaux avancés, forensique réseau" },
  { id: "netcat", name: "Netcat", apt: ["netcat-openbsd"], binaries: ["nc"],
    desc: "Le « couteau suisse » TCP/UDP : sessions interactives, sondes de ports, transfert de fichiers, écoute.",
    usage: "Réseaux, labs, débogage",
    caution: "Peut être détourné (reverse shells). Réservez cet usage à votre lab local." },
  { id: "socat", name: "socat", apt: ["socat"], binaries: ["socat"],
    desc: "Proxy et ponts réseau universels entre sockets, fichiers, processus…",
    usage: "Réseaux avancés" },
  { id: "iperf3", name: "iperf3", apt: ["iperf3"], binaries: ["iperf3"],
    desc: "Mesure de débit réseau entre deux machines (bande passante réelle).",
    usage: "Performance réseau" },

  // ------------------------------------------------------------- Sécurité offensive (lab local)
  { id: "sqlmap", name: "sqlmap", apt: ["sqlmap"], binaries: ["sqlmap"],
    desc: "Automatise la détection et l'exploitation des injections SQL sur des applications web vulnérables.",
    usage: "Sécurité web (notre application de lab vulnérable)",
    caution: "Utiliser uniquement contre l'application de lab fournie dans ce parcours, jamais contre un site tiers sans autorisation écrite." },
  { id: "gobuster", name: "Gobuster", apt: ["gobuster"], binaries: ["gobuster"],
    desc: "Énumération rapide : répertoires/fichiers web, sous-domaines DNS, utilisateurs…",
    usage: "Sécurité web, reconnaissance (lab local)",
    caution: "Usage autorisé uniquement sur vos propres systèmes ou avec autorisation écrite." },
  { id: "ffuf", name: "ffuf", apt: ["ffuf"], binaries: ["ffuf"],
    desc: "Fuzzer web très rapide (découverte de contenu, paramètres, injection de valeurs).",
    usage: "Sécurité web (lab local)",
    caution: "Usage autorisé uniquement sur vos propres systèmes ou avec autorisation écrite." },
  { id: "nikto", name: "Nikto", apt: ["nikto"], binaries: ["nikto"],
    desc: "Scanner de serveurs web : configurations dangereuses, fichiers sensibles, vulnérabilités connues.",
    usage: "Sécurité web (lab local)",
    caution: "Usage autorisé uniquement sur vos propres systèmes ou avec autorisation écrite." },
  { id: "hydra", name: "Hydra", apt: ["hydra"], binaries: ["hydra"],
    desc: "Attaque par dictionnaire/brute-force sur les services d'authentification (SSH, HTTP…).",
    usage: "Authentification, politique de mots de passe (lab local)",
    caution: "Brute-forcer un service tiers est illégal sans autorisation. Dans ce parcours : uniquement notre VM/service de lab local." },
  { id: "john", name: "John the Ripper", apt: ["john"], binaries: ["john"],
    desc: "Cassage de mots de passe par dictionnaires et attaques ciblées.",
    usage: "Cryptographie appliquée, mots de passe (lab local)",
    caution: "Uniquement sur des empreintes (hashes) que vous avez légitimement obtenues dans le lab." },
  { id: "hashcat", name: "hashcat", apt: ["hashcat"], binaries: ["hashcat"],
    desc: "Cassage de mots de passe accéléré par GPU. Illustre la différence entre algorithmes rapides et lents.",
    usage: "Cryptographie appliquée (lab local)",
    caution: "Uniquement sur des empreintes que vous avez légitimement obtenues dans le lab." },
  { id: "enum4linux", name: "enum4linux", apt: [], binaries: ["enum4linux"],
    desc: "Énumération des services Windows/Samba (utilisateurs, partages) depuis Linux. Absent des dépôts Debian : installation manuelle depuis le projet officiel.",
    usage: "Reconnaissance (lab local)",
    caution: "Usage autorisé uniquement sur vos propres systèmes ou avec autorisation écrite.",
    manualUrl: "https://github.com/CiscoCXSecurity/enum4linux" },

  // ------------------------------------------------------------- Forensique / analyse
  { id: "exiftool", name: "ExifTool", apt: ["libimage-exiftool-perl"], binaries: ["exiftool"],
    desc: "Lit/écrit les métadonnées (EXIF…) des images et fichiers : géolocalisation, modèle d'appareil, dates.",
    usage: "Forensique, OSINT, stéganographie" },
  { id: "steghide", name: "Steghide", apt: ["steghide"], binaries: ["steghide"],
    desc: "Cache/extrait des données dans des images JPEG/audio (stéganographie).",
    usage: "Stéganographie (lab)" },
  { id: "binwalk", name: "Binwalk", apt: ["binwalk"], binaries: ["binwalk"],
    desc: "Analyse la structure interne des fichiers/firmwares et détecte les données embarquées.",
    usage: "Forensique, malware, firmware (lab)" },
  { id: "strings-extra", name: "strings (binutils)", apt: ["binutils"], binaries: ["strings", "objdump", "readelf"],
    desc: "strings extrait les chaînes de caractères d'un binaire ; objdump/readelf analysent les exécutables ELF.",
    usage: "Analyse de binaires, forensique" },
  { id: "smbclient", name: "smbclient", apt: ["smbclient"], binaries: ["smbclient"],
    desc: "Client Samba : explorer des partages SMB, comprendre les risques d'exposition de fichiers.",
    usage: "Réseaux, énumération (lab)" },
  { id: "sslscan", name: "SSLScan", apt: ["sslscan"], binaries: ["sslscan"],
    desc: "Teste la configuration TLS d'un serveur (protocoles, certificats, faiblesses).",
    usage: "TLS, sécurité des serveurs",
    caution: "Tester uniquement vos propres serveurs ou avec autorisation." },

  // ------------------------------------------------------------- Outils manuels (hors apt)
  { id: "metasploit", name: "Metasploit Framework", apt: [], binaries: ["msfconsole"],
    desc: "Framework d'exploitation le plus connu. Trop lourd pour apt : installation officielle recommandée une fois les bases acquises.",
    usage: "Pentest avancé (après validation des modules précédents)",
    caution: "Outil d'exploitation : cadre légal strict — uniquement sur des systèmes que vous possédez ou avec autorisation écrite.",
    manualUrl: "https://www.metasploit.com/download" },
  { id: "burp", name: "Burp Suite Community", apt: [], binaries: ["burpsuite"],
    desc: "Proxy d'interception HTTP pour tester les applications web (requêtes/responses modifiables). Édition Community gratuite.",
    usage: "Sécurité web avancée",
    manualUrl: "https://portswigger.net/burp/releases" },
  { id: "docker", name: "Docker", apt: ["docker.io"], binaries: ["docker"],
    desc: "Conteneurs : environnements de lab reproductibles et isolés, DevSecOps.",
    usage: "DevSecOps, labs isolés",
    caution: "Docker donne un accès root effectif via le socket : à réserver aux utilisateurs de confiance." },
];

function byId(id) {
  return SOFTWARE.find((s) => s.id === id) || null;
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { SOFTWARE, byId };
}
if (typeof window !== "undefined") {
  window.SOFTWARE_CATALOGUE = SOFTWARE;
}
