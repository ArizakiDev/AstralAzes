'use strict';

const { respond } = require('../../utils/helpers');
const { usageError } = require('../../utils/cmdutil');

module.exports = {
  name: 'say',
  aliases: ['echo'],
  description: 'Remplace ta commande par le texte donné.',
  usage: 'say <texte>',

  async execute(client, message, args) {
    if (!args.length) return usageError(client, message, this);
    return respond(message, args.join(' '));
  }
};
