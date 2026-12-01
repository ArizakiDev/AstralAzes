'use strict';

const { respond } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');
const { getJson } = require('../../utils/web');

module.exports = {
  name: 'lyrics',
  aliases: ['paroles'],
  description: 'Paroles d\'un morceau (lyrics.ovh).',
  usage: 'lyrics <artiste> | <titre>',

  async execute(client, message, args) {
    const [artiste, titre] = args.join(' ').split('|').map((s) => (s || '').trim());
    if (!artiste || !titre) return usageError(client, message, this);
    try {
      const d = await getJson(`https://api.lyrics.ovh/v1/${encodeURIComponent(artiste)}/${encodeURIComponent(titre)}`);
      if (!d.lyrics) return errorBox(message, 'Paroles introuvables.');
      const paroles = d.lyrics.replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').trim();
      return respond(message, `🎤 **${artiste} — ${titre}**\n${paroles.slice(0, 1800)}${paroles.length > 1800 ? '\n…' : ''}`);
    } catch (err) {
      return errorBox(message, `Paroles introuvables ou service indisponible (${err.message}).`);
    }
  }
};
