'use strict';

const { respond, ansiBlock, A } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');

module.exports = {
  sensitive: true,
  name: 'displayname',
  aliases: ['globalname', 'dn'],
  description: 'Change ton nom d\'affichage global (32 caractères max) ou le retire avec "reset".',
  usage: 'displayname <texte | reset>',

  async execute(client, message, args) {
    const texte = args.join(' ').trim();
    if (!texte) return usageError(client, message, this);
    const valeur = texte.toLowerCase() === 'reset' ? '' : texte.slice(0, 32);
    try {
      await client.governor.schedule('edit', () => client.user.setGlobalName(valeur));
      return respond(message, ansiBlock([`${A.green}✔ Nom d'affichage ${valeur ? 'mis à jour' : 'retiré'}.${A.reset}`]), { deleteAfter: 5000 });
    } catch (err) {
      return errorBox(message, `Échec : ${err.message}`);
    }
  }
};
