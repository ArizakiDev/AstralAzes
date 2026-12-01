'use strict';

const { respond, ansiBlock, A } = require('../../utils/helpers');

module.exports = {
  name: 'stopspam',
  aliases: ['stop'],
  description: 'Interrompt immédiatement un spam en cours.',
  usage: 'stopspam',

  async execute(client, message) {
    const etat = client.state.spam;
    if (etat.active) {
      etat.stop = true;
      return respond(message, ansiBlock([`${A.yellow}Arrêt demandé...${A.reset}`]), { deleteAfter: 3000 });
    }
    return respond(message, ansiBlock([`${A.gray}Aucun envoi en cours.${A.reset}`]), { deleteAfter: 3000 });
  }
};
