'use strict';

const { respond } = require('../../utils/helpers');
const { errorBox } = require('../../utils/cmdutil');

module.exports = {
  name: 'servericon',
  aliases: ['sicon'],
  description: 'Icône et bannière du serveur en haute résolution.',
  usage: 'servericon',

  async execute(client, message) {
    if (!message.guild) return errorBox(message, 'À utiliser dans un serveur.');
    const icone = message.guild.iconURL({ dynamic: true, size: 4096, format: 'png' });
    const banniere = message.guild.bannerURL({ size: 4096, format: 'png' });
    if (!icone && !banniere) return errorBox(message, 'Ce serveur n\'a ni icône ni bannière.');
    let texte = `**${message.guild.name}**`;
    if (icone) texte += `\n${icone}`;
    if (banniere) texte += `\n${banniere}`;
    return respond(message, texte);
  }
};
