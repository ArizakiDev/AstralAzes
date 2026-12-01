'use strict';

const { sleep, respond } = require('../../utils/helpers');
const { usageError } = require('../../utils/cmdutil');

module.exports = {
  name: 'typing',
  description: 'Affiche "en train d\'écrire..." pendant N secondes (max 60).',
  usage: 'typing <secondes>',

  async execute(client, message, args) {
    const secondes = Math.min(parseInt(args[0], 10), 60);
    if (!secondes || secondes < 1) return usageError(client, message, this);
    await message.delete().catch(() => {});
    const fin = Date.now() + secondes * 1000;
    while (Date.now() < fin) {
      await message.channel.sendTyping().catch(() => {});
      await sleep(Math.min(8000, fin - Date.now())); // l'indicateur dure ~10 s
    }
  }
};
