'use strict';

const { respond, ansiBlock, kv } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');

const TABLE = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];

function versRomain(n) {
  let r = '';
  for (const [v, s] of TABLE) while (n >= v) { r += s; n -= v; }
  return r;
}

function versNombre(s) {
  let n = 0;
  for (const [v, sym] of TABLE) while (s.startsWith(sym)) { n += v; s = s.slice(sym.length); }
  return s ? NaN : n;
}

module.exports = {
  name: 'roman',
  aliases: ['romain'],
  description: 'Convertit un nombre (1-3999) en chiffres romains, et inversement.',
  usage: 'roman <nombre|chiffres romains>',

  async execute(client, message, args) {
    const entree = (args[0] || '').toUpperCase();
    if (!entree) return usageError(client, message, this);
    if (/^\d+$/.test(entree)) {
      const n = parseInt(entree, 10);
      if (n < 1 || n > 3999) return errorBox(message, 'Le nombre doit être entre 1 et 3999.');
      return respond(message, ansiBlock([kv('Nombre', n, 8), kv('Romain', versRomain(n), 8)]));
    }
    const n = versNombre(entree);
    if (!/^[MDCLXVI]+$/.test(entree) || Number.isNaN(n) || versRomain(n) !== entree) return errorBox(message, 'Chiffres romains invalides.');
    return respond(message, ansiBlock([kv('Romain', entree, 8), kv('Nombre', n, 8)]));
  }
};
