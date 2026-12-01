'use strict';

const { respond, ansiBlock, kv, title } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');
const { getJson } = require('../../utils/web');

module.exports = {
  name: 'anime',
  aliases: ['mal'],
  description: 'Fiche d\'un animé (Jikan / MyAnimeList).',
  usage: 'anime <titre>',

  async execute(client, message, args) {
    const q = args.join(' ').trim();
    if (!q) return usageError(client, message, this);
    try {
      const d = await getJson(`https://api.jikan.moe/v4/anime?q=${encodeURIComponent(q)}&limit=1&sfw=true`);
      const a = d.data && d.data[0];
      if (!a) return errorBox(message, 'Animé introuvable.');
      const bloc = ansiBlock([
        title(a.title.slice(0, 40)),
        kv('Type', a.type || '?', 10), kv('Épisodes', a.episodes || '?', 10), kv('Statut', a.status || '?', 10),
        kv('Note', a.score || '?', 10), kv('Année', a.year || '?', 10), kv('Genres', (a.genres || []).map((g) => g.name).join(', ') || '?', 10)
      ]);
      return respond(message, `${bloc}\n${(a.synopsis || '').slice(0, 350)}${(a.synopsis || '').length > 350 ? '…' : ''}\n<${a.url}>`);
    } catch (err) {
      return errorBox(message, `Jikan indisponible : ${err.message}`);
    }
  }
};
