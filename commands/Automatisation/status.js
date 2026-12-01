'use strict';

const { respond, ansiBlock, A } = require('../../utils/helpers');
const { usageError } = require('../../utils/cmdutil');

const VALIDES = { online: 'online', idle: 'idle', dnd: 'dnd', invisible: 'invisible', afk: 'idle', occupe: 'dnd' };

module.exports = {
  name: 'status',
  aliases: ['presence'],
  description: 'Change ton statut de présence.',
  usage: 'status <online|idle|dnd|invisible>',

  async execute(client, message, args) {
    const valeur = VALIDES[(args[0] || '').toLowerCase()];
    if (!valeur) return usageError(client, message, this);
    client.user.setStatus(valeur);
    return respond(message, ansiBlock([`${A.green}✔ Statut : ${valeur}${A.reset}`]), { deleteAfter: 4000 });
  }
};
