'use strict';

const { dataStore } = require('./configstore');

const store = dataStore('economy.json', () => ({ balance: 100, streak: 0, lastDaily: 0, lastWork: 0, worked: 0, won: 0, lost: 0 }));

const get = () => ({ balance: 100, streak: 0, lastDaily: 0, lastWork: 0, worked: 0, won: 0, lost: 0, ...store.read() });
const save = (e) => store.write(e);
const fmt = (n) => `${Math.floor(n).toLocaleString('fr-FR')} 🪙`;

// "1h 5min" restant avant (depuis + délai).
function reste(depuis, delaiMs) {
  const ms = depuis + delaiMs - Date.now();
  if (ms <= 0) return null;
  const m = Math.ceil(ms / 60000);
  return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}min` : `${m}min`;
}

module.exports = { get, save, fmt, reste };
