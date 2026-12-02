'use strict';

// Fonctions communes : attente, file anti-ratelimit, logs console, formatage ANSI, réponse par édition.

const chalk = require('chalk');
const moment = require('moment');
require('moment/locale/fr');
moment.locale('fr');

// Temporisation

// Attend `ms` millisecondes.
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Retourne un délai de base + un aléa entre 0 et `jitter` ms.
const jitterDelay = (base, jitter = 0) => base + Math.floor(Math.random() * (jitter + 1));

// File d'attente séquentielle : chaque tâche est exécutée l'une après l'autre
// avec un délai dynamique entre chacune. Le délai double temporairement si une
// tâche échoue (probable rate limit), puis revient à la normale après un succès.
class ActionQueue {
  constructor(baseDelayMs = 1200, jitterMs = 250, category = 'action') {
    this.category = category; // catégorie de quota du régulateur de trafic
    this.baseDelay = baseDelayMs;
    this.jitter = jitterMs;
    this.currentDelay = baseDelayMs;
    this.tasks = [];
    this.running = false;
    this.cancelled = false;
  }

  // Ajoute une tâche asynchrone ; retourne une promesse résolue à la fin de la tâche.
  add(task) {
    return new Promise((resolve, reject) => {
      this.tasks.push({ task, resolve, reject });
      this._run();
    });
  }

  // Vide la file et rejette les tâches en attente.
  clear() {
    this.cancelled = true;
    for (const t of this.tasks) t.reject(new Error('File annulée'));
    this.tasks = [];
  }

  async _run() {
    if (this.running) return;
    this.running = true;
    this.cancelled = false;

    while (this.tasks.length && !this.cancelled) {
      const { task, resolve, reject } = this.tasks.shift();
      try {
        // Chaque tâche passe par le régulateur global (quotas, pause 429...) si disponible
        resolve(await (ActionQueue.governor ? ActionQueue.governor.schedule(this.category, task) : task()));
        // Succès : retour progressif au délai de base
        this.currentDelay = Math.max(this.baseDelay, Math.floor(this.currentDelay * 0.8));
      } catch (err) {
        reject(err);
        // Quota épuisé : inutile d'insister, on abandonne le reste de la file
        if (err && err.code === 'BUDGET') {
          this.clear();
          break;
        }
        // Échec : on ralentit (maximum 30 s)
        this.currentDelay = Math.min(this.currentDelay * 2, 30000);
      }
      if (this.tasks.length) await sleep(jitterDelay(this.currentDelay, this.jitter));
    }
    this.running = false;
  }
}

// Régulateur de trafic global (assigné par index.js).
ActionQueue.governor = null;

// Logger console

const stamp = () => chalk.gray(`[${moment().format('DD/MM/YYYY HH:mm:ss')}]`);

const log = {
  info: (msg) => console.log(`${stamp()} ${chalk.cyan('INFO  ')} ${msg}`),
  success: (msg) => console.log(`${stamp()} ${chalk.green('OK    ')} ${msg}`),
  warn: (msg) => console.log(`${stamp()} ${chalk.yellow('WARN  ')} ${msg}`),
  error: (msg) => console.log(`${stamp()} ${chalk.red('ERREUR')} ${msg}`),
  event: (msg) => console.log(`${stamp()} ${chalk.magenta('EVENT ')} ${msg}`),
  cmd: (msg) => console.log(`${stamp()} ${chalk.blue('CMD   ')} ${msg}`)
};

// Webhook de logs : les messages sont regroupés et envoyés au plus toutes les
// 5 secondes (au lieu d'un appel par événement) pour limiter les requêtes.
const webhookBuffer = [];
let webhookTimer = null;

async function flushWebhook() {
  webhookTimer = null;
  const url = process.env.LOG_WEBHOOK_URL;
  if (!url || !webhookBuffer.length) return;

  const texte = webhookBuffer.splice(0, webhookBuffer.length).join('\n');
  // Maximum 3 messages par envoi groupé ; le surplus est abandonné
  const morceaux = texte.match(/[\s\S]{1,1900}/g).slice(0, 3);
  for (const content of morceaux) {
    try {
      await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content }) });
    } catch (err) {
      log.warn(`Webhook de logs injoignable : ${err.message}`);
      return;
    }
    await sleep(2000);
  }
}

