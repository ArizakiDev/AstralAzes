'use strict';

// Menu pour lancer et configurer le selfbot (aucune dépendance externe).

const fs = require('fs');
const path = require('path');
const readline = require('readline');
const { spawn, spawnSync } = require('child_process');
const updater = require('./utils/updater');

const ROOT = __dirname;
const ENV_PATH = path.join(ROOT, '.env');
const ENV_EXAMPLE = path.join(ROOT, '.env.example');
const CONFIG_PATH = path.join(ROOT, 'config.json');
const COMMANDS_DIR = path.join(ROOT, 'commands');
const DATA_DIR = path.join(ROOT, 'data');
const ACCOUNTS_PATH = path.join(DATA_DIR, 'accounts.json');
const HISTORY_PATH = path.join(DATA_DIR, 'score-history.json');
const BACKUP_DIR = path.join(ROOT, 'backups');
const LOGS_DIR = path.join(ROOT, 'logs');

// Affichage

const c = (code) => (t) => `\x1b[${code}m${t}\x1b[0m`;
const cyan = c(36);
const green = c(32);
const red = c(31);
const yellow = c(33);
const gray = c(90);
const bold = c(1);
const magenta = c(35);

const clear = () => process.stdout.write('\x1Bc');

function banner() {
  clear();
  console.log(magenta(bold('  ╔══════════════════════════════════════╗')));
  console.log(magenta(bold('  ║       ASTRALAZES  -  LAUNCHER        ║')));
  console.log(magenta(bold('  ╚══════════════════════════════════════╝')));
  console.log();
}

// Entrées utilisateur

let rl = null;
const openRl = () => {
  if (!rl) rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return rl;
};
const closeRl = () => {
  if (rl) rl.close();
  rl = null;
};
const ask = (q) => new Promise((resolve) => openRl().question(q, (a) => resolve(a.trim())));
const pause = () => ask(gray('\n  Entrée pour continuer...'));

// Fichiers .env / config.json

function readEnv() {
  if (!fs.existsSync(ENV_PATH)) {
    if (fs.existsSync(ENV_EXAMPLE)) fs.copyFileSync(ENV_EXAMPLE, ENV_PATH);
    else fs.writeFileSync(ENV_PATH, '');
  }
  const values = {};
  for (const line of fs.readFileSync(ENV_PATH, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=(.*)$/);
    if (m) values[m[1]] = m[2].trim();
  }
  return values;
}

// Met à jour (ou ajoute) une clé du .env en conservant le reste du fichier.
function writeEnv(key, value) {
  readEnv();
  const lines = fs.readFileSync(ENV_PATH, 'utf8').split(/\r?\n/);
  const re = new RegExp(`^\\s*${key}\\s*=`);
  const i = lines.findIndex((l) => re.test(l));
  const entry = `${key}=${value}`;
  if (i >= 0) lines[i] = entry;
  else lines.push(entry);
  fs.writeFileSync(ENV_PATH, lines.join('\n'));
}

// config.json n'est pas versionné : copie de l'exemple au premier lancement
if (!fs.existsSync(CONFIG_PATH)) fs.copyFileSync(path.join(ROOT, 'config.example.json'), CONFIG_PATH);

const readConfig = () => JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
const writeConfig = (cfg) => fs.writeFileSync(CONFIG_PATH, JSON.stringify(cfg, null, 2) + '\n');

// Masque une valeur sensible : ne montre que les 4 premiers caractères.
const mask = (v) => (!v ? red('non défini') : green(v.slice(0, 4) + '•'.repeat(Math.min(20, Math.max(0, v.length - 4)))));

// Découverte des commandes

// Liste { name, category } en lisant commands/<catégorie>/*.js (sans exécuter le bot).
function listCommands() {
  const out = [];
  const walk = (dir) => {
    if (!fs.existsSync(dir)) return;
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) walk(full);
      else if (e.name.endsWith('.js')) {
        try {
          const cmd = require(full);
          if (cmd && cmd.name) out.push({ name: cmd.name, category: cmd.category || path.basename(path.dirname(full)) });
        } catch {
          /* dépendances manquantes : commande ignorée dans la liste */
        }
      }
    }
  };
  walk(COMMANDS_DIR);
  return out.sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
}

// Actions

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';

function depsInstalled() {
  return fs.existsSync(path.join(ROOT, 'node_modules', 'discord.js-selfbot-v13'));
}

function installDeps() {
  banner();
  console.log(cyan('  Installation des dépendances (npm install)...\n'));
  const r = spawnSync(npm, ['install'], { cwd: ROOT, stdio: 'inherit', shell: process.platform === 'win32' });
  console.log(r.status === 0 ? green('\n  ✔ Dépendances installées.') : red('\n  ✖ Échec de npm install.'));
  return pause();
}

