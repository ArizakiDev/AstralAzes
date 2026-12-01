'use strict';

const { respond, ansiBlock, kv, title } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');

module.exports = {
  name: 'inviteinfo',
  aliases: ['invite'],
  description: 'Infos publiques sur une invitation (sans la rejoindre).',
  usage: 'inviteinfo <code ou lien discord.gg/...>',

  async execute(client, message, args) {
    if (!args[0]) return usageError(client, message, this);
    const code = args[0].replace(/^(https?:\/\/)?(www\.)?(discord\.gg|discord(app)?\.com\/invite)\//i, '').split(/[/?#]/)[0];

    try {
      const inv = await client.fetchInvite(code);
      return respond(
        message,
        ansiBlock([
          title('INVITATION'),
          kv('Code', inv.code),
          kv('Serveur', inv.guild ? `${inv.guild.name} (${inv.guild.id})` : 'inconnu'),
          kv('Salon', inv.channel ? inv.channel.name : 'inconnu'),
          kv('Membres', inv.memberCount ?? 'inconnu'),
          kv('En ligne', inv.presenceCount ?? 'inconnu'),
          kv('Créée par', inv.inviter ? inv.inviter.tag : 'inconnu')
        ])
      );
    } catch {
      return errorBox(message, 'Invitation invalide ou expirée.');
    }
  }
};
