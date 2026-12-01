'use strict';

// Logs sur disque : un fichier JSONL par catégorie et par jour (logs/<catégorie>/AAAA-MM-JJ.jsonl).
// Écriture groupée toutes les 2 s, rétention réglée par config.logging.retentionDays.

const fs = require('fs');
const path = require('path');
const chalk = require('chalk');
const { moment, sendWebhook } = require('./helpers');

const ROOT = path.join(__dirname, '..', 'logs');

// Catégories : activées par défaut ? couleur console.
const CATEGORIES = {
  messages: { on: true, color: 'white', label: 'MSG' },
  edits: { on: true, color: 'yellow', label: 'EDIT' },
  deletes: { on: true, color: 'red', label: 'DEL' },
  guilds: { on: true, color: 'green', label: 'GUILD' },
  members: { on: true, color: 'cyan', label: 'MEMBER' },
  channels: { on: true, color: 'blue', label: 'CHAN' },
  roles: { on: true, color: 'magenta', label: 'ROLE' },
  bans: { on: true, color: 'red', label: 'BAN' },
  friends: { on: true, color: 'green', label: 'FRIEND' },
  profiles: { on: true, color: 'cyan', label: 'USER' },
  voice: { on: true, color: 'blue', label: 'VOICE' },
  presence: { on: false, color: 'gray', label: 'PRES' },
  mentions: { on: true, color: 'magenta', label: 'MENT' },
  commands: { on: true, color: 'gray', label: 'CMD' },
  system: { on: true, color: 'gray', label: 'SYS' }
};

let cfg = {};
let buffer = new Map(); // fichier -> lignes
let timer = null;

// Configuration effective avec valeurs par défaut.
function settings() {
  const l = cfg || {};
  return {
    enabled: l.enabled !== false,
    console: l.console !== false,
    webhook: l.webhook !== false,
    retentionDays: Number.isFinite(l.retentionDays) ? l.retentionDays : 30,
    messageScope: ['dm', 'mentions', 'all'].includes(l.messageScope) ? l.messageScope : 'dm',
    logOwnMessages: !!l.logOwnMessages,
    maxContentLength: l.maxContentLength || 1500,
    categories: l.categories || {},
    ignoredGuilds: l.ignoredGuilds || [],
    ignoredChannels: l.ignoredChannels || [],
    ignoredUsers: l.ignoredUsers || []
  };
}

function init(loggingConfig) {
  cfg = loggingConfig || {};
  fs.mkdirSync(ROOT, { recursive: true });
  purge(settings().retentionDays);
  const stop = () => flush();
  process.on('exit', stop);
  setInterval(purgeDaily, 6 * 3600 * 1000).unref();
}

const isEnabled = (cat) => {
  const s = settings();
  if (!s.enabled || !CATEGORIES[cat]) return false;
  return cat in s.categories ? !!s.categories[cat] : CATEGORIES[cat].on;
};

// Filtre commun : serveurs / salons / utilisateurs ignorés.
function isIgnored({ guildId, channelId, userId } = {}) {
  const s = settings();
  return (
    (guildId && s.ignoredGuilds.includes(guildId)) ||
    (channelId && s.ignoredChannels.includes(channelId)) ||
    (userId && s.ignoredUsers.includes(userId))
  );
}

const clip = (v, n) => (typeof v === 'string' && v.length > n ? v.slice(0, n) + '…' : v);

// Enregistre un événement.
function write(cat, summary, data = {}, opts = {}) {
  if (!isEnabled(cat) || isIgnored(data)) return false;
  const s = settings();

  const entry = { t: new Date().toISOString(), cat, summary: clip(summary, 500) };
  for (const [k, v] of Object.entries(data)) entry[k] = clip(v, s.maxContentLength);

  const file = path.join(ROOT, cat, `${moment().format('YYYY-MM-DD')}.jsonl`);
  if (!buffer.has(file)) buffer.set(file, []);
  buffer.get(file).push(JSON.stringify(entry));
  if (!timer) timer = setTimeout(flush, 2000);

  if (s.console && !opts.quiet) {
    const meta = CATEGORIES[cat];
    const paint = chalk[meta.color] || chalk.white;
    console.log(`${chalk.gray(`[${moment().format('DD/MM/YYYY HH:mm:ss')}]`)} ${paint(meta.label.padEnd(6))} ${summary}`);
  }
  if (s.webhook && opts.webhook) sendWebhook(`**[${cat}]** ${summary}`);
  return true;
}

function flush() {
  timer = null;
  for (const [file, lines] of buffer) {
    try {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.appendFileSync(file, lines.join('\n') + '\n');
    } catch {
      /* disque indisponible : on abandonne ces lignes plutôt que de planter */
    }
  }
  buffer = new Map();
}

// Fichiers d'une catégorie triés du plus récent au plus ancien.
function filesOf(cat) {
  const dir = path.join(ROOT, cat);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.jsonl'))
    .sort()
    .reverse()
    .map((f) => path.join(dir, f));
}

function readLines(file) {
  try {
    return fs.readFileSync(file, 'utf8').split('\n').filter(Boolean);
  } catch {
    return [];
  }
}

// N dernières entrées d'une catégorie (la plus récente en dernier).
function tail(cat, n = 10) {
  flush();
  const out = [];
  for (const f of filesOf(cat)) {
    const lines = readLines(f);
    for (let i = lines.length - 1; i >= 0 && out.length < n; i--) out.unshift(parseLine(lines[i]));
    if (out.length >= n) break;
  }
  return out.filter(Boolean);
}

// Recherche plein texte (insensible à la casse) ; cat = null pour toutes les catégories.
function search(term, cat = null, limit = 10) {
  flush();
  const needle = term.toLowerCase();
  const cats = cat ? [cat] : Object.keys(CATEGORIES);
  const hits = [];
  for (const c of cats) {
    for (const f of filesOf(c)) {
      for (const line of readLines(f)) {
        if (line.toLowerCase().includes(needle)) hits.push(parseLine(line));
      }
    }
  }
  return hits
    .filter(Boolean)
    .sort((a, b) => (a.t < b.t ? 1 : -1))
    .slice(0, limit);
}

function parseLine(line) {
  try {
    return JSON.parse(line);
  } catch {
    return null;
  }
}

// Statistiques : nombre d'entrées et taille par catégorie.
function stats() {
  flush();
  return Object.keys(CATEGORIES).map((cat) => {
    let size = 0;
    let entries = 0;
    for (const f of filesOf(cat)) {
      size += fs.statSync(f).size;
      entries += readLines(f).length;
    }
    return { cat, entries, size, on: isEnabled(cat) };
  });
}

// Supprime les fichiers plus vieux que `days` jours (0 = conserver sans limite).
function purge(days, cat = null) {
  if (!days || days < 0) return 0;
  const limit = moment().subtract(days, 'days').format('YYYY-MM-DD');
  let removed = 0;
  for (const c of cat ? [cat] : Object.keys(CATEGORIES)) {
    for (const f of filesOf(c)) {
      if (path.basename(f, '.jsonl') < limit) {
        try {
          fs.unlinkSync(f);
          removed++;
        } catch {
          /* ignoré */
        }
      }
    }
  }
  return removed;
}
const purgeDaily = () => purge(settings().retentionDays);

module.exports = { init, write, isEnabled, isIgnored, tail, search, stats, purge, settings, CATEGORIES, ROOT };
