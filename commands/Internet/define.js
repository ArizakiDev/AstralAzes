'use strict';

const { respond, ansiBlock, kv, title } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');

module.exports = {
  name: 'define',
  aliases: ['def'],
  description: 'Définition d\'un mot anglais (dictionaryapi.dev).',
  usage: 'define <mot>',

  async execute(client, message, args) {
    const word = args[0];
    if (!word || !/^[\p{L}'-]{1,40}$/u.test(word)) return usageError(client, message, this);
    try {
      const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`);
      if (res.status === 404) return errorBox(message, 'Mot introuvable.');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const [entry] = await res.json();
      const lines = [title(entry.word), kv('Phonétique', entry.phonetic || '-', 12)];
      for (const m of entry.meanings.slice(0, 3)) {
        const d = m.definitions[0];
        lines.push(kv(m.partOfSpeech, d.definition.slice(0, 160), 12));
        if (d.example) lines.push(kv('Exemple', d.example.slice(0, 120), 12));
      }
      return respond(message, ansiBlock(lines));
    } catch (err) {
      return errorBox(message, `Dictionnaire indisponible : ${err.message}`);
    }
  }
};
