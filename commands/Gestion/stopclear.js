'use strict';

const { respond, ansiBlock, A } = require('../../utils/helpers');

module.exports = {
  name: 'stopclear',
  description: 'Interrompt un clearall en cours.',
  usage: 'stopclear',

  async execute(client, message) {
    const etat = client.state.clear;
    if (etat && etat.active) {
      etat.stop = true;
      return respond(message, ansiBlock([`${A.yellow}Arrêt demandé...${A.reset}`]), { deleteAfter: 3000 });
    }
    return respond(message, ansiBlock([`${A.gray}Aucun nettoyage en cours.${A.reset}`]), { deleteAfter: 3000 });
  }
};
