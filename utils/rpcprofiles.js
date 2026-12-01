'use strict';

// Profils de Rich Presence : fichiers JSON dans rpc-profiles/ (même schéma que la section "rpc"
// de config.json). Créés et modifiés par RPC Studio (rpc-studio/) ou par la commande `rpcprofile`.

const fs = require('fs');
const path = require('path');

const DIR = path.join(__dirname, '..', 'rpc-profiles');
const safeName = (n) => String(n || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 40);

function ensureDir() {
  if (!fs.existsSync(DIR)) fs.mkdirSync(DIR, { recursive: true });
}

function list() {
  ensureDir();
  return fs
    .readdirSync(DIR)
    .filter((f) => f.endsWith('.json'))
    .map((f) => f.slice(0, -5))
    .sort();
}

function load(name) {
  const n = safeName(name);
  const file = path.join(DIR, `${n}.json`);
  if (!n || !fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function save(name, cfg) {
  const n = safeName(name);
  if (!n) throw new Error('Nom de profil invalide (lettres, chiffres, - et _).');
  ensureDir();
  fs.writeFileSync(path.join(DIR, `${n}.json`), JSON.stringify(cfg, null, 2) + '\n');
  return n;
}

module.exports = { list, load, save, DIR };
