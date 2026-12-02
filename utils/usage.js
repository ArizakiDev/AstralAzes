'use strict';

// Compteur d'utilisation des commandes (data/usage.json), utilisé par la commande topcmds.

const { dataStore } = require('./configstore');

const store = dataStore('usage.json', {});

function record(nom) {
  try {
    const u = store.read();
    u[nom] = (u[nom] || 0) + 1;
    store.write(u);
  } catch {
    // les statistiques ne doivent jamais gêner une commande
  }
}

// [[nom, nombre], ...] du plus utilisé au moins utilisé
const top = (n = 10) => Object.entries(store.read()).sort((a, b) => b[1] - a[1]).slice(0, n);

module.exports = { record, top, store };
