'use strict';

const { respond } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');
const { getJson } = require('../../utils/web');

module.exports = {
  name: 'artist',
  aliases: ['artiste'],
  description: 'Fiche d\'un artiste (Deezer) : fans, albums et ses titres les plus écoutés.',
  usage: 'artist <nom>',

  async execute(client, message, args) {
    const q = args.join(' ').trim();
    if (!q) return usageError(client, message, this);
    try {
      const rech = await getJson(`https://api.deezer.com/search/artist?q=${encodeURIComponent(q)}&limit=1`);
      const a = (rech.data || [])[0];
      if (!a) return errorBox(message, 'Artiste introuvable.');
      const top = await getJson(`https://api.deezer.com/artist/${a.id}/top?limit=5`);
      const titres = (top.data || []).map((t, i) => `${i + 1}. ${t.title} — <${t.link}>`).join('\n');
      return respond(message, `🎤 **${a.name}** · ${a.nb_fan.toLocaleString('fr-FR')} fans · ${a.nb_album} albums\n<${a.link}>\n${titres}`);
    } catch (err) {
      return errorBox(message, `Deezer indisponible : ${err.message}`);
    }
  }
};
