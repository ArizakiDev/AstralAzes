'use strict';

const { respond, ansiBlock, A } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');

module.exports = {
  sensitive: true,
  name: 'pronouns',
  aliases: ['pronoms'],
  description: 'Change tes pronoms de profil (40 caractères max) ou les vide avec "reset".',
  usage: 'pronouns <texte | reset>',

  async execute(client, message, args) {
    const texte = args.join(' ').trim();
    if (!texte) return usageError(client, message, this);
    const valeur = texte.toLowerCase() === 'reset' ? '' : texte.slice(0, 40);
    try {
      await client.governor.schedule('edit', () => client.user.setPronouns(valeur));
      return respond(message, ansiBlock([`${A.green}✔ Pronoms ${valeur ? 'mis à jour' : 'vidés'}.${A.reset}`]), { deleteAfter: 5000 });
    } catch (err) {
      return errorBox(message, `Échec : ${err.message}`);
    }
  }
};
