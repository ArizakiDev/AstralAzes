'use strict';

const { respond, ansiBlock, kv, title } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');

const UA = { 'User-Agent': 'SelfbotSuite/1.0 (usage personnel)' };

module.exports = {
  name: 'wiki',
  aliases: ['wikipedia'],
  description: 'Résumé d\'un article de Wikipédia (français).',
  usage: 'wiki <recherche>',

  async execute(client, message, args) {
    if (!args.length) return usageError(client, message, this);
    try {
      // 1) Recherche du titre exact
      const rech = await fetch(`https://fr.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(args.join(' '))}&limit=1&format=json`, { headers: UA });
      const [, titres] = await rech.json();
      if (!titres || !titres[0]) return errorBox(message, 'Aucun article trouvé.');

      // 2) Résumé de l'article
      const res = await fetch(`https://fr.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(titres[0])}`, { headers: UA });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const d = await res.json();

      const extrait = (d.extract || 'Pas de résumé.').replace(/```/g, "'''");
      const lien = d.content_urls && d.content_urls.desktop ? d.content_urls.desktop.page : '';
      return respond(message, ansiBlock([title(d.title), kv('Résumé', extrait.length > 650 ? extrait.slice(0, 650) + '...' : extrait, 8)]) + (lien ? `\n<${lien}>` : ''));
    } catch (err) {
      return errorBox(message, `Wikipédia indisponible : ${err.message}`);
    }
  }
};
