'use strict';

const { respond, ansiBlock, kv, title } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');
const { getJson } = require('../../utils/web');

module.exports = {
  name: 'tv',
  aliases: ['serie', 'show'],
  description: 'Fiche d\'une série TV (TVMaze).',
  usage: 'tv <titre>',

  async execute(client, message, args) {
    const q = args.join(' ').trim();
    if (!q) return usageError(client, message, this);
    try {
      const s = await getJson(`https://api.tvmaze.com/singlesearch/shows?q=${encodeURIComponent(q)}`);
      const bloc = ansiBlock([
        title(s.name.slice(0, 40)),
        kv('Statut', s.status || '?', 10), kv('Début', s.premiered || '?', 10), kv('Note', (s.rating && s.rating.average) || '?', 10),
        kv('Genres', (s.genres || []).join(', ') || '?', 10), kv('Chaîne', (s.network && s.network.name) || (s.webChannel && s.webChannel.name) || '?', 10)
      ]);
      const resume = (s.summary || '').replace(/<[^>]+>/g, '');
      return respond(message, `${bloc}\n${resume.slice(0, 350)}${resume.length > 350 ? '…' : ''}\n<${s.url}>`);
    } catch (err) {
      return errorBox(message, `Série introuvable ou TVMaze indisponible (${err.message}).`);
    }
  }
};
