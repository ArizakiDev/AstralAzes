'use strict';

const fs = require('fs');
const path = require('path');

const FICHIER = path.join(__dirname, '..', 'config.json');

// Écrit la config en mémoire (client.config) dans config.json.
function saveConfig(client) {
  fs.writeFileSync(FICHIER, JSON.stringify(client.config, null, 2) + '\n', 'utf8');
}

// Lit/écrit un petit fichier JSON dans data/ (tableau ou objet par défaut).
function dataStore(nom, defaut) {
  const fichier = path.join(__dirname, '..', 'data', nom);
  return {
    read() {
      try {
        return JSON.parse(fs.readFileSync(fichier, 'utf8'));
      } catch {
        return typeof defaut === 'function' ? defaut() : defaut;
      }
    },
    write(valeur) {
      fs.mkdirSync(path.dirname(fichier), { recursive: true });
      fs.writeFileSync(fichier, JSON.stringify(valeur, null, 2), 'utf8');
    }
  };
}

module.exports = { saveConfig, dataStore };
