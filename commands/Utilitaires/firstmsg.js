'use strict';

const { respond } = require('../../utils/helpers');
const { errorBox } = require('../../utils/cmdutil');

module.exports = {
  name: 'firstmsg',
  aliases: ['first'],
  description: 'Lien vers le tout premier message du salon.',
  usage: 'firstmsg',

  async execute(client, message) {
    const lot = await message.channel.messages.fetch({ after: '0', limit: 1 }).catch(() => null);
    const premier = lot && lot.first();
    if (!premier) return errorBox(message, 'Impossible de récupérer le premier message.');
    return respond(message, `📌 Premier message du salon : ${premier.url}`);
  }
};
