'use strict';

const { respond } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');
const { getJson } = require('../../utils/web');

module.exports = {
  name: 'spotify',
  aliases: ['sp', 'itunes'],
  description: 'Liens Spotify (recherche) + page Apple Music/iTunes du meilleur résultat.',
  usage: 'spotify <titre / artiste>',

  async execute(client, message, args) {
    const q = args.join(' ').trim();
    if (!q) return usageError(client, message, this);
    const spotify = `https://open.spotify.com/search/${encodeURIComponent(q)}`;
    try {
      const d = await getJson(`https://itunes.apple.com/search?term=${encodeURIComponent(q)}&entity=song&limit=1`);
      const t = (d.results || [])[0];
      if (!t) return respond(message, `🟢 Spotify : <${spotify}>\n*(aucun résultat Apple Music)*`);
      return respond(message, `🎵 **${t.artistName} — ${t.trackName}**\n🍎 ${t.trackViewUrl}\n🟢 Spotify : <${spotify}>`);
    } catch (err) {
      return errorBox(message, `iTunes indisponible : ${err.message}`);
    }
  }
};
