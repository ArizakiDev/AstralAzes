'use strict';

const { respond, ansiBlock, A, title, kv } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');
const { dataStore } = require('../../utils/configstore');

const store = dataStore('snippets.json', {});

module.exports = {
  name: 'snippet',
  aliases: ['snip', 'tag'],
  description: 'Textes enregistrés rappelables par un nom (le message est remplacé par le texte).',
  usage: 'snippet <nom> | snippet add <nom> <texte> | snippet del <nom> | snippet list',

  async execute(client, message, args) {
    const sub = (args[0] || '').toLowerCase();
    const snippets = store.read();
    if (!sub) return usageError(client, message, this);

    if (sub === 'list') {
      const noms = Object.keys(snippets);
      return respond(message, ansiBlock([title('SNIPPETS'), ...(noms.length ? noms.map((n) => kv(n, snippets[n].slice(0, 50), 14)) : [`${A.gray}Aucun.${A.reset}`])]));
    }
    if (sub === 'add') {
      const nom = (args[1] || '').toLowerCase();
      const texte = args.slice(2).join(' ');
      if (!nom || !texte) return usageError(client, message, this);
      snippets[nom] = texte;
      store.write(snippets);
      return respond(message, ansiBlock([`${A.green}✔ Snippet « ${nom} » enregistré.${A.reset}`]), { deleteAfter: 4000 });
    }
    if (sub === 'del') {
      const nom = (args[1] || '').toLowerCase();
      if (!snippets[nom]) return errorBox(message, 'Snippet introuvable.');
      delete snippets[nom];
      store.write(snippets);
      return respond(message, ansiBlock([`${A.green}✔ Snippet supprimé.${A.reset}`]), { deleteAfter: 4000 });
    }
    if (!snippets[sub]) return errorBox(message, `Snippet « ${sub} » introuvable.`);
    return respond(message, snippets[sub]);
  }
};
