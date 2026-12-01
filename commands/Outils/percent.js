'use strict';

const { respond, ansiBlock, kv } = require('../../utils/helpers');
const { usageError } = require('../../utils/cmdutil');

const fmt = (n) => Number(n.toFixed(4)).toLocaleString('fr-FR');

module.exports = {
  name: 'percent',
  aliases: ['pct', 'pourcent'],
  description: 'Calculs de pourcentages : part, variation, application.',
  usage: 'percent <of|change|add|sub> <a> <b>',

  async execute(client, message, args) {
    const mode = (args[0] || '').toLowerCase();
    const a = parseFloat((args[1] || '').replace(',', '.'));
    const b = parseFloat((args[2] || '').replace(',', '.'));
    if (Number.isNaN(a) || Number.isNaN(b)) return usageError(client, message, this);

    switch (mode) {
      case 'of': return respond(message, ansiBlock([kv(`${fmt(a)} % de ${fmt(b)}`, fmt((a / 100) * b), 22)]));
      case 'change':
        if (a === 0) return usageError(client, message, this);
        return respond(message, ansiBlock([kv(`${fmt(a)} → ${fmt(b)}`, `${b >= a ? '+' : ''}${fmt(((b - a) / Math.abs(a)) * 100)} %`, 22)]));
      case 'add': return respond(message, ansiBlock([kv(`${fmt(a)} + ${fmt(b)} %`, fmt(a * (1 + b / 100)), 22)]));
      case 'sub': return respond(message, ansiBlock([kv(`${fmt(a)} - ${fmt(b)} %`, fmt(a * (1 - b / 100)), 22)]));
      default: return usageError(client, message, this);
    }
  }
};
