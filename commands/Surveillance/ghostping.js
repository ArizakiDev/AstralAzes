'use strict';

const { respond, ansiBlock, A, title, moment } = require('../../utils/helpers');

module.exports = {
  name: 'ghostping',
  aliases: ['gp'],
  description: 'Liste les messages supprimés qui te mentionnaient (depuis le démarrage).',
  usage: 'ghostping [clear]',

  async execute(client, message, args) {
    const liste = client.state.ghostpings || [];
    if ((args[0] || '').toLowerCase() === 'clear') {
      client.state.ghostpings = [];
      return respond(message, ansiBlock([`${A.green}✔ Liste vidée.${A.reset}`]), { deleteAfter: 4000 });
    }
    if (!liste.length) return respond(message, ansiBlock([`${A.gray}Aucun ghost ping.${A.reset}`]), { deleteAfter: 6000 });
    return respond(
      message,
      ansiBlock([title('GHOST PINGS'), ...liste.slice(0, 8).map((g) => `${A.gray}${moment(g.at).format('HH:mm')} ${A.cyan}${g.authorTag} ${A.gray}(${g.where}) ${A.white}${g.content || '[vide]'}${A.reset}`)])
    );
  }
};
