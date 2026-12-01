'use strict';

const { respond, ansiBlock, A } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');
const { imageFrom } = require('../../utils/web');

module.exports = {
  sensitive: true,
  name: 'setbanner',
  aliases: ['bannerset'],
  description: 'Change ta bannière de profil (URL, pièce jointe) ou la retire avec "reset". Nitro requis.',
  usage: 'setbanner <url | pièce jointe | reset>',

  async execute(client, message, args) {
    const reset = (args[0] || '').toLowerCase() === 'reset';
    const src = reset ? null : imageFrom(message, args);
    if (!reset && !src) return usageError(client, message, this);
    try {
      await client.governor.schedule('edit', () => client.user.setBanner(src));
      return respond(message, ansiBlock([`${A.green}✔ Bannière ${reset ? 'retirée' : 'mise à jour'}.${A.reset}`]), { deleteAfter: 5000 });
    } catch (err) {
      return errorBox(message, `Échec (Nitro requis ?) : ${err.message}`);
    }
  }
};
