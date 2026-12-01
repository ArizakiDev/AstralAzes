'use strict';

const { respond, ansiBlock, A } = require('../../utils/helpers');

module.exports = {
  name: 'snipeclear',
  aliases: ['sc'],
  description: 'Vide le cache snipe/editsnipe (salon courant, ou "all" pour tout).',
  usage: 'snipeclear [all]',

  async execute(client, message, args) {
    if ((args[0] || '').toLowerCase() === 'all') {
      client.state.snipes.clear();
      client.state.editSnipes.clear();
      return respond(message, ansiBlock([`${A.green}✔ Tous les caches snipe vidés.${A.reset}`]), { deleteAfter: 4000 });
    }
    client.state.snipes.delete(message.channel.id);
    client.state.editSnipes.delete(message.channel.id);
    return respond(message, ansiBlock([`${A.green}✔ Cache du salon vidé.${A.reset}`]), { deleteAfter: 4000 });
  }
};