// Lance index.js et le relance selon son code de sortie :
// 0 = arrêt volontaire | 2 = erreur fatale | 3 = restart demandé | 4 = crash après exécution stable | autre = crash.
async function startBot() {
  const env = readEnv();
  if (!env.TOKEN) {
    console.log(red('\n  ✖ Aucun token défini. Utilise « Configurer le token » d\'abord.'));
    return pause();
  }
  if (!depsInstalled()) {
    console.log(yellow('\n  Dépendances absentes : installation...'));
    installDeps();
    if (!depsInstalled()) return;
  }

  closeRl();
  // Pendant l'exécution, Ctrl+C est géré par le bot (arrêt propre) : le launcher l'ignore.
  const ignoreSigint = () => {};
  process.on('SIGINT', ignoreSigint);

  let tentatives = 0;
  for (;;) {
    banner();
    console.log(gray(`  [${new Date().toLocaleString('fr-FR')}] Démarrage du processus... (Ctrl+C pour arrêter)\n`));
    const code = await new Promise((resolve) => {
      const child = spawn(process.execPath, ['index.js'], { cwd: ROOT, stdio: 'inherit' });
      child.on('close', (c2) => resolve(c2 === null ? 1 : c2));
    });

    if (code === 0) {
      console.log(green('\n  Arrêt normal.'));
      break;
    }
    if (code === 2) {
      console.log(red('\n  Erreur fatale de configuration (token invalide ?). Corrige puis relance.'));
      break;
    }
    if (code === 3) {
      tentatives = 0;
      console.log(cyan('\n  Redémarrage demandé...'));
      await wait(5000);
      continue;
    }
    if (code === 4) tentatives = 0;
    tentatives++;
    if (tentatives > 6) {
      console.log(red('\n  Trop de crashs consécutifs : arrêt pour éviter des reconnexions en boucle.'));
      break;
    }
    const delay = Math.min(300, 5 * tentatives * tentatives);
    console.log(yellow(`\n  Crash détecté (code ${code}, tentative ${tentatives}/6). Nouvelle connexion dans ${delay}s...`));
    await wait(delay * 1000);
  }

  process.removeListener('SIGINT', ignoreSigint);
  await pause();
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function configToken() {
  banner();
  const env = readEnv();
  console.log(`  Token actuel : ${mask(env.TOKEN)}\n`);
  console.log(gray('  Ne partage jamais ton token. Laisse vide pour annuler, tape "clear" pour l\'effacer.\n'));
  const v = await ask('  Nouveau token : ');
  if (!v) return;
  if (v.toLowerCase() === 'clear') {
    writeEnv('TOKEN', '');
    console.log(green('\n  ✔ Token effacé.'));
  } else if (/\s/.test(v) || v.length < 20) {
    console.log(red('\n  ✖ Ce token semble invalide (trop court ou contient des espaces).'));
  } else {
    writeEnv('TOKEN', v);
    accountInfo = null;
    fetchAccount().then((r) => { accountInfo = r; });
    console.log(green('\n  ✔ Token enregistré dans .env'));
  }
  return pause();
}

async function configPrefix() {
  banner();
  const env = readEnv();
  console.log(`  Préfixe actuel : ${cyan(env.PREFIX || '+')}\n`);
  const v = await ask('  Nouveau préfixe (1 à 3 caractères) : ');
  if (!v) return;
  if (v.length > 3 || /\s/.test(v)) console.log(red('\n  ✖ Préfixe invalide.'));
  else {
    writeEnv('PREFIX', v);
    const cfg = readConfig();
    if (cfg.prefix) { cfg.prefix = v; writeConfig(cfg); } // garde config.json aligné s'il surcharge le .env
    console.log(green(`\n  ✔ Préfixe défini sur "${v}"`));
  }
  return pause();
}

async function configWebhook() {
  banner();
  const env = readEnv();
  console.log(`  Webhook de logs : ${mask(env.LOG_WEBHOOK_URL)}\n`);
  const v = await ask('  Nouvelle URL (vide = annuler, "clear" = désactiver) : ');
  if (!v) return;
  if (v.toLowerCase() === 'clear') {
    writeEnv('LOG_WEBHOOK_URL', '');
    console.log(green('\n  ✔ Webhook désactivé.'));
  } else if (!/^https:\/\/(?:[\w-]+\.)?discord(?:app)?\.com\/api\/webhooks\//.test(v)) {
    console.log(red('\n  ✖ URL de webhook Discord invalide.'));
  } else {
    writeEnv('LOG_WEBHOOK_URL', v);
    console.log(green('\n  ✔ Webhook enregistré.'));
  }
  return pause();
}

async function toggleRpc() {
  const cfg = readConfig();
  cfg.rpc = cfg.rpc || {};
  cfg.rpc.enabled = !cfg.rpc.enabled;
  writeConfig(cfg);
  console.log(`\n  Rich Presence : ${cfg.rpc.enabled ? green('activée') : yellow('désactivée')}`);
  return pause();
}

async function manageCommands() {
  const all = listCommands();
  for (;;) {
    banner();
    const cfg = readConfig();
    cfg.traffic = cfg.traffic || {};
    const disabled = new Set(cfg.traffic.disabledCommands || []);

    console.log(`  ${all.length} commandes — ${red(disabled.size + ' désactivée(s)')}\n`);
    let lastCat = null;
    all.forEach((cmd, i) => {
      if (cmd.category !== lastCat) {
        lastCat = cmd.category;
        console.log(`\n  ${bold(cyan(cmd.category))}`);
      }
      const mark = disabled.has(cmd.name) ? red('✖') : green('✔');
      console.log(`   ${mark} ${String(i + 1).padStart(3)}. ${cmd.name}`);
    });

    console.log(gray('\n  Numéros séparés par des espaces pour basculer (ex: 3 12 40) | "r" = tout réactiver | vide = retour'));
    const v = await ask('\n  > ');
    if (!v) return;
    if (v.toLowerCase() === 'r') disabled.clear();
    else {
      for (const tok of v.split(/\s+/)) {
        const cmd = all[parseInt(tok, 10) - 1];
        if (!cmd) continue;
        if (disabled.has(cmd.name)) disabled.delete(cmd.name);
        else disabled.add(cmd.name);
      }
    }
    cfg.traffic.disabledCommands = [...disabled];
    writeConfig(cfg);
  }
}

const LOG_CATEGORIES = ['messages', 'edits', 'deletes', 'guilds', 'members', 'channels', 'roles', 'bans', 'friends', 'profiles', 'voice', 'presence', 'mentions', 'commands', 'system'];
const LOG_DEFAULT_OFF = ['presence'];

async function configLogs() {
  for (;;) {
    banner();
    const cfg = readConfig();
    const l = (cfg.logging = cfg.logging || {});
    l.categories = l.categories || {};
    const on = (c) => (c in l.categories ? l.categories[c] : !LOG_DEFAULT_OFF.includes(c));

    console.log(`  Logs : ${l.enabled !== false ? green('activés') : red('désactivés')}   Portée messages : ${cyan(l.messageScope || 'dm')}   Rétention : ${cyan((l.retentionDays ?? 30) + ' j')}\n`);
    LOG_CATEGORIES.forEach((c, i) => console.log(`   ${on(c) ? green('✔') : red('✖')} ${String(i + 1).padStart(2)}. ${c}`));
    console.log(gray('\n  Numéros = basculer une catégorie | e = activer/désactiver tout | s = portée messages (dm/mentions/all) | r = rétention | vide = retour'));
    console.log(gray('  Portée "all" journalise TOUS les messages des serveurs : volumineux, à réserver aux besoins précis.'));
    const v = (await ask('\n  > ')).toLowerCase();
    if (!v) return;

    if (v === 'e') l.enabled = l.enabled === false;
    else if (v === 's') {
      const order = ['dm', 'mentions', 'all'];
      l.messageScope = order[(order.indexOf(l.messageScope || 'dm') + 1) % order.length];
    } else if (v === 'r') {
      const d = parseInt(await ask('  Jours de rétention (0 = illimitée) : '), 10);
      if (d >= 0) l.retentionDays = d;
    } else {
      for (const tok of v.split(/s+/)) {
        const c = LOG_CATEGORIES[parseInt(tok, 10) - 1];
        if (c) l.categories[c] = !on(c);
      }
    }
    writeConfig(cfg);
  }
}

function openStudio() {
  banner();
  const studioDir = path.join(ROOT, 'rpc-studio');
  const exe = path.join(studioDir, 'dist', 'RpcStudio.exe');
  if (process.platform !== 'win32') {
    console.log(red('  RPC Studio est une application Windows.'));
    return pause();
  }
  if (fs.existsSync(exe)) {
    spawn(exe, [], { detached: true, stdio: 'ignore' }).unref();
    console.log(green('  ✔ RPC Studio lancé.'));
    return pause();
  }
  console.log(yellow('  RPC Studio n\'est pas encore compilé.'));
  const dotnet = spawnSync('dotnet', ['--version'], { shell: true });
  if (dotnet.status !== 0) {
    console.log(red('  SDK .NET introuvable : installe-le depuis https://dotnet.microsoft.com/download puis relance.'));
    return pause();
  }
  console.log(cyan('  Compilation (dotnet publish)...\n'));
  const r = spawnSync('dotnet', ['publish', 'rpc-studio/RpcStudio.csproj', '-c', 'Release', '-o', 'rpc-studio/dist'], { cwd: ROOT, stdio: 'inherit', shell: true });
  if (r.status === 0 && fs.existsSync(exe)) {
    spawn(exe, [], { detached: true, stdio: 'ignore' }).unref();
    console.log(green('\n  ✔ RPC Studio compilé et lancé.'));
  } else console.log(red('\n  ✖ Échec de la compilation.'));
  return pause();
}

function diagnostic() {
  banner();
  const env = readEnv();
  const cfg = readConfig();
  const ok = (b) => (b ? green('OK') : red('KO'));
  const major = parseInt(process.versions.node.split('.')[0], 10);
  const cmds = listCommands();
  const disabled = (cfg.traffic && cfg.traffic.disabledCommands) || [];

  console.log(`  Node.js          : ${process.version} ${ok(major >= 18)} ${gray('(>= 18 requis)')}`);
  console.log(`  Dépendances      : ${ok(depsInstalled())}`);
  console.log(`  Token            : ${ok(!!env.TOKEN)}`);
  console.log(`  Préfixe          : ${cyan(env.PREFIX || '+')}`);
  console.log(`  Webhook de logs  : ${env.LOG_WEBHOOK_URL ? green('actif') : gray('désactivé')}`);
  console.log(`  Rich Presence    : ${cfg.rpc && cfg.rpc.enabled ? green('activée') : gray('désactivée')}`);
  const lg = cfg.logging || {};
  console.log(`  Logs             : ${lg.enabled === false ? gray('désactivés') : green('activés')} ${gray('(portée messages : ' + (lg.messageScope || 'dm') + ')')}`);
  console.log(`  Commandes        : ${cmds.length} (${disabled.length} désactivée(s))`);
  console.log(`  Mode prudent     : ${cfg.safeMode ? yellow('activé') : gray('désactivé')}`);
  console.log(`  Comptes          : ${Object.keys(lireComptes()).length} enregistré(s)`);
  const cats = {};
  for (const x of cmds) cats[x.category] = (cats[x.category] || 0) + 1;
  console.log(gray('  ' + Object.entries(cats).map(([k, v]) => `${k}: ${v}`).join(' | ')));
  return pause();
}

// Profil du compte (REST uniquement : le selfbot n'est PAS lancé)

const API = 'https://discord.com/api/v9';
const FLAG_SPAMMER = 1n << 20n;
const FLAG_QUARANTINED = 1n << 44n;
const FLAG_SUSPICIOUS = 1n << 34n;

// Cache mémoire du dernier relevé (jamais écrit sur le disque).
let accountInfo = null;
// Alertes de changement détectées pendant cette session (ex. chute du nombre d'amis).
const changeAlerts = [];

// Résultat de la recherche de mise à jour (rempli en arrière-plan) : { current, latest, newer } ou { erreur }
let versionInfo = null;

function versionLine() {
  const cur = updater.currentVersion();
  if (versionInfo && versionInfo.newer) return `  Version ${cur} ${yellow('· ' + versionInfo.latest + ' disponible (option 14)')}`;
  return gray(`  Version ${cur}${versionInfo && !versionInfo.erreur ? ' (à jour)' : ''}`);
}

const readJson = (p, def) => {
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch {
    return def;
  }
};
const writeJson = (p, v) => {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, JSON.stringify(v, null, 2));
};

