'use strict';

// Point d'entrée : charge les commandes et gère les événements du client.

require('dotenv').config();
const fs = require('fs');
const path = require('path');

// Premier lancement : config.json n'est pas versionné, on le crée depuis l'exemple.
if (!fs.existsSync(path.join(__dirname, 'config.json'))) {
  fs.copyFileSync(path.join(__dirname, 'config.example.json'), path.join(__dirname, 'config.json'));
}

const { Client, Collection } = require('discord.js-selfbot-v13');
const config = require('./config.json');
const { log, sleep, jitterDelay, sendWebhook, moment, ActionQueue, setTheme } = require('./utils/helpers');
const { TrafficGovernor } = require('./utils/governor');
const { applyRpc, clearRpc } = require('./utils/rpc');
const logger = require('./utils/logger');
const { effectiveTraffic } = require('./utils/safemode');
const { audit } = require('./utils/audit');
const triggers = require('./utils/triggers');
const games = require('./utils/games');
const updater = require('./utils/updater');
const usage = require('./utils/usage');
const afkState = require('./utils/afk');
const { closest } = require('./utils/suggest');

// Vérification de l'environnement

if (!process.env.TOKEN) {
  log.error('TOKEN manquant : renseigne-le dans le fichier .env (voir .env.example).');
  process.exit(2); // Code 2 = erreur fatale (start.bat n'essaiera pas de relancer)
}

// config.prefix (commande prefix) prime ; sinon PREFIX du .env (launcher) ; sinon "+"
const PREFIX = config.prefix || process.env.PREFIX || '+';
const SNIPE_LIMIT = Math.max(1, parseInt(process.env.SNIPE_LIMIT, 10) || 10);

// Client & état partagé

const client = new Client({ checkUpdate: false });

client.config = config;
client.prefix = PREFIX;
client.snipeLimit = SNIPE_LIMIT;
client.commands = new Collection(); // nom -> commande
client.aliases = new Collection(); // alias -> nom

// Régulateur de trafic : TOUTES les actions vers l'API passent par lui (voir utils/governor.js).
client.governor = new TrafficGovernor(effectiveTraffic(config.traffic, !!config.safeMode), log);
if (config.safeMode) log.warn('Mode prudent actif : débits réduits de moitié (commande safemode).');
ActionQueue.governor = client.governor;

// Logs persistants (dossier logs/) + écouteurs d'événements : voir utils/logger.js et utils/loggers.js
logger.init(config.logging);
if (config.theme) setTheme(config.theme);
require('./utils/loggers').register(client);
triggers.registerPresence(client);

// État en mémoire accessible depuis toutes les commandes via client.state
client.state = {
  startedAt: Date.now(),
  snipes: new Map(), // channelId -> [{ authorTag, authorId, content, attachments, createdAt, deletedAt }]
  editSnipes: new Map(), // channelId -> [{ authorTag, authorId, before, after, editedAt, url }]
  afk: { active: false, reason: null, since: null, cooldowns: new Map() },
  spam: { active: false, stop: false },
  mentions: [], // dernières mentions reçues (commande `mentions`)
  reminders: new Map(), // rappels actifs (commande `remind`)
  botSent: new Set() // IDs des messages envoyés par le bot lui-même
};

// Messages envoyés par le bot lui-même (via le régulateur) : ils ne doivent pas compter comme des messages écrits par toi.
const planifier = client.governor.schedule.bind(client.governor);
client.governor.schedule = (categorie, fn) =>
  planifier(categorie, fn).then((res) => {
    if ((categorie === 'send' || categorie === 'respond') && res && res.id) {
      client.state.botSent.add(res.id);
      if (client.state.botSent.size > 300) client.state.botSent.delete(client.state.botSent.values().next().value);
    }
    return res;
  });

// Reprend l'AFK là où il en était après un redémarrage
if (afkState.load(client.state.afk)) log.info(`Mode AFK repris (${client.state.afk.reason}).`);

// Ajoute une entrée en tête d'une liste par salon en respectant la limite.
function pushLimited(map, channelId, entry) {
  const list = map.get(channelId) || [];
  list.unshift(entry);
  if (list.length > SNIPE_LIMIT) list.length = SNIPE_LIMIT;
  map.set(channelId, list);
}

// Chargeur de commandes

