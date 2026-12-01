'use strict';

const { respond } = require('../../utils/helpers');
const { usageError } = require('../../utils/cmdutil');

module.exports = {
  name: 'rate',
  aliases: ['note10'],
  description: 'Donne une note /10 (stable pour un même sujet) à ce que tu veux.',
  usage: 'rate <sujet>',

  async execute(client, message, args) {
    if (!args.length) return usageError(client, message, this);
    let hash = 0;
    for (const ch of args.join(' ').toLowerCase()) hash = (hash * 31 + ch.charCodeAt(0)) % 11;
    return respond(message, `⭐ **${args.join(' ')}** : ${hash}/10`);
  }
};
