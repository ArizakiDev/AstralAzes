'use strict';

const { respond, ansiBlock, kv, title } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');

module.exports = {
  name: 'translate',
  aliases: ['tr'],
  description: 'Traduit un texte (service public MyMemory). Le texte est envoyé à ce service.',
  usage: 'translate <langue source> <langue cible> <texte>  (ex: translate en fr hello)',

  async execute(client, message, args) {
    const [from, to] = args;
    const text = args.slice(2).join(' ');
    if (!/^[a-z]{2}$/i.test(from || '') || !/^[a-z]{2}$/i.test(to || '') || !text) return usageError(client, message, this);
    try {
      const res = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(text.slice(0, 450))}&langpair=${from}|${to}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const out = data.responseData && data.responseData.translatedText;
      if (!out) throw new Error('réponse vide');
      return respond(message, ansiBlock([title(`${from.toUpperCase()} -> ${to.toUpperCase()}`), kv('Original', text.slice(0, 200), 10), kv('Traduction', out.slice(0, 400), 10)]));
    } catch (err) {
      return errorBox(message, `Traduction indisponible : ${err.message}`);
    }
  }
};
