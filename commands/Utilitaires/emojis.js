'use strict';

const { respond } = require('../../utils/helpers');
const { errorBox } = require('../../utils/cmdutil');

module.exports = {
  name: 'emojis',
  description: 'Liste les emojis personnalisés du serveur.',
  usage: 'emojis',

  async execute(client, message) {
    if (!message.guild) return errorBox(message, 'À utiliser dans un serveur.');
    const liste = message.guild.emojis.cache;
    if (!liste.size) return errorBox(message, 'Ce serveur n\'a aucun emoji personnalisé.');

    let texte = `**${liste.size} emoji(s)**\n`;
    for (const e of liste.values()) {
      const piece = e.toString() + ' ';
      if (texte.length + piece.length > 1900) {
        texte += '...';
        break;
      }
      texte += piece;
    }
    return respond(message, texte);
  }
};