// Met un message en file pour le webhook de logs (si LOG_WEBHOOK_URL est défini).
function sendWebhook(content) {
  if (!process.env.LOG_WEBHOOK_URL) return Promise.resolve();
  if (webhookBuffer.length < 50) webhookBuffer.push(String(content));
  if (!webhookTimer) webhookTimer = setTimeout(flushWebhook, 5000);
  return Promise.resolve();
}

// Formatage des messages (blocs de code, pas d'embeds)

// Codes de couleur ANSI supportés par les blocs ```ansi de Discord.
const A = {
  reset: '\u001b[0m',
  bold: '\u001b[1m',
  gray: '\u001b[30m',
  red: '\u001b[31m',
  green: '\u001b[32m',
  yellow: '\u001b[33m',
  blue: '\u001b[34m',
  pink: '\u001b[35m',
  cyan: '\u001b[36m',
  white: '\u001b[37m'
};

// Entoure des lignes dans un bloc ```ansi.
const ansiBlock = (lines) => '```ansi\n' + (Array.isArray(lines) ? lines.join('\n') : lines) + '\n```';

// Bloc ```yaml (colorisation simple clé: valeur).
const yamlBlock = (lines) => '```yaml\n' + (Array.isArray(lines) ? lines.join('\n') : lines) + '\n```';

// Ligne "clé : valeur" colorisée pour un bloc ansi.
const kv = (key, value, width = 16) =>
  `${A.cyan}${String(key).padEnd(width)}${A.gray}: ${A.white}${value}${A.reset}`;

// Titre coloré pour un bloc ansi.
// Couleur d'accent des titres (commande theme)
const THEMES = { rose: 'pink', pink: 'pink', cyan: 'cyan', vert: 'green', green: 'green', jaune: 'yellow', yellow: 'yellow', rouge: 'red', red: 'red', bleu: 'blue', blue: 'blue', blanc: 'white', white: 'white' };
let accent = A.pink;
function setTheme(nom) {
  const couleur = THEMES[String(nom || '').toLowerCase()];
  if (!couleur) return false;
  accent = A[couleur];
  return true;
}

const title = (text) => `${A.bold}${accent}═══ ${text} ═══${A.reset}`;

// Tronque un contenu à `max` caractères en refermant proprement un bloc de code.
function truncate(text, max = 1990) {
  if (text.length <= max) return text;
  const hasFence = text.trimStart().startsWith('```');
  return text.slice(0, max - (hasFence ? 8 : 1)) + (hasFence ? '\n…\n```' : '…');
}

// Répond à une commande en ÉDITANT le message d'origine (convention selfbot),
// avec repli sur un nouvel envoi si l'édition est impossible.
async function respond(message, content, opts = {}) {
  const brut = String(content);
  const text = truncate(brut);
  const gov = ActionQueue.governor;
  const exec = (cat, fn) => (gov ? gov.schedule(cat, fn) : fn());
  let sent;
  try {
    sent = await exec('respond', () => message.edit(text));
  } catch (err) {
    if (err && err.code === 'BUDGET') throw err; // quota épuisé : on ne réessaie pas
    sent = await exec('respond', () => message.channel.send(text));
  }
  if (opts.deleteAfter) {
    setTimeout(() => exec('delete', () => sent.delete()).catch(() => {}), opts.deleteAfter);
  }
  return sent;
}

// Divers

// Formate une durée en ms en "1j 2h 3min 4s".
function formatDuration(ms) {
  const s = Math.floor(ms / 1000);
  const parts = [
    [Math.floor(s / 86400), 'j'],
    [Math.floor((s % 86400) / 3600), 'h'],
    [Math.floor((s % 3600) / 60), 'min'],
    [s % 60, 's']
  ].filter(([v], i, arr) => v > 0 || i === arr.length - 1);
  return parts.map(([v, u]) => `${v}${u}`).join(' ');
}

// Extrait un ID utilisateur depuis une mention <@id>, <@!id> ou un ID brut.
function parseUserId(input) {
  if (!input) return null;
  const match = String(input).match(/^<@!?(\d{15,25})>$|^(\d{15,25})$/);
  return match ? match[1] || match[2] : null;
}

module.exports = {
  sleep,
  jitterDelay,
  ActionQueue,
  log,
  sendWebhook,
  A,
  ansiBlock,
  yamlBlock,
  kv,
  title,
  setTheme,
  THEMES,
  truncate,
  respond,
  formatDuration,
  parseUserId,
  moment
};