// Chaque fichier de commands/<catégorie>/*.js doit exporter :
// {
//   name: 'ping', aliases: ['p'], category: 'Utilitaires' (optionnel),
//   description: '...', usage: 'ping',
//   async execute(client, message, args) { ... }
// }
function loadCommands(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  let count = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      count += loadCommands(full);
      continue;
    }
    if (!entry.name.endsWith('.js')) continue;

    try {
      delete require.cache[require.resolve(full)];
      const cmd = require(full);

      if (!cmd.name || typeof cmd.execute !== 'function') {
        log.warn(`Commande ignorée (name/execute manquant) : ${entry.name}`);
        continue;
      }

      // Catégorie déduite du nom du dossier parent si non fournie
      cmd.category = cmd.category || path.basename(path.dirname(full));
      client.commands.set(cmd.name, cmd);
      for (const alias of cmd.aliases || []) {
        const existant = client.aliases.get(alias);
        if (existant && existant !== cmd.name) log.warn(`Alias en double : "${alias}" (${existant} / ${cmd.name}) - ${cmd.name} l'emporte.`);
        if (client.commands.has(alias) && alias !== cmd.name) log.warn(`Alias "${alias}" (${cmd.name}) masqué par la commande du même nom.`);
        client.aliases.set(alias, cmd.name);
      }
      count++;
    } catch (err) {
      log.error(`Chargement impossible de ${entry.name} : ${err.message}`);
    }
  }
  return count;
}

// Recharge toutes les commandes à chaud (utilisable par une future commande reload).
client.reloadCommands = () => {
  client.commands.clear();
  client.aliases.clear();
  return loadCommands(path.join(__dirname, 'commands'));
};

// Événement : ready

client.once('ready', async () => {
  const total = client.reloadCommands();
  log.success(`Connecté en tant que ${client.user.tag} (${client.user.id})`);
  log.info(`${total} commande(s) chargée(s) | Préfixe : "${PREFIX}" | Limite snipe : ${SNIPE_LIMIT}`);
  log.info(`Serveurs : ${client.guilds.cache.size}`);

  if (config.rpc && config.rpc.enabled) {
    try {
      await applyRpc(client, config.rpc);
      log.success(`Rich Presence appliquée (${config.rpc.type} - ${config.rpc.name})`);
    } catch (err) {
      log.error(`Rich Presence impossible : ${err.message}`);
    }
  }

  watchRpcConfig();

  // Nouvelle version disponible ? (désactivable : config.update.checkOnStart = false)
  const maj = config.update || {};
  if (maj.checkOnStart !== false) {
    updater.checkLatest(maj.repo).then((info) => {
      if (!info.newer) return;
      log.warn(`Nouvelle version ${info.latest} disponible (installée : ${info.current}). Tape ${client.prefix}update install.`);
      sendWebhook(`⬆ Nouvelle version ${info.latest} disponible (installée : ${info.current})`);
    }).catch(() => {}); // pas de release ou pas de réseau : sans importance au démarrage
  }

  logger.write('system', `Démarrage : ${client.user.tag} (${client.guilds.cache.size} serveurs, ${total} commandes)`, { userId: client.user.id }, { quiet: true });
  sendWebhook(`✅ Selfbot démarré : ${client.user.tag}`);
});

// Rechargement à chaud de la Rich Presence (RPC Studio écrase config.json)

// Surveille config.json : si la section "rpc" change sur le disque (enregistrement depuis RPC Studio),
// elle est rechargée en mémoire et appliquée immédiatement, sans redémarrer le selfbot.
// Les autres sections ne sont pas touchées ; une section identique à celle en mémoire est ignorée.
function watchRpcConfig() {
  const fichier = path.join(__dirname, 'config.json');
  let occupe = false;
  fs.watchFile(fichier, { interval: 2000 }, async () => {
    if (occupe) return;
    occupe = true;
    try {
      const disque = JSON.parse(fs.readFileSync(fichier, 'utf8'));
      if (!disque.rpc || JSON.stringify(disque.rpc) === JSON.stringify(config.rpc)) return;

      config.rpc = config.rpc || {};
      for (const k of Object.keys(config.rpc)) delete config.rpc[k];
      Object.assign(config.rpc, disque.rpc);

      if (config.rpc.enabled) {
        await applyRpc(client, config.rpc);
        log.success(`Rich Presence rechargée depuis config.json (${config.rpc.type} - ${config.rpc.name}, app ${config.rpc.applicationId})`);
      } else {
        clearRpc(client);
        log.info('Rich Presence désactivée par config.json.');
      }
    } catch (err) {
      if (!(err instanceof SyntaxError)) log.warn(`Rechargement de la Rich Presence impossible : ${err.message}`); // SyntaxError = écriture en cours
    } finally {
      occupe = false;
    }
  });
}

