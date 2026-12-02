'use strict';

// Déclencheurs sur les messages / présences des AUTRES utilisateurs :
//  - auto-réponses (data/autoreply.json), limitées à des salons choisis et avec cooldown ;
//  - mots-clés surveillés (data/keywords.json) ;
//  - surveillance de présence d'utilisateurs (data/watch.json).
// Les données sont relues au plus toutes les 3 s (cache) pour ne pas solliciter le disque à chaque message.

const { dataStore } = require('./configstore');
const { log, sendWebhook } = require('./helpers');

const stores = {
  autoreply: dataStore('autoreply.json', () => ({ enabled: true, rules: [] })),
  keywords: dataStore('keywords.json', () => ({ words: [] })),
  watch: dataStore('watch.json', () => ({ ids: [] }))
};

const cache = new Map(); // nom -> { at, value }
function lire(nom) {
  const c = cache.get(nom);
  if (c && Date.now() - c.at < 3000) return c.value;
  const value = stores[nom].read();
  cache.set(nom, { at: Date.now(), value });
  return value;
}
function ecrire(nom, value) {
  stores[nom].write(value);
  cache.set(nom, { at: Date.now(), value });
}

const echapper = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const contientMot = (texte, mot) => new RegExp(`(^|[^\\p{L}\\p{N}])${echapper(mot)}($|[^\\p{L}\\p{N}])`, 'iu').test(texte);

const dernierEnvoi = new Map(); // règle+salon -> timestamp

// À appeler pour chaque message d'un autre utilisateur. Ne lève jamais.
async function handleMessage(client, message) {
  try {
    if (message.author.bot || !message.content) return;
    if (((client.config.users || {}).ignored || []).includes(message.author.id)) return;
    const texte = message.content;

    // ---- Mots-clés ----
    const kw = lire('keywords').words.find((w) => contientMot(texte, w));
    if (kw) {
      const ou = message.guild ? `${message.guild.name} #${message.channel.name}` : 'DM';
      const hits = (client.state.keywordHits = client.state.keywordHits || []);
      hits.unshift({ word: kw, authorTag: message.author.tag, where: ou, content: texte.slice(0, 200), at: Date.now(), url: message.url });
      if (hits.length > 50) hits.length = 50;
      log.event(`Mot-clé « ${kw} » : ${message.author.tag} (${ou}) : ${texte.slice(0, 100)}`);
      sendWebhook(`🔎 Mot-clé « ${kw} » par **${message.author.tag}** (${ou}) : ${texte.slice(0, 150)}`);
    }

    // ---- Auto-réponses ----
    const ar = lire('autoreply');
    if (!ar.enabled) return;
    const estDM = message.channel.type === 'DM';
    for (const r of ar.rules) {
      const autorise = estDM ? !!r.dm : (r.channels || []).includes(message.channelId);
      if (!autorise || !contientMot(texte, r.trigger)) continue;
      const cle = `${r.id}:${message.channelId}`;
      if (Date.now() - (dernierEnvoi.get(cle) || 0) < (r.cooldown || 60) * 1000) continue;
      dernierEnvoi.set(cle, Date.now());
      await client.governor.schedule('send', () => message.channel.send(r.reply));
      log.event(`Auto-réponse #${r.id} envoyée à ${message.author.tag}`);
      break; // une seule réponse par message
    }
  } catch (err) {
    log.warn(`triggers : ${err.message}`);
  }
}

// Surveillance de présence : prévient (console + webhook) quand un utilisateur suivi change de statut.
function registerPresence(client) {
  client.on('presenceUpdate', (ancienne, nouvelle) => {
    try {
      if (!nouvelle || !nouvelle.userId) return;
      if (!lire('watch').ids.includes(nouvelle.userId)) return;
      const avant = ancienne ? ancienne.status : 'inconnu';
      if (avant === nouvelle.status) return;
      const u = client.users.cache.get(nouvelle.userId);
      const nom = u ? u.tag : nouvelle.userId;
      log.event(`👁 ${nom} : ${avant} -> ${nouvelle.status}`);
      sendWebhook(`👁 **${nom}** : ${avant} → ${nouvelle.status}`);
    } catch (err) {
      log.warn(`watch : ${err.message}`);
    }
  });
}

module.exports = { lire, ecrire, handleMessage, registerPresence };
