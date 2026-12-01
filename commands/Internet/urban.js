'use strict';

const { respond } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');
const { getJson } = require('../../utils/web');

module.exports = {
  name: 'urban',
  aliases: ['ud'],
  description: 'Définition argotique (Urban Dictionary).',
  usage: 'urban <mot>',

  async execute(client, message, args) {
    const q = args.join(' ').trim();
    if (!q) return usageError(client, message, this);
    try {
      const d = await getJson(`https://api.urbandictionary.com/v0/define?term=${encodeURIComponent(q)}`);
      const e = d.list && d.list[0];
      if (!e) return errorBox(message, 'Aucune définition.');
      const nettoie = (t) => t.replace(/[\[\]]/g, '').replace(/\r/g, '');
      return respond(message, `📖 **${e.word}** (👍 ${e.thumbs_up} / 👎 ${e.thumbs_down})\n${nettoie(e.definition).slice(0, 900)}\n*${nettoie(e.example).slice(0, 300)}*`);
    } catch (err) {
      return errorBox(message, `Urban Dictionary indisponible : ${err.message}`);
    }
  }
};
