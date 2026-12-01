'use strict';

const { respond, ansiBlock, kv, title } = require('../../utils/helpers');
const { usageError } = require('../../utils/cmdutil');

module.exports = {
  name: 'count',
  aliases: ['wordcount'],
  description: 'Compte les caractères, mots et lignes d\'un texte.',
  usage: 'count <texte>',

  async execute(client, message, args) {
    if (!args.length) return usageError(client, message, this);
    // Reprend le texte brut pour conserver les retours à la ligne
    const brut = message.content.slice(client.prefix.length).replace(/^\s*\S+\s*/, '');
    const text = brut || args.join(' ');
    return respond(
      message,
      ansiBlock([
        title('Statistiques du texte'),
        kv('Caractères', text.length),
        kv('Sans espaces', text.replace(/\s/g, '').length),
        kv('Mots', text.split(/\s+/).filter(Boolean).length),
        kv('Lignes', text.split(/\r?\n/).length)
      ])
    );
  }
};