// Historique du compte (data/score-history.json) : un relevé par heure au plus (ou dès que les chiffres changent).
// Compare au relevé précédent et signale les baisses brutales (amis, serveurs, score).
function recordHistory(info) {
  const h = readJson(HISTORY_PATH, {});
  const arr = (h[info.id] = h[info.id] || []);
  const last = arr[arr.length - 1];
  const snap = { t: Date.now(), serveurs: info.serveurs, amis: info.amis, score: info.trust.score };

  if (last && Date.now() - last.t < 90 * 86400000) {
    const depuis = new Date(last.t).toLocaleDateString('fr-FR');
    const chute = (avant, apres, seuilMin) => avant - apres >= Math.max(seuilMin, Math.ceil(avant * 0.2));
    const ajouter = (txt) => { if (!changeAlerts.includes(txt)) changeAlerts.push(txt); };
    if (chute(last.amis, snap.amis, 3)) ajouter(`Amis : ${last.amis} → ${snap.amis} (depuis le ${depuis})`);
    if (chute(last.serveurs, snap.serveurs, 3)) ajouter(`Serveurs : ${last.serveurs} → ${snap.serveurs} (depuis le ${depuis})`);
    if (last.score - snap.score >= 15) ajouter(`Score de confiance : ${last.score} → ${snap.score} (depuis le ${depuis})`);
  }

  const change = !last || last.serveurs !== snap.serveurs || last.amis !== snap.amis || last.score !== snap.score;
  if (change || Date.now() - last.t > 3600000) {
    arr.push(snap);
    if (arr.length > 200) arr.splice(0, arr.length - 200);
    writeJson(HISTORY_PATH, h);
  }
}

