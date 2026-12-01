'use strict';

// Construit et applique la Rich Presence (au démarrage et via la commande rpc).

const { RichPresence } = require('discord.js-selfbot-v13');
const { log } = require('./helpers');

const TYPES_VALIDES = ['PLAYING', 'STREAMING', 'LISTENING', 'WATCHING', 'COMPETING'];

// Cache des conversions d'images externes : une URL n'est convertie qu'une seule fois par session.
const ASSETS_CACHE = new Map();

// Construit un objet RichPresence à partir d'une configuration.
// Les images doivent être des URL externes : elles sont converties en assets
// Discord via RichPresence.getExternal().
async function buildRpc(client, cfg) {
  const type = String(cfg.type || 'PLAYING').toUpperCase();
  if (!TYPES_VALIDES.includes(type)) {
    throw new Error(`Type RPC invalide : ${type} (valides : ${TYPES_VALIDES.join(', ')})`);
  }

  const rpc = new RichPresence(client)
    .setApplicationId(cfg.applicationId)
    .setType(type)
    .setName(cfg.name || 'Sans titre');

  if (cfg.details) rpc.setDetails(cfg.details);
  if (cfg.state) rpc.setState(cfg.state);
  if (type === 'STREAMING') rpc.setURL(cfg.url || 'https://www.twitch.tv/discord');

  // Conversion des images externes en assets utilisables
  const urls = [cfg.largeImageUrl, cfg.smallImageUrl].filter(Boolean);
  if (urls.length) {
    try {
      const cle = `${cfg.applicationId}|${urls.join('|')}`;
      let assets = ASSETS_CACHE.get(cle);
      if (!assets) {
        assets = await RichPresence.getExternal(client, cfg.applicationId, ...urls);
        ASSETS_CACHE.set(cle, assets);
      }
      let i = 0;
      if (cfg.largeImageUrl) {
        rpc.setAssetsLargeImage(assets[i++].external_asset_path);
        if (cfg.largeImageText) rpc.setAssetsLargeText(cfg.largeImageText);
      }
      if (cfg.smallImageUrl) {
        rpc.setAssetsSmallImage(assets[i++].external_asset_path);
        if (cfg.smallImageText) rpc.setAssetsSmallText(cfg.smallImageText);
      }
    } catch (err) {
      log.warn(`Images RPC ignorées (conversion impossible) : ${err.message}`);
    }
  }

  // Chronomètre : "elapsed" (depuis maintenant), "custom" (start/end ISO ou ms), "none"
  const ts = cfg.timestamps || {};
  const toMs = (v) => (v ? (typeof v === 'number' ? v : Date.parse(v)) : NaN);
  if (ts.mode === 'elapsed') {
    rpc.setStartTimestamp(Date.now() - (parseInt(ts.elapsedOffsetSeconds, 10) || 0) * 1000);
  } else if (ts.mode === 'custom') {
    if (!Number.isNaN(toMs(ts.start))) rpc.setStartTimestamp(toMs(ts.start));
    if (!Number.isNaN(toMs(ts.end))) rpc.setEndTimestamp(toMs(ts.end));
  }

  // Groupe (ex: "2 sur 4")
  if (cfg.party && cfg.party.max > 0 && cfg.party.current > 0) {
    rpc.setParty({ current: cfg.party.current, max: cfg.party.max });
  }

  // Boutons cliquables (maximum 2 côté Discord)
  for (const b of (cfg.buttons || []).slice(0, 2)) {
    if (b && b.label && b.url) rpc.addButton(b.label, b.url);
  }

  return rpc;
}

// Construit puis applique la Rich Presence sur le compte.
async function applyRpc(client, cfg) {
  const rpc = await buildRpc(client, cfg);
  client.user.setPresence({ activities: [rpc], status: cfg.status || 'online' });
  return rpc;
}

// Retire toute activité du compte.
function clearRpc(client) {
  client.user.setPresence({ activities: [], status: 'online' });
}

module.exports = { buildRpc, applyRpc, clearRpc, TYPES_VALIDES };
