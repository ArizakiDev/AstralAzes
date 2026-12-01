'use strict';

const { respond, ansiBlock, A, title, moment } = require('../../utils/helpers');
const { errorBox } = require('../../utils/cmdutil');

module.exports = {
  name: 'mentions',
  aliases: ['pings'],
  description: 'Affiche les dernières mentions reçues depuis le démarrage du script.',
  usage: 'mentions [nombre=10]',

  async execute(client, message, args) {
    const n = Math.min(Math.max(parseInt(args[0], 10) || 10, 1), 20);
    const liste = client.state.mentions.slice(0, n);
    if (!liste.length) return errorBox(message, 'Aucune mention reçue depuis le démarrage.');

    const lignes = [title(`${liste.length} DERNIÈRE(S) MENTION(S)`)];
    for (const m of liste) {
      lignes.push(`${A.gray}${moment(m.at).format('DD/MM HH:mm')} ${A.cyan}${m.authorTag} ${A.gray}(${m.where.slice(0, 30)})${A.reset}`);
      lignes.push(`  ${A.white}${m.content.replace(/```/g, "'''").slice(0, 80)}${A.reset}`);
    }
    return respond(message, ansiBlock(lignes));
  }
};