// Mode AFK

// Répond automatiquement si on me mentionne / m'écrit en DM pendant l'AFK.
async function handleAfkReply(message) {
  const afk = client.state.afk;
  if (!afk.active || message.author.bot) return;

  const isDM = message.channel.type === 'DM';
  const mentioned = message.mentions.users.has(client.user.id);
  if (!isDM && !mentioned) return;

  // Listes d'utilisateurs : ignorés (jamais de réponse) / autorisés (si non vide : exclusifs)
  const { ignored, allowed } = config.users;
  if (ignored.includes(message.author.id)) return;
  if (allowed.length && !allowed.includes(message.author.id)) return;

  // Cooldown par utilisateur pour éviter le spam
  const last = afk.cooldowns.get(message.author.id) || 0;
  if (Date.now() - last < config.afk.cooldownSeconds * 1000) return;
  afk.cooldowns.set(message.author.id, Date.now());

  const text = config.afk.message
    .replace('{reason}', afk.reason)
    .replace('{since}', moment(afk.since).fromNow(true));

  // Plafond global de réponses AFK par minute (en plus du cooldown par utilisateur)
  afk.recent = (afk.recent || []).filter((t) => Date.now() - t < 60000);
  if (afk.recent.length >= (config.afk.maxRepliesPerMinute || 5)) return;
  afk.recent.push(Date.now());

  await client.governor.schedule('send', () => message.channel.send(text));
  log.event(`Réponse AFK envoyée à ${message.author.tag}`);
}

// Événement : messageCreate (commandes + AFK + logger de mentions)

