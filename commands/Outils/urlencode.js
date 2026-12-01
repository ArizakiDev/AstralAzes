'use strict';

const { respond, ansiBlock, kv } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');

module.exports = {
  name: 'urlencode',
  aliases: ['url'],
  description: 'Encode ou décode un texte au format URL.',
  usage: 'urlencode <encode|decode> <texte>',

  async execute(client, message, args) {
    const mode = (args.shift() || '').toLowerCase();
    const input = args.join(' ');
    if (!['encode', 'decode'].includes(mode) || !input) return usageError(client, message, this);
    try {
      const out = mode === 'encode' ? encodeURIComponent(input) : decodeURIComponent(input);
      return respond(message, ansiBlock([kv(mode === 'encode' ? 'Encodé' : 'Décodé', out, 8)]));
    } catch {
      return errorBox(message, 'Séquence URL invalide.');
    }
  }
};
