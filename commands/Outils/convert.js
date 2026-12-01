'use strict';

const { respond, ansiBlock, kv, title } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');

// Unités linéaires : facteur vers l'unité de base de chaque famille
const LINEAR = {
  longueur: { m: 1, km: 1000, cm: 0.01, mm: 0.001, mi: 1609.344, ft: 0.3048, in: 0.0254, yd: 0.9144 },
  masse: { kg: 1, g: 0.001, mg: 1e-6, lb: 0.45359237, oz: 0.028349523125, t: 1000 },
  volume: { l: 1, ml: 0.001, gal: 3.785411784, cup: 0.2365882365 },
  donnees: { b: 1, kb: 1024, mb: 1024 ** 2, gb: 1024 ** 3, tb: 1024 ** 4 }
};

const TEMPS = ['c', 'f', 'k'];

function convertTemp(v, from, to) {
  const c = from === 'c' ? v : from === 'f' ? (v - 32) / 1.8 : v - 273.15;
  return to === 'c' ? c : to === 'f' ? c * 1.8 + 32 : c + 273.15;
}

module.exports = {
  name: 'convert',
  aliases: ['conv'],
  description: 'Convertit des unités (longueur, masse, volume, données, température).',
  usage: 'convert <valeur> <unité> <unité>  (ex: convert 10 km mi)',

  async execute(client, message, args) {
    const value = parseFloat((args[0] || '').replace(',', '.'));
    const from = (args[1] || '').toLowerCase();
    const to = (args[2] || '').toLowerCase();
    if (Number.isNaN(value) || !from || !to) return usageError(client, message, this);

    let result;
    if (TEMPS.includes(from) && TEMPS.includes(to)) {
      result = convertTemp(value, from, to);
    } else {
      const family = Object.values(LINEAR).find((f) => from in f && to in f);
      if (!family) return errorBox(message, 'Unités inconnues ou incompatibles.');
      result = (value * family[from]) / family[to];
    }
    const fmt = (n) => String(Math.round(n * 1e6) / 1e6);
    return respond(message, ansiBlock([title('Conversion'), kv('Résultat', `${fmt(value)} ${from} = ${fmt(result)} ${to}`, 10)]));
  }
};
