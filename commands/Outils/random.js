'use strict';

const { respond, ansiBlock, kv } = require('../../utils/helpers');
const { usageError } = require('../../utils/cmdutil');

module.exports = {
  name: 'random',
  aliases: ['rand', 'rnd'],
  description: 'Nombre(s) aléatoire(s) entre deux bornes.',
  usage: 'random [min=1] [max=100] [quantité=1]',

  async execute(client, message, args) {
    const min = args[0] !== undefined ? parseInt(args[0], 10) : 1;
    const max = args[1] !== undefined ? parseInt(args[1], 10) : 100;
    const qte = Math.min(args[2] !== undefined ? parseInt(args[2], 10) : 1, 50);
    if ([min, max, qte].some(Number.isNaN) || min > max || qte < 1) return usageError(client, message, this);
    const tirage = Array.from({ length: qte }, () => Math.floor(Math.random() * (max - min + 1)) + min);
    return respond(message, ansiBlock([kv('Plage', `${min} – ${max}`, 8), kv('Résultat', tirage.join(', '), 8)]));
  }
};