client.on('messageCreate', async (message) => {
  try {
    const selfId = client.user.id;

    // ---- Messages des autres : AFK + logger de mentions ----
    if (message.author.id !== selfId) {
      if (message.mentions.users.has(selfId)) {
        const where = message.guild ? `${message.guild.name} #${message.channel.name}` : 'DM';
        const preview = (message.content || '[pièce jointe]').slice(0, 120);
        log.event(`Mention de ${message.author.tag} (${where}) : ${preview}`);
        logger.write('mentions', `${message.author.tag} (${where}) : ${preview}`, { guildId: message.guild && message.guild.id, channelId: message.channelId, userId: message.author.id, author: message.author.tag, content: message.content, url: message.url }, { quiet: true });
        client.state.mentions.unshift({ authorTag: message.author.tag, where, content: preview, at: Date.now(), url: message.url });
        if (client.state.mentions.length > 20) client.state.mentions.length = 20;
        sendWebhook(`🔔 Mention de **${message.author.tag}** (${where}) : ${preview}`);
      }
      await triggers.handleMessage(client, message);
      await handleAfkReply(message);
      return;
    }

    // ---- Messages du compte connecté ----
    const P = client.prefix;
    const isCommand = message.content.startsWith(P);
    const afk = client.state.afk;

    // L'AFK se coupe quand tu écris un message normal. Ne comptent pas :
    // - la commande afk ; les autres commandes aussi, sauf si afk.disableOnCommand vaut true ;
    // - les messages envoyés par le bot avec ton compte (réponse AFK, auto-réponse, rappel...),
    //   sinon la première réponse automatique couperait l'AFK aussitôt.
    const estCommandeAfk = isCommand && /^afk(\s|$)/i.test(message.content.slice(P.length));
    const commandeIgnoree = isCommand && !(config.afk && config.afk.disableOnCommand);
    if (afk.active && !estCommandeAfk && !commandeIgnoree) {
      // Délai : l'événement du message peut arriver avant que l'envoi soit enregistré comme venant du bot
      setTimeout(() => {
        if (!afk.active || client.state.botSent.has(message.id)) return;
        afk.active = false;
        afk.cooldowns.clear();
        afkState.save(afk);
        log.event('Mode AFK désactivé (tu as écrit un message).');
      }, 1500);
    }

    if (!isCommand) {
      await games.handle(client, message); // coups des mini-jeux (morpion, pendu)
      return;
    }

    // SÉCURITÉ : seul le compte connecté peut déclencher une commande
    if (message.author.id !== client.user.id) return;

    const args = message.content.slice(P.length).trim().split(/\s+/);
    const name = (args.shift() || '').toLowerCase();
    if (!name) return;

    const custom = (config.customAliases || {})[name];
    const cmd = client.commands.get(name) || client.commands.get(client.aliases.get(name)) || (custom && client.commands.get(custom));
    if (!cmd) {
      // Faute de frappe probable : on le dit dans la console, sans toucher au message
      if (config.suggestions !== false) {
        const proche = closest(name, [...client.commands.keys(), ...client.aliases.keys()]);
        if (proche) log.info(`Commande inconnue : ${P}${name} (tu voulais dire ${P}${proche} ?)`);
      }
      return;
    }

    // Cooldown optionnel par commande (cmd.cooldown en secondes)
    const delai = (config.cooldowns || {})[cmd.name] ?? cmd.cooldown; // réglable avec la commande cooldown
    if (delai) {
      client.state.cooldowns = client.state.cooldowns || new Map();
      const prochain = client.state.cooldowns.get(cmd.name) || 0;
      if (Date.now() < prochain) {
        log.warn(`Cooldown actif : ${cmd.name} (${Math.ceil((prochain - Date.now()) / 1000)} s)`);
        return;
      }
      client.state.cooldowns.set(cmd.name, Date.now() + delai * 1000);
    }

    // Commandes désactivées par l'utilisateur dans config.json (traffic.disabledCommands)
    if (((config.traffic && config.traffic.disabledCommands) || []).includes(cmd.name)) {
      log.warn(`Commande désactivée dans config.json : ${cmd.name}`);
      return;
    }

    log.cmd(`${P}${cmd.name} ${args.join(' ')}`.trim());
    logger.write('commands', `${P}${cmd.name} ${args.join(' ')}`.trim(), { channelId: message.channelId, guildId: message.guild && message.guild.id }, { quiet: true });
    if (cmd.sensitive) audit(cmd.name, args.join(' '));
    usage.record(cmd.name);
    if (cmd.name !== 'again') client.state.lastCommand = { name: cmd.name, args: [...args] }; // pour la commande again
    await cmd.execute(client, message, args);

    // Suppression automatique de la réponse (config.autodelete.seconds > 0, catégories exclues possibles)
    const ad = config.autodelete || {};
    if (ad.seconds > 0 && !(ad.excludeCategories || []).includes(cmd.category)) {
      setTimeout(() => client.governor.schedule('delete', () => message.delete()).catch(() => {}), ad.seconds * 1000);
    }
  } catch (err) {
    log.error(`Erreur de commande : ${err.stack || err.message}`);
    message.channel
      .send(`\`\`\`diff\n- Erreur : ${String(err.message).slice(0, 300)}\n\`\`\``)
      .catch(() => {});
  }
});

// Événements : snipe / editsnipe / logger

client.on('messageDelete', (message) => {
  try {
    if (message.author && message.author.id === client.user.id) return;

    // Message supprimé en DM : log console
    if (message.channel && message.channel.type === 'DM') {
      const tag = message.author ? message.author.tag : 'Inconnu';
      log.event(`Message supprimé en DM par ${tag} : ${(message.content || '[vide]').slice(0, 120)}`);
    }

    // Les messages partiels (non en cache) n'ont ni contenu ni auteur
    if (message.partial || !message.author) return;
    const attachments = [...message.attachments.values()].map((a) => a.url);
    if (!message.content && !attachments.length) return;

    // Ghost ping : message supprimé qui me mentionnait
    if (message.mentions && message.mentions.users.has(client.user.id)) {
      const gp = (client.state.ghostpings = client.state.ghostpings || []);
      gp.unshift({ authorTag: message.author.tag, where: message.guild ? `${message.guild.name} #${message.channel.name}` : 'DM', content: (message.content || '').slice(0, 200), at: Date.now() });
      if (gp.length > 20) gp.length = 20;
    }

    pushLimited(client.state.snipes, message.channelId, {
      authorTag: message.author.tag,
      authorId: message.author.id,
      content: message.content || '',
      attachments,
      createdAt: message.createdTimestamp,
      deletedAt: Date.now()
    });
  } catch (err) {
    log.warn(`messageDelete : ${err.message}`);
  }
});

