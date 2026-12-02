'use strict';

const { respond, ansiBlock, A, title } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');
const { dataStore } = require('../../utils/configstore');

const store = dataStore('bookmarks.json', []);

const ligne = (b) => `${A.gray}#${String(b.id).padEnd(3)} ${A.white}${b.url.slice(0, 55)}${b.tags.length ? A.cyan + ' [' + b.tags.join(', ') + ']' : ''}${A.reset}`;

module.exports = {
  name: 'bookmark',
  aliases: ['bm', 'favori', 'lien'],
  description: 'Marque-pages avec étiquettes (data/bookmarks.json).',
  usage: 'bookmark add <url> [étiquettes...] | list [étiquette] | search <mot> | del <id>',

  async execute(client, message, args) {
    const liste = store.read();
    const sub = (args[0] || 'list').toLowerCase();

    if (sub === 'add') {
      let url;
      try {
        url = new URL(args[1]);
      } catch {
        return usageError(client, message, this);
      }
      if (!/^https?:$/.test(url.protocol)) return errorBox(message, 'Seuls les liens http(s) sont acceptés.');
      const id = liste.length ? Math.max(...liste.map((b) => b.id)) + 1 : 1;
      liste.push({ id, url: url.href, tags: args.slice(2).map((t) => t.toLowerCase().replace(/^#/, '')), addedAt: Date.now() });
      store.write(liste);
      return respond(message, ansiBlock([`${A.green}✔ Lien #${id} enregistré.${A.reset}`]), { deleteAfter: 4000 });
    }
    if (sub === 'del') {
      const b = liste.find((x) => x.id === parseInt(args[1], 10));
      if (!b) return errorBox(message, 'Lien introuvable.');
      store.write(liste.filter((x) => x !== b));
      return respond(message, ansiBlock([`${A.green}✔ Lien #${b.id} supprimé.${A.reset}`]), { deleteAfter: 4000 });
    }

    let resultats = liste;
    if (sub === 'search') {
      const mot = args.slice(1).join(' ').toLowerCase();
      if (!mot) return usageError(client, message, this);
      resultats = liste.filter((b) => b.url.toLowerCase().includes(mot) || b.tags.some((t) => t.includes(mot)));
    } else if (sub === 'list' && args[1]) {
      const tag = args[1].toLowerCase().replace(/^#/, '');
      resultats = liste.filter((b) => b.tags.includes(tag));
    } else if (sub !== 'list') return usageError(client, message, this);

    if (!resultats.length) return errorBox(message, 'Aucun lien.');
    return respond(message, ansiBlock([title(`MARQUE-PAGES (${resultats.length})`), ...resultats.slice(-15).map(ligne)]));
  }
};
