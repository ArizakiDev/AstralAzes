'use strict';

const { respond, ansiBlock, A } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');

module.exports = {
  sensitive: true,
  name: 'setbio',
  aliases: ['bio', 'aboutme'],
  description: 'Change ta bio (« À propos de moi », 190 caractères max) ou la vide avec "reset".',
  usage: 'setbio <texte | reset>',

  async execute(client, message, args) {
    const texte = args.join(' ').trim();
    if (!texte) return usageError(client, message, this);
    const bio = texte.toLowerCase() === 'reset' ? null : texte.slice(0, 190);
    try {
      await client.governor.schedule('edit', () => client.user.setAboutMe(bio));
      return respond(message, ansiBlock([`${A.green}✔ Bio ${bio ? 'mise à jour' : 'vidée'}.${A.reset}`]), { deleteAfter: 5000 });
    } catch (err) {
      return errorBox(message, `Échec : ${err.message}`);
    }
  }
};
