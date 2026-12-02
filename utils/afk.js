'use strict';

// L'état AFK est gardé dans data/afk.json : il survit à un redémarrage, un crash ou une mise à jour.

const { dataStore } = require('./configstore');

const store = dataStore('afk.json', null);

// Recharge l'état sauvegardé dans client.state.afk ; renvoie true si un AFK était actif
function load(afk) {
  const d = store.read();
  if (!d || !d.active) return false;
  Object.assign(afk, { active: true, reason: d.reason, since: d.since });
  return true;
}

function save(afk) {
  store.write({ active: !!afk.active, reason: afk.reason, since: afk.since });
}

module.exports = { load, save };
