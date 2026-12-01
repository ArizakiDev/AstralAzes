'use strict';

const { respond } = require('../../utils/helpers');

module.exports = {
  name: 'coinflip',
  aliases: ['pf', 'pileouface'],
  description: 'Pile ou face.',
  usage: 'coinflip',

  async execute(client, message) {
    return respond(message, `🪙 **${Math.random() < 0.5 ? 'Pile' : 'Face'}** !`);
  }
};
