'use strict';

const fs = require('fs');
const path = require('path');

const FICHIER = path.join(__dirname, '..', 'logs', 'audit.log');

// Ajoute une ligne JSON au journal d'audit (logs/audit.log). Ne lève jamais.
function audit(action, detail = '') {
  try {
    fs.mkdirSync(path.dirname(FICHIER), { recursive: true });
    fs.appendFileSync(FICHIER, JSON.stringify({ t: new Date().toISOString(), action, detail: String(detail).slice(0, 300) }) + '\n', 'utf8');
  } catch {
    /* un journal ne doit jamais casser une commande */
  }
}

// N dernières entrées (la plus récente en dernier).
function tail(n = 15) {
  try {
    return fs
      .readFileSync(FICHIER, 'utf8')
      .split('\n')
      .filter(Boolean)
      .slice(-n)
      .map((l) => JSON.parse(l));
  } catch {
    return [];
  }
}

module.exports = { audit, tail, FICHIER };
