'use strict';

const { respond, ansiBlock, kv, title, moment } = require('../../utils/helpers');
const { errorBox, usageError } = require('../../utils/cmdutil');

module.exports = {
  name: 'roleinfo',
  aliases: ['ri'],
  description: 'Infos sur un rôle (mention, ID ou nom).',
  usage: 'roleinfo <@rôle/ID/nom>',

  async execute(client, message, args) {
    if (!message.guild) return errorBox(message, 'À utiliser dans un serveur.');
    if (!args.length) return usageError(client, message, this);

    const recherche = args.join(' ').toLowerCase();
    const role =
      message.mentions.roles.first() ||
      message.guild.roles.cache.get(args[0]) ||
      message.guild.roles.cache.find((r) => r.name.toLowerCase() === recherche);
    if (!role) return errorBox(message, 'Rôle introuvable.');

    return respond(
      message,
      ansiBlock([
        title(`ROLEINFO - ${role.name}`),
        kv('ID', role.id),
        kv('Couleur', role.hexColor),
        kv('Position', role.position),
        kv('Membres', role.members.size),
        kv('Affiché à part', role.hoist ? 'oui' : 'non'),
        kv('Mentionnable', role.mentionable ? 'oui' : 'non'),
        kv('Géré (bot)', role.managed ? 'oui' : 'non'),
        kv('Permissions', role.permissions.toArray().length),
        kv('Création', moment(role.createdTimestamp).format('DD/MM/YYYY HH:mm'))
      ])
    );
  }
};
