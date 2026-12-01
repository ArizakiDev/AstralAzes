'use strict';

const { respond } = require('../../utils/helpers');

module.exports = {
  name: 'shrug',
  aliases: ['lenny'],
  description: 'Ajoute ¯\\_(ツ)_/¯ à ton message.',
  usage: 'shrug [texte]',

  async execute(client, message, args) {
    return respond(message, `${args.join(' ')} ¯\\_(ツ)_/¯`.trim());
  }
};
