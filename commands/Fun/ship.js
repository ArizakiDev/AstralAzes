'use strict';

const { respond } = require('../../utils/helpers');
const { usageError } = require('../../utils/cmdutil');

module.exports = {
  name: 'ship',
  description: 'Compatibilité (déterministe) entre deux noms ou mentions.',
  usage: 'ship <nom1> <nom2>',

  async execute(client, message, args) {
    if (args.length < 2) return usageError(client, message, this);
    // Score stable : même paire => même résultat, quel que soit l'ordre
    const cle = [args[0], args[1]].map((s) => s.toLowerCase()).sort().join('|');
    let hash = 0;
    for (const ch of cle) hash = (hash * 31 + ch.charCodeAt(0)) % 101;
    const barre = '█'.repeat(Math.round(hash / 10)).padEnd(10, '░');
    return respond(message, `💘 **${args[0]}** x **${args[1]}**\n\`${barre}\` ${hash}%`);
  }
};
