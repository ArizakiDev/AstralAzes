'use strict';

const { respond } = require('../../utils/helpers');
const { usageError } = require('../../utils/cmdutil');

module.exports = {
  name: 'soundcloud',
  aliases: ['scl'],
  description: 'Lien de recherche SoundCloud.',
  usage: 'soundcloud <recherche>',

  async execute(client, message, args) {
    const q = args.join(' ').trim();
    if (!q) return usageError(client, message, this);
    return respond(message, `🟠 SoundCloud : https://soundcloud.com/search?q=${encodeURIComponent(q)}`);
  }
};