client.on('messageUpdate', (oldMsg, newMsg) => {
  try {
    if (!oldMsg || oldMsg.partial || !newMsg.author) return;
    if (newMsg.author.id === client.user.id) return;
    if (oldMsg.content === newMsg.content) return;

    pushLimited(client.state.editSnipes, newMsg.channelId, {
      authorTag: newMsg.author.tag,
      authorId: newMsg.author.id,
      before: oldMsg.content || '',
      after: newMsg.content || '',
      editedAt: Date.now(),
      url: newMsg.url
    });
  } catch (err) {
    log.warn(`messageUpdate : ${err.message}`);
  }
});

// Changements de pseudo / rôles sur mon propre compte dans un serveur.
client.on('guildMemberUpdate', (oldMember, newMember) => {
  try {
    if (newMember.id !== client.user.id) return;
    const guild = newMember.guild.name;

    if (oldMember.nickname !== newMember.nickname) {
      log.event(`Pseudo modifié sur ${guild} : "${oldMember.nickname || '(aucun)'}" -> "${newMember.nickname || '(aucun)'}"`);
    }

    const added = newMember.roles.cache.filter((r) => !oldMember.roles.cache.has(r.id));
    const removed = oldMember.roles.cache.filter((r) => !newMember.roles.cache.has(r.id));
    if (added.size) log.event(`Rôle(s) ajouté(s) sur ${guild} : ${added.map((r) => r.name).join(', ')}`);
    if (removed.size) log.event(`Rôle(s) retiré(s) sur ${guild} : ${removed.map((r) => r.name).join(', ')}`);
  } catch (err) {
    log.warn(`guildMemberUpdate : ${err.message}`);
  }
});

// Changement de nom d'utilisateur global / avatar du compte.
client.on('userUpdate', (oldUser, newUser) => {
  if (newUser.id !== client.user.id) return;
  if (oldUser.username !== newUser.username) {
    log.event(`Nom d'utilisateur modifié : ${oldUser.username} -> ${newUser.username}`);
  }
  if (oldUser.avatar !== newUser.avatar) log.event('Avatar du compte modifié.');
});

// Système anti-crash

process.on('unhandledRejection', (reason) => {
  log.error(`Promesse rejetée non gérée : ${reason && reason.stack ? reason.stack : reason}`);
});

process.on('uncaughtException', (err) => {
  log.error(`Exception non interceptée : ${err.stack || err.message}`);
  sendWebhook(`⚠️ Exception non interceptée : ${err.message}`);
  // On laisse start.bat relancer le processus dans un état propre
  // Code 4 = crash après une exécution stable (> 10 min) : start.bat remet son compteur à zéro
  const stable = Date.now() - client.state.startedAt > 600000;
  setTimeout(() => process.exit(stable ? 4 : 1), 500);
});

client.on('error', (err) => log.error(`Client : ${err.message}`));

/* Surveillance du trafic : rate limits (429) et compteur de requêtes REST réelles */
client.on('rateLimit', (info) => client.governor.onRateLimit(info));
client.on('apiRequest', () => client.governor.noteRequest());
client.on('invalidRequestWarning', (info) => log.warn(`Requêtes invalides répétées (${info && info.count}) : ralentis l'usage.`));
client.on('warn', (msg) => log.warn(`Client : ${msg}`));
client.on('shardDisconnect', (event, id) => log.warn(`Shard ${id} déconnecté (code ${event && event.code}).`));
client.on('shardReconnecting', (id) => log.info(`Shard ${id} : reconnexion en cours...`));

// Arrêt propre (Ctrl+C) : code 0 pour que start.bat ne relance pas.
const shutdown = () => {
  log.info('Arrêt demandé, fermeture du client...');
  state_stop();
  client.destroy();
  process.exit(0);
};
function state_stop() {
  client.state.spam.stop = true;
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

// Connexion

client.login(process.env.TOKEN).catch((err) => {
  log.error(`Connexion impossible : ${err.message}`);
  process.exit(2); // Token invalide : inutile de boucler
});
