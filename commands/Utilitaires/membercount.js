'use strict';

const { respond, ansiBlock, kv, title } = require('../../utils/helpers');
const { errorBox } = require('../../utils/cmdutil');

module.exports = {
  name: 'membercount',
  aliases: ['mc'],
  description: 'Nombre de membres du serveur.',
  usage: 'membercount',

  async execute(client, message) {
    if (!message.guild) return errorBox(message, 'À utiliser dans un serveur.');
    const g = message.guild;
    const bots = g.members.cache.filter((m) => m.user.bot).size;
    return respond(message, ansiBlock([title(g.name), kv('Membres', g.memberCount), kv('Bots (cache)', bots)]));
  }
};