// Mini-graphique : ▁▂▃▄▅▆▇█
function sparkline(valeurs) {
  const barres = '▁▂▃▄▅▆▇█';
  if (!valeurs.length) return '';
  const min = Math.min(...valeurs);
  const max = Math.max(...valeurs);
  return valeurs.map((v) => barres[max === min ? 3 : Math.round(((v - min) / (max - min)) * 7)]).join('');
}

const snowflakeDate = (id) => new Date(Number((BigInt(id) >> 22n) + 1420070400000n));

// "2 ans 3 mois" / "5 mois" / "12 jours"
function formatAge(date) {
  const jours = Math.floor((Date.now() - date.getTime()) / 86400000);
  const ans = Math.floor(jours / 365);
  const mois = Math.floor((jours % 365) / 30);
  if (ans) return `${ans} an${ans > 1 ? 's' : ''}${mois ? ` ${mois} mois` : ''}`;
  if (mois) return `${mois} mois`;
  return `${jours} jour${jours > 1 ? 's' : ''}`;
}

// Estimation LOCALE d'un « score de confiance » : Discord n'en expose aucun.
// Elle repose sur des signaux réels du compte et sert d'indicateur, pas de vérité.
function trustScore({ ageJours, emailVerifie, telephone, mfa, nitro, amis, serveurs, avatar, flags }) {
  const alertes = [];
  if (flags & FLAG_SPAMMER) alertes.push('Marqué comme spammeur par Discord');
  if (flags & FLAG_QUARANTINED) alertes.push('Compte en quarantaine');
  if (flags & FLAG_SUSPICIOUS) alertes.push('Activité suspecte signalée');

  const detail = [
    { label: 'Ancienneté (2 ans = max)', max: 30, pts: Math.min(ageJours / 730, 1) * 30 },
    { label: 'E-mail vérifié', max: 10, pts: emailVerifie ? 10 : 0 },
    { label: 'Téléphone vérifié', max: 15, pts: telephone ? 15 : 0 },
    { label: 'Double authentification', max: 10, pts: mfa ? 10 : 0 },
    { label: 'Nitro', max: 10, pts: nitro ? 10 : 0 },
    { label: 'Amis (20 = max)', max: 10, pts: Math.min(amis / 20, 1) * 10 },
    { label: 'Serveurs (10 = max)', max: 5, pts: Math.min(serveurs / 10, 1) * 5 },
    { label: 'Avatar personnalisé', max: 5, pts: avatar ? 5 : 0 },
    { label: 'Aucun drapeau négatif', max: 5, pts: alertes.length ? 0 : 5 }
  ].map((d) => ({ ...d, pts: Math.round(d.pts) }));

  let score = Math.min(detail.reduce((t, d) => t + d.pts, 0), 100);
  if (alertes.length) score = Math.min(score, 25); // un drapeau négatif plafonne le score
  return { score, detail, alertes };
}

