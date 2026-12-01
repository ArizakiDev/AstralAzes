'use strict';

const { CustomStatus } = require('discord.js-selfbot-v13');
const { respond, ansiBlock, A } = require('../../utils/helpers');
const { usageError } = require('../../utils/cmdutil');

module.exports = {
  name: 'customstatus',
  aliases: ['cs'],
  description: 'Définit ton statut personnalisé ("customstatus off" pour le retirer). Remplace la RPC active.',
  usage: 'customstatus <texte> | customstatus off',

  async execute(client, message, args) {
    if (!args.length) return usageError(client, message, this);

    if (args[0].toLowerCase() === 'off') {
      client.user.setPresence({ activities: [] });
      return respond(message, ansiBlock([`${A.green}✔ Statut personnalisé retiré.${A.reset}`]), { deleteAfter: 4000 });
    }

    const statut = new CustomStatus(client).setState(args.join(' ').slice(0, 128));
    client.user.setPresence({ activities: [statut] });
    return respond(message, ansiBlock([`${A.green}✔ Statut personnalisé défini.${A.reset}`]), { deleteAfter: 4000 });
  }
};
