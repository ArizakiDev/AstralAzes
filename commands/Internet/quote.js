'use strict';

const { respond } = require('../../utils/helpers');
const { errorBox } = require('../../utils/cmdutil');
const { getJson } = require('../../utils/web');

module.exports = {
  name: 'quote',
  aliases: ['citation'],
  description: 'Une citation au hasard (zenquotes.io).',
  usage: 'quote',

  async execute(client, message) {
    try {
      const [q] = await getJson('https://zenquotes.io/api/random');
      if (!q || !q.q) throw new Error('réponse vide');
      return respond(message, `> *${q.q}*\n> — **${q.a}**`);
    } catch (err) {
      return errorBox(message, `Citation indisponible : ${err.message}`);
    }
  }
};
