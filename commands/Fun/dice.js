'use strict';

const { respond } = require('../../utils/helpers');

module.exports = {
  name: 'dice',
  aliases: ['de', 'roll'],
  description: 'Lance des dés (jusqu\'à 20 dés de 1000 faces).',
  usage: 'dice [faces=6] [nombre=1]',

  async execute(client, message, args) {
    const faces = Math.min(Math.max(parseInt(args[0], 10) || 6, 2), 1000);
    const nombre = Math.min(Math.max(parseInt(args[1], 10) || 1, 1), 20);
    const lancers = Array.from({ length: nombre }, () => 1 + Math.floor(Math.random() * faces));
    const total = lancers.reduce((a, b) => a + b, 0);
    return respond(message, `🎲 ${nombre}d${faces} : **${lancers.join(', ')}**${nombre > 1 ? ` (total ${total})` : ''}`);
  }
};