async function apiGet(chemin, token) {
  const res = await fetch(API + chemin, { headers: { Authorization: token }, signal: AbortSignal.timeout(8000) });
  if (res.status === 401) throw new Error('token invalide ou expiré');
  if (res.status === 429) throw new Error('trop de requêtes, réessaie dans un instant');
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

// Relève les infos du compte (3 requêtes GET) ; ne lève jamais : renvoie { erreur } en cas d'échec.
async function fetchAccount() {
  const token = readEnv().TOKEN;
  if (!token) return { erreur: 'aucun token défini (option 2)' };
  try {
    const moi = await apiGet('/users/@me', token);
    const [guildes, relations] = await Promise.all([apiGet('/users/@me/guilds', token), apiGet('/users/@me/relationships', token)]);
    const cree = snowflakeDate(moi.id);
    const flags = BigInt(moi.flags || 0) | BigInt(moi.public_flags || 0);
    const amis = relations.filter((r) => r.type === 1).length;
    const info = {
      pseudo: moi.global_name ? `${moi.global_name} (@${moi.username})` : moi.username,
      id: moi.id,
      cree,
      age: formatAge(cree),
      serveurs: guildes.length,
      amis,
      nitro: (moi.premium_type || 0) > 0,
      mfa: !!moi.mfa_enabled,
      emailVerifie: !!moi.verified,
      telephone: !!moi.phone
    };
    info.trust = trustScore({ ageJours: (Date.now() - cree.getTime()) / 86400000, emailVerifie: info.emailVerifie, telephone: info.telephone, mfa: info.mfa, nitro: info.nitro, amis, serveurs: guildes.length, avatar: !!moi.avatar, flags });
    try { recordHistory(info); } catch { /* l'historique est optionnel */ }
    return info;
  } catch (err) {
    return { erreur: err.name === 'TimeoutError' ? 'délai dépassé (réseau ?)' : err.message };
  }
}

// Barre de score colorée : rouge < 40, jaune < 70, vert sinon.
function scoreBar(score) {
  const col = score < 40 ? red : score < 70 ? yellow : green;
  const n = Math.round(score / 5);
  return `${col('█'.repeat(n) + '░'.repeat(20 - n))} ${col(bold(score + '/100'))}`;
}

// Panneau compact affiché en haut du menu.
function accountPanel() {
  if (!accountInfo) return gray('  Compte : relevé en cours...\n');
  if (accountInfo.erreur) return `  ${red('✖ Compte')} ${gray(': ' + accountInfo.erreur)}\n`;
  const a = accountInfo;
  const lignes = [
    `  ${bold(cyan(a.pseudo))} ${gray('· ID ' + a.id)}`,
    `  Âge du compte : ${green(a.age)} ${gray('(créé le ' + a.cree.toLocaleDateString('fr-FR') + ')')}`,
    `  Serveurs : ${green(a.serveurs)}   Amis : ${green(a.amis)}   Nitro : ${a.nitro ? green('oui') : gray('non')}   2FA : ${a.mfa ? green('oui') : red('non')}`,
    `  Confiance (estimation) : ${scoreBar(a.trust.score)}`
  ];
  for (const al of a.trust.alertes) lignes.push(`  ${red('⚠ ' + al)}`);
  for (const al of changeAlerts) lignes.push(`  ${yellow('↘ ' + al)}`);
  return lignes.join('\n') + '\n';
}

// Détail complet du score + rafraîchissement manuel.
async function showAccount() {
  banner();
  console.log(gray('  Relevé en cours...'));
  accountInfo = await fetchAccount();
  banner();
  console.log(accountPanel());
  if (accountInfo && !accountInfo.erreur) {
    const a = accountInfo;
    console.log(bold('  Détail du score de confiance (estimation locale)\n'));
    for (const d of a.trust.detail) console.log(`  ${d.pts >= d.max ? green('●') : d.pts > 0 ? yellow('◐') : red('○')} ${d.label.padEnd(30)} ${gray(`${d.pts}/${d.max}`)}`);
    console.log(gray('\n  Discord ne publie aucun score officiel : ceci est un indicateur calculé ici,'));
    console.log(gray('  à partir de signaux réels du compte. Seules 3 requêtes de lecture sont envoyées.'));
    console.log(`\n  E-mail vérifié : ${a.emailVerifie ? green('oui') : red('non')}   Téléphone : ${a.telephone ? green('oui') : red('non')}`);

    const hist = (readJson(HISTORY_PATH, {})[a.id] || []).slice(-10);
    if (hist.length > 1) {
      console.log(bold('\n  Historique (10 derniers relevés)\n'));
      console.log(`  Score    ${cyan(sparkline(hist.map((x) => x.score)))}  ${gray(hist[0].score + ' → ' + hist[hist.length - 1].score)}`);
      console.log(`  Amis     ${cyan(sparkline(hist.map((x) => x.amis)))}  ${gray(hist[0].amis + ' → ' + hist[hist.length - 1].amis)}`);
      console.log(`  Serveurs ${cyan(sparkline(hist.map((x) => x.serveurs)))}  ${gray(hist[0].serveurs + ' → ' + hist[hist.length - 1].serveurs)}`);
      console.log(gray(`  Depuis le ${new Date(hist[0].t).toLocaleDateString('fr-FR')} (data/score-history.json)`));
    } else {
      console.log(gray('\n  Historique : premier relevé enregistré, la courbe apparaîtra aux prochains lancements.'));
    }
  }
  return pause();
}

// Multi-comptes (data/accounts.json : tokens en clair, comme le .env)

const lireComptes = () => readJson(ACCOUNTS_PATH, {});

// Vérifie un token auprès de Discord et renvoie { id, pseudo } (lève si invalide).
async function validerToken(token) {
  const moi = await apiGet('/users/@me', token);
  return { id: moi.id, pseudo: moi.global_name ? `${moi.global_name} (@${moi.username})` : moi.username };
}

function activerCompte(token) {
  writeEnv('TOKEN', token);
  accountInfo = null;
  changeAlerts.length = 0;
  fetchAccount().then((r) => { accountInfo = r; });
}

async function manageAccounts() {
  for (;;) {
    banner();
    const comptes = lireComptes();
    const noms = Object.keys(comptes);
    const actif = readEnv().TOKEN;
    console.log(bold('  Comptes enregistrés\n'));
    if (!noms.length) console.log(gray('  Aucun compte enregistré. Utilise « s » pour enregistrer le token actuel.\n'));
    noms.forEach((n, i) => {
      const cpt = comptes[n];
      const enCours = cpt.token === actif;
      console.log(`  ${cyan(String(i + 1))}. ${enCours ? green('● ') : '  '}${bold(n)} ${gray('· ' + (cpt.pseudo || '?') + ' · ' + cpt.token.slice(0, 4) + '•••')}${enCours ? green('  (actif)') : ''}`);
    });
    console.log(`\n  ${cyan('a')}. Ajouter un compte   ${cyan('s')}. Enregistrer le token actuel   ${cyan('u <n>')}. Utiliser   ${cyan('d <n>')}. Supprimer   ${red('0')}. Retour\n`);
    console.log(gray('  Les tokens sont stockés en clair dans data/accounts.json (dossier ignoré par git). Ne le partage jamais.\n'));

    const [cmd, num] = (await ask('  Choix : ')).split(/\s+/);
    if (!cmd || cmd === '0') return;
    const nom = noms[parseInt(num, 10) - 1];

    if (cmd === 'a' || cmd === 's') {
      const token = cmd === 's' ? actif : await ask('  Token du compte : ');
      if (!token) { console.log(red('\n  ✖ Aucun token.')); await pause(); continue; }
      const label = await ask('  Nom du compte (ex. principal, alt) : ');
      if (!label) continue;
      process.stdout.write(gray('\n  Vérification du token...'));
      try {
        const v = await validerToken(token);
        comptes[label] = { token, id: v.id, pseudo: v.pseudo, addedAt: Date.now() };
        writeJson(ACCOUNTS_PATH, comptes);
        console.log(green(`\r  ✔ « ${label} » enregistré : ${v.pseudo}        `));
      } catch (err) {
        console.log(red(`\r  ✖ Token refusé : ${err.message}        `));
      }
      await pause();
    } else if (cmd === 'u' && nom) {
      activerCompte(comptes[nom].token);
      console.log(green(`\n  ✔ Compte « ${nom} » activé (le selfbot utilisera ce token au prochain démarrage).`));
      await pause();
    } else if (cmd === 'd' && nom) {
      if ((await ask(`  Supprimer « ${nom} » de la liste ? (o/N) `)).toLowerCase() === 'o') {
        delete comptes[nom];
        writeJson(ACCOUNTS_PATH, comptes);
      }
    }
  }
}

// Mode prudent, mise à jour, sauvegarde de la config, logs

async function toggleSafeMode() {
  banner();
  const cfg = readConfig();
  cfg.safeMode = !cfg.safeMode;
  writeConfig(cfg);
  console.log(`  Mode prudent : ${cfg.safeMode ? green('ACTIVÉ') : gray('désactivé')}\n`);
  console.log(gray('  Activé : intervalles entre actions x2, plafonds d\'écritures / lectures divisés par 2.'));
  console.log(gray('  Pris en compte au prochain démarrage (ou tout de suite avec la commande safemode sur un bot lancé).'));
  return pause();
}

const git = (...args) => spawnSync('git', args, { cwd: ROOT, encoding: 'utf8' });

// Mise à jour par les releases GitHub (installation sans git, par exemple depuis un zip)
async function updateFromRelease() {
  console.log(gray('  Dossier sans git : mise à jour par les releases GitHub.\n'));
  let info;
  try {
    info = await updater.checkLatest(readConfig().update && readConfig().update.repo);
  } catch (err) {
    console.log(red('  ✖ ' + err.message));
    return pause();
  }
  console.log(`  Installée : ${cyan(info.current)}   Dernière : ${cyan(info.latest)}\n`);
  if (!info.newer) {
    console.log(green('  ✔ Déjà à jour.'));
    return pause();
  }
  if (info.notes.trim()) console.log(gray(info.notes.trim().slice(0, 600).replace(/^/gm, '    ')) + '\n');
  if ((await ask('  Installer la version ' + info.latest + ' ? Tes fichiers .env, config.json et data/ ne sont pas touchés. (o/N) ')).toLowerCase() !== 'o') return;
  try {
    const bilan = await updater.install(info, (e) => console.log(gray('  • ' + e)));
    versionInfo = null;
    console.log(green(`\n  ✔ Version ${bilan.version} installée`) + gray(` (${bilan.remplaces} fichier(s) remplacé(s), ${bilan.nouveaux} nouveau(x), ${bilan.clesDeConfigAjoutees} clé(s) de config ajoutée(s), dépendances : ${bilan.npm})`));
    console.log(gray('  Anciens fichiers : ' + path.relative(ROOT, bilan.sauvegarde)));
    console.log(gray('  Relance le launcher pour utiliser la nouvelle version.'));
  } catch (err) {
    console.log(red('\n  ✖ Mise à jour impossible, rien n\'a été cassé : ' + err.message));
  }
  return pause();
}

async function updateProject() {
  banner();
  if (!fs.existsSync(path.join(ROOT, '.git')) || git('--version').status !== 0) return updateFromRelease();
  const branche = git('rev-parse', '--abbrev-ref', 'HEAD').stdout.trim();
  const ancien = git('rev-parse', 'HEAD').stdout.trim();
  const sale = git('status', '--porcelain').stdout.trim();
  console.log(`  Branche : ${cyan(branche)}   Modifications locales : ${sale ? yellow(sale.split('\n').length + ' fichier(s)') : green('aucune')}\n`);

  if (git('rev-parse', '--abbrev-ref', '@{u}').status !== 0) {
    console.log(yellow('  Aucun dépôt distant (upstream) configuré pour cette branche : rien à récupérer.'));
    return pause();
  }
  console.log(gray('  Vérification du dépôt distant...'));
  if (git('fetch').status !== 0) {
    console.log(red('  ✖ git fetch a échoué (réseau, droits ?).'));
    return pause();
  }
  const retard = parseInt(git('rev-list', '--count', 'HEAD..@{u}').stdout, 10) || 0;
  if (!retard) {
    console.log(green('\n  ✔ Déjà à jour.'));
    return pause();
  }
  console.log(`\n  ${bold(retard + ' commit(s)')} à récupérer :\n`);
  console.log(gray(git('log', '--oneline', '-n', '8', 'HEAD..@{u}').stdout.replace(/^/gm, '    ')));
  if (sale) console.log(yellow('  Tes modifications locales ne seront pas écrasées : le pull est en --ff-only et s\'arrête en cas de conflit.\n'));
  if ((await ask('  Mettre à jour ? (o/N) ')).toLowerCase() !== 'o') return;

  const pull = spawnSync('git', ['pull', '--ff-only'], { cwd: ROOT, stdio: 'inherit' });
  if (pull.status !== 0) {
    console.log(red('\n  ✖ git pull a échoué : rien n\'a été modifié. Résous le conflit à la main.'));
    return pause();
  }
  console.log(cyan('\n  Installation des dépendances...\n'));
  spawnSync(npm, ['install'], { cwd: ROOT, stdio: 'inherit', shell: process.platform === 'win32' });
  console.log(cyan('\n  Vérification des commandes (npm test)...\n'));
  const test = spawnSync(process.execPath, ['scripts/test-commands.js'], { cwd: ROOT, stdio: 'inherit' });
  if (test.status === 0) console.log(green('\n  ✔ Mise à jour terminée, toutes les vérifications passent.'));
  else console.log(red(`\n  ✖ Des vérifications échouent. Pour revenir en arrière : git reset --hard ${ancien.slice(0, 10)}`));
  return pause();
}

// Fichiers de data/ inclus dans une sauvegarde (les tokens de accounts.json sont exclus volontairement).
const dataSauvegardables = () => (fs.existsSync(DATA_DIR) ? fs.readdirSync(DATA_DIR).filter((f) => f.endsWith('.json') && f !== 'accounts.json') : []);

function ecrireSauvegarde() {
  const bundle = { version: 1, createdAt: new Date().toISOString(), config: readConfig(), data: {} };
  for (const f of dataSauvegardables()) bundle.data[f] = readJson(path.join(DATA_DIR, f), null);
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  const nom = `launcher-${new Date().toISOString().replace(/[:T]/g, '-').slice(0, 19)}.json`;
  writeJson(path.join(BACKUP_DIR, nom), bundle);
  return { nom, fichiers: Object.keys(bundle.data).length };
}

async function backupMenu() {
  banner();
  console.log(`  ${cyan('1')}. Créer une sauvegarde (config.json + data/*.json)`);
  console.log(`  ${cyan('2')}. Restaurer une sauvegarde`);
  console.log(`  ${red('0')}. Retour\n`);
  console.log(gray('  Les tokens (.env, data/accounts.json) ne sont jamais inclus.\n'));
  const choix = await ask('  Choix : ');

  if (choix === '1') {
    const r = ecrireSauvegarde();
    console.log(green(`\n  ✔ backups/${r.nom} (config + ${r.fichiers} fichier(s) de données)`));
    return pause();
  }
  if (choix === '2') {
    const liste = fs.existsSync(BACKUP_DIR) ? fs.readdirSync(BACKUP_DIR).filter((f) => /^launcher-.*\.json$/.test(f)).sort().reverse() : [];
    if (!liste.length) {
      console.log(red('\n  ✖ Aucune sauvegarde dans backups/.'));
      return pause();
    }
    liste.slice(0, 10).forEach((f, i) => console.log(`  ${cyan(String(i + 1))}. ${f}`));
    const f = liste[parseInt(await ask('\n  Numéro à restaurer : '), 10) - 1];
    if (!f) return;
    const bundle = readJson(path.join(BACKUP_DIR, f), null);
    if (!bundle || !bundle.config) {
      console.log(red('\n  ✖ Fichier de sauvegarde illisible.'));
      return pause();
    }
    if ((await ask(`  Écraser config.json et data/ avec « ${f} » ? Une sauvegarde de l'état actuel est faite avant. (o/N) `)).toLowerCase() !== 'o') return;
    const avant = ecrireSauvegarde();
    writeConfig(bundle.config);
    for (const [nom, contenu] of Object.entries(bundle.data || {})) if (/^[\w.-]+\.json$/.test(nom) && contenu !== null) writeJson(path.join(DATA_DIR, nom), contenu);
    console.log(green(`\n  ✔ Restauré. État précédent conservé : backups/${avant.nom}`));
    return pause();
  }
}

// N dernières lignes JSON d'un fichier, ou de la catégorie logs/<cat>/ (fichiers du plus récent au plus ancien).
function lireFin(cat, n) {
  const fichiers = cat === 'audit'
    ? [path.join(LOGS_DIR, 'audit.log')]
    : (fs.existsSync(path.join(LOGS_DIR, cat)) ? fs.readdirSync(path.join(LOGS_DIR, cat)).filter((f) => f.endsWith('.jsonl')).sort().reverse().map((f) => path.join(LOGS_DIR, cat, f)) : []);
  const out = [];
  for (const f of fichiers) {
    if (!fs.existsSync(f)) continue;
    const lignes = fs.readFileSync(f, 'utf8').split('\n').filter(Boolean);
    for (let i = lignes.length - 1; i >= 0 && out.length < n; i--) {
      try { out.unshift(JSON.parse(lignes[i])); } catch { /* ligne corrompue ignorée */ }
    }
    if (out.length >= n) break;
  }
  return out;
}

async function viewLogs() {
  for (;;) {
    banner();
    const cats = fs.existsSync(LOGS_DIR) ? fs.readdirSync(LOGS_DIR, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort() : [];
    const tout = ['audit', ...cats];
    console.log(bold('  Logs & audit\n'));
    tout.forEach((c, i) => {
      const n = lireFin(c, 1000).length;
      console.log(`  ${cyan(String(i + 1).padStart(2))}. ${c.padEnd(12)} ${gray(n + ' entrée(s) récentes')}${c === 'audit' ? gray('  (commandes sensibles)') : ''}`);
    });
    console.log(`\n  ${red('0')}. Retour\n`);
    const c = tout[parseInt(await ask('  Catégorie : '), 10) - 1];
    if (!c) return;

    banner();
    console.log(bold(`  ${c} - 25 dernières entrées\n`));
    const entrees = lireFin(c, 25);
    if (!entrees.length) console.log(gray('  (vide)'));
    for (const e of entrees) {
      const t = new Date(e.t).toLocaleString('fr-FR');
      const texte = c === 'audit' ? `${yellow(e.action)} ${e.detail || ''}` : `${e.summary || ''}${e.content ? gray(' | ' + String(e.content).slice(0, 80)) : ''}`;
      console.log(`  ${gray(t)} ${texte}`.slice(0, 220));
    }
    await pause();
  }
}

// Éditeur d'options : toutes les valeurs simples (texte, nombre, oui/non) de config.json, page par page
function feuilles(obj, prefixe = '') {
  const out = [];
  for (const [k, v] of Object.entries(obj)) {
    const chemin = prefixe ? `${prefixe}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) out.push(...feuilles(v, chemin));
    else if (['string', 'number', 'boolean'].includes(typeof v)) out.push([chemin, v]);
  }
  return out;
}

async function editConfig() {
  const PAR_PAGE = 14;
  let page = 0;
  for (;;) {
    banner();
    const cfg = readConfig();
    const liste = feuilles(cfg);
    const pages = Math.ceil(liste.length / PAR_PAGE);
    page = Math.min(Math.max(page, 0), pages - 1);
    console.log(bold(`  Options de config.json - page ${page + 1}/${pages}\n`));
    liste.slice(page * PAR_PAGE, (page + 1) * PAR_PAGE).forEach(([chemin, v], i) => {
      const valeur = typeof v === 'boolean' ? (v ? green('oui') : gray('non')) : cyan(String(v).slice(0, 40) || gray('(vide)'));
      console.log(`  ${cyan(String(page * PAR_PAGE + i + 1).padStart(3))}. ${chemin.padEnd(34)} ${valeur}`);
    });
    console.log(`\n  ${gray('numéro = modifier   n = page suivante   p = page précédente   0 = retour')}\n`);

    const choix = (await ask('  Choix : ')).toLowerCase();
    if (choix === '0' || choix === '') return;
    if (choix === 'n') { page++; continue; }
    if (choix === 'p') { page--; continue; }

    const entree = liste[parseInt(choix, 10) - 1];
    if (!entree) continue;
    const [chemin, actuelle] = entree;
    const saisie = await ask(`  ${chemin} [${actuelle}] → nouvelle valeur (vide = annuler) : `);
    if (saisie === '') continue;

    let nouvelle;
    if (typeof actuelle === 'boolean') nouvelle = /^(true|on|oui|o|1)$/i.test(saisie) ? true : /^(false|off|non|n|0)$/i.test(saisie) ? false : undefined;
    else if (typeof actuelle === 'number') nouvelle = Number.isFinite(Number(saisie.replace(',', '.'))) ? Number(saisie.replace(',', '.')) : undefined;
    else nouvelle = saisie;
    if (nouvelle === undefined) {
      console.log(red('\n  ✖ Valeur invalide pour ce type.'));
      await pause();
      continue;
    }

    // Écrit dans l'objet chargé puis sur le disque
    const morceaux = chemin.split('.');
    let cible = cfg;
    for (const m of morceaux.slice(0, -1)) cible = cible[m];
    cible[morceaux[morceaux.length - 1]] = nouvelle;
    writeConfig(cfg);
  }
}

// Menu principal

async function main() {
  // Argument direct : `node launcher.js start` lance sans passer par le menu
  if (process.argv[2] === 'start') return startBot();

  // Relevé du compte en tâche de fond : le menu s'affiche sans bloquer longtemps sur le réseau
  fetchAccount().then((r) => { accountInfo = r; });
  updater.checkLatest(readConfig().update && readConfig().update.repo).then((r) => { versionInfo = r; }).catch((e) => { versionInfo = { erreur: e.message }; });
  let premier = true;

  for (;;) {
    banner();
    if (premier) {
      premier = false;
      for (let i = 0; i < 40 && !accountInfo; i++) await wait(50); // 2 s max
      banner();
    }
    console.log(accountPanel());
    console.log(versionLine());
    const env = readEnv();
    const cfg = readConfig();
    console.log(`  Token : ${mask(env.TOKEN)}   Préfixe : ${cyan(env.PREFIX || '+')}   RPC : ${cfg.rpc && cfg.rpc.enabled ? green('on') : gray('off')}\n`);
    const safe = cfg.safeMode ? yellow('  [MODE PRUDENT]') : '';
    console.log(`  ${bold('Lancement')}${safe}`);
    console.log(`  ${green('1')}. Démarrer le selfbot`);
    console.log(`  ${cyan('2')}. Configurer le token`);
    console.log(`  ${cyan('11')}. Compte : détail du score + historique`);
    console.log(`  ${cyan('12')}. Comptes enregistrés (multi-comptes)\n`);
    console.log(`  ${bold('Configuration')}`);
    console.log(`  ${cyan('3')}. Préfixe          ${cyan('4')}. Commandes on/off    ${cyan('5')}. Rich Presence`);
    console.log(`  ${cyan('6')}. Webhook de logs  ${cyan('9')}. Logs              ${cyan('10')}. RPC Studio`);
    console.log(`  ${cyan('13')}. Mode prudent (${cfg.safeMode ? green('on') : gray('off')})   ${cyan('17')}. Options (config.json)\n`);
    console.log(`  ${bold('Maintenance')}`);
    console.log(`  ${cyan('7')}. Dépendances     ${cyan('8')}. Diagnostic        ${cyan('14')}. Mise à jour (git)`);
    console.log(`  ${cyan('15')}. Sauvegarde / restauration config   ${cyan('16')}. Voir logs & audit`);
    console.log(`  ${red('0')}. Quitter\n`);

    const choice = await ask('  Choix : ');
    switch (choice) {
      case '1': await startBot(); break;
      case '2': await configToken(); break;
      case '3': await configPrefix(); break;
      case '4': await manageCommands(); break;
      case '5': await toggleRpc(); break;
      case '6': await configWebhook(); break;
      case '7': await installDeps(); break;
      case '8': await diagnostic(); break;
      case '9': await configLogs(); break;
      case '10': await openStudio(); break;
      case '11': await showAccount(); break;
      case '12': await manageAccounts(); break;
      case '13': await toggleSafeMode(); break;
      case '14': await updateProject(); break;
      case '15': await backupMenu(); break;
      case '16': await viewLogs(); break;
      case '17': await editConfig(); break;
      case '0': closeRl(); return;
      default: break;
    }
  }
}

main().catch((err) => {
  console.error(red(`Erreur du launcher : ${err.message}`));
  process.exit(1);
});
