'use strict';

const { respond, ansiBlock, kv, title, moment } = require('../../utils/helpers');
const { errorBox } = require('../../utils/cmdutil');
const { parseUserId } = require('../../utils/helpers');

module.exports = {
  name: 'joined',
  aliases: ['seniority'],
  description: 'Dates d\'arrivée sur Discord et sur ce serveur pour un membre.',
  usage: 'joined [@mention/ID]',

  async execute(client, message, args) {
    if (!message.guild) return errorBox(message, 'Commande utilisable uniquement dans un serveur.');
    const id = parseUserId(args[0]) || (message.mentions.users.first() || {}).id || message.author.id;
    const member = message.guild.members.cache.get(id) || (await message.guild.members.fetch(id).catch(() => null));
    if (!member) return errorBox(message, 'Membre introuvable sur ce serveur.');

    const fmt = (d) => `${moment(d).format('DD/MM/YYYY')} (${moment(d).fromNow()})`;
    return respond(
      message,
      ansiBlock([
        title(member.user.tag),
        kv('Compte créé', fmt(member.user.createdAt), 14),
        kv('A rejoint', member.joinedAt ? fmt(member.joinedAt) : 'inconnu', 14),
        kv('Rôles', member.roles.cache.size - 1, 14)
      ])
    );
  }
};
