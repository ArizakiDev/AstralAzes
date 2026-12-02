'use strict';

const { respond, ansiBlock, A, kv, title, setTheme } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');
const { saveConfig } = require('../../utils/configstore');
const { apply } = require('../../utils/safemode');

const INTERDITS = new Set(['__proto__', 'constructor', 'prototype']);

// Descend dans l'objet selon "a.b.c" ; renvoie { parent, cle, valeur } ou null
function chercher(cfg, chemin) {
  const morceaux = chemin.split('.').filter(Boolean);
  if (!morceaux.length || morceaux.some((m) => INTERDITS.has(m))) return null;
  let parent = cfg;
  for (const m of morceaux.slice(0, -1)) {
    if (!parent || typeof parent !== 'object' || !(m in parent)) return null;
    parent = parent[m];
  }
  const cle = morceaux[morceaux.length - 1];
  if (!parent || typeof parent !== 'object' || !(cle in parent)) return null;
  return { parent, cle, valeur: parent[cle] };
}

// Convertit le texte saisi vers le type de la valeur actuelle ; undefined si impossible
function convertir(texte, actuelle) {
  if (typeof actuelle === 'boolean') {
    if (/^(true|on|oui|1)$/i.test(texte)) return true;
    if (/^(false|off|non|0)$/i.test(texte)) return false;
    return undefined;
  }
  if (typeof actuelle === 'number') {
    const n = Number(texte.replace(',', '.'));
    return Number.isFinite(n) ? n : undefined;
  }
  if (typeof actuelle === 'string') return texte;
  return undefined;
}

module.exports = {
  sensitive: true,
  name: 'config',
  aliases: ['cfg', 'option', 'options'],
  description: 'Lit et modifie config.json depuis Discord (valeurs simples uniquement : texte, nombre, oui/non).',
  usage: 'config list | config get <chemin> | config set <chemin> <valeur>',

  async execute(client, message, args) {
    const sub = (args[0] || 'list').toLowerCase();
    const cfg = client.config;

    if (sub === 'list') {
      const lignes = Object.entries(cfg).map(([k, v]) => kv(k, Array.isArray(v) ? `liste (${v.length})` : typeof v === 'object' && v ? `${Object.keys(v).length} clé(s)` : String(v), 18));
      return respond(message, ansiBlock([title('CONFIG'), ...lignes, `${A.gray}${client.prefix}config get <section> pour détailler, ex. traffic${A.reset}`]));
    }

    const chemin = args[1] || '';
    const cible = chercher(cfg, chemin);
    if (!cible) return sub === 'get' || sub === 'set' ? errorBox(message, chemin ? `Chemin inconnu : ${chemin} (config list pour voir les sections)` : 'Précise un chemin, ex. afk.cooldownSeconds') : usageError(client, message, this);

    if (sub === 'get') {
      const v = cible.valeur;
      if (v && typeof v === 'object') {
        const lignes = Object.entries(v).slice(0, 15).map(([k, x]) => kv(k, typeof x === 'object' && x ? JSON.stringify(x).slice(0, 40) : String(x).slice(0, 40), 22));
        return respond(message, ansiBlock([title(chemin), ...lignes]));
      }
      return respond(message, ansiBlock([kv(chemin, JSON.stringify(v), chemin.length + 1)]));
    }

    if (sub === 'set') {
      const texte = args.slice(2).join(' ');
      if (!texte) return usageError(client, message, this);
      const nouvelle = convertir(texte, cible.valeur);
      if (nouvelle === undefined) return errorBox(message, `Valeur refusée : « ${chemin} » attend ${typeof cible.valeur === 'object' ? 'une section (modifie une clé précise)' : typeof cible.valeur}.`);
      const ancienne = cible.valeur;
      cible.parent[cible.cle] = nouvelle;
      saveConfig(client);
      if (chemin === 'theme') setTheme(nouvelle);
      if (chemin === 'safeMode' || chemin.startsWith('traffic.')) apply(client);
      return respond(message, ansiBlock([`${A.green}✔ ${chemin} : ${JSON.stringify(ancienne)} → ${JSON.stringify(nouvelle)}${A.reset}`]), { deleteAfter: 8000 });
    }

    return usageError(client, message, this);
  }
};
