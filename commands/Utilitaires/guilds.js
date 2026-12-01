'use strict';

const { respond, ansiBlock, A, title } = require('../../utils/helpers');

module.exports = {
  name: 'guilds',
  aliases: ['servers'],
  description: 'Liste tes serveurs (nom, membres).',
  usage: 'guilds',

  async execute(client, message) {
    const liste = [...client.guilds.cache.values()].sort((a, b) => b.memberCount - a.memberCount);
    const lignes = [title(`${liste.length} SERVEUR(S)`)];
    for (const g of liste.slice(0, 25)) lignes.push(`${A.white}${g.name.slice(0, 28).padEnd(28)} ${A.gray}${g.memberCount} membres${A.reset}`);
    if (liste.length > 25) lignes.push(`${A.gray}... et ${liste.length - 25} autre(s)${A.reset}`);
    return respond(message, ansiBlock(lignes));
  }
};
