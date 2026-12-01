'use strict';

const { respond, ansiBlock, A } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');

module.exports = {
  name: 'nick',
  aliases: ['setnick'],
  description: 'Change ton pseudo sur le serveur courant ("nick reset" pour le retirer).',
  usage: 'nick <pseudo> | nick reset',

  async execute(client, message, args) {
    if (!message.guild) return errorBox(message, 'À utiliser dans un serveur.');
    if (!args.length) return usageError(client, message, this);

    const moi = message.guild.members.me || message.guild.me || (await message.guild.members.fetch(client.user.id).catch(() => null));
    if (!moi) return errorBox(message, 'Impossible de récupérer ton profil de membre.');

    const pseudo = args[0].toLowerCase() === 'reset' ? null : args.join(' ').slice(0, 32);
    try {
      await moi.setNickname(pseudo);
      return respond(message, ansiBlock([`${A.green}✔ Pseudo ${pseudo ? `défini : ${pseudo}` : 'réinitialisé'}.${A.reset}`]), { deleteAfter: 4000 });
    } catch (err) {
      return errorBox(message, `Échec : ${err.message}`);
    }
  }
};
