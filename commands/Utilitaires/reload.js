'use strict';

const { respond, ansiBlock, A } = require('../../utils/helpers');

module.exports = {
  name: 'reload',
  description: 'Recharge toutes les commandes à chaud (sans redémarrer).',
  usage: 'reload',

  async execute(client, message) {
    const n = client.reloadCommands();
    return respond(message, ansiBlock([`${A.green}✔ ${n} commande(s) rechargée(s).${A.reset}`]), { deleteAfter: 4000 });
  }
};
