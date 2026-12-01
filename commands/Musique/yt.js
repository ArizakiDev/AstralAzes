'use strict';

const { respond } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');
const { getText } = require('../../utils/web');

module.exports = {
  name: 'yt',
  aliases: ['youtube', 'ytsearch'],
  description: 'Cherche une vidéo YouTube et donne le lien du premier résultat.',
  usage: 'yt <recherche>',

  async execute(client, message, args) {
    const q = args.join(' ').trim();
    if (!q) return usageError(client, message, this);
    const recherche = `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
    try {
      const html = await getText(recherche, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36', 'Accept-Language': 'fr-FR,fr;q=0.9' } });
      const ids = [...new Set([...html.matchAll(/"videoId":"([\w-]{11})"/g)].map((m) => m[1]))].slice(0, 3);
      if (!ids.length) throw new Error('page illisible');
      return respond(message, `▶️ **${q}**\nhttps://www.youtube.com/watch?v=${ids[0]}\n${ids.slice(1).map((i) => `<https://www.youtube.com/watch?v=${i}>`).join('\n')}`);
    } catch (err) {
      return errorBox(message, `Lecture YouTube impossible (${err.message}). Recherche : ${recherche}`);
    }
  }
};
