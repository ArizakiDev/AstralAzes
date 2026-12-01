'use strict';

const { respond } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');
const { getJson } = require('../../utils/web');

const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

module.exports = {
  name: 'music',
  aliases: ['musique', 'song'],
  description: 'Cherche un morceau (Deezer) et donne les liens + extrait de 30 s.',
  usage: 'music <titre / artiste>',

  async execute(client, message, args) {
    const q = args.join(' ').trim();
    if (!q) return usageError(client, message, this);
    try {
      const d = await getJson(`https://api.deezer.com/search?q=${encodeURIComponent(q)}&limit=3`);
      const res = d.data || [];
      if (!res.length) return errorBox(message, 'Aucun résultat.');
      const lignes = res.map((t, i) => `**${i + 1}.** ${t.artist.name} — ${t.title} (${mmss(t.duration)})\n<${t.link}>${i === 0 && t.preview ? `\n🎧 Extrait : ${t.preview}` : ''}`);
      const yt = `https://www.youtube.com/results?search_query=${encodeURIComponent(res[0].artist.name + ' ' + res[0].title)}`;
      return respond(message, `🎵 **Résultats pour « ${q} »**\n${lignes.join('\n')}\n▶️ YouTube : <${yt}>`);
    } catch (err) {
      return errorBox(message, `Deezer indisponible : ${err.message}`);
    }
  }
};
