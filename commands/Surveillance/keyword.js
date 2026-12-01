'use strict';

const { respond, ansiBlock, A, title, moment } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');
const triggers = require('../../utils/triggers');

module.exports = {
  name: 'keyword',
  aliases: ['kw', 'motcle'],
  description: 'Surveille des mots-clés dans les messages des autres (console + webhook) et garde les 50 derniers résultats.',
  usage: 'keyword add <mot> | del <mot> | list | hits | clear',

  async execute(client, message, args) {
    const data = triggers.lire('keywords');
    const sub = (args[0] || 'list').toLowerCase();
    const mot = args.slice(1).join(' ').trim().toLowerCase();

    if (sub === 'add' || sub === 'del') {
      if (!mot) return usageError(client, message, this);
      data.words = sub === 'add' ? [...new Set([...data.words, mot])] : data.words.filter((w) => w !== mot);
      triggers.ecrire('keywords', data);
      return respond(message, ansiBlock([`${A.green}✔ Mot-clé « ${mot} » ${sub === 'add' ? 'ajouté' : 'retiré'}.${A.reset}`]), { deleteAfter: 5000 });
    }
    if (sub === 'clear') {
      client.state.keywordHits = [];
      return respond(message, ansiBlock([`${A.green}✔ Résultats vidés.${A.reset}`]), { deleteAfter: 4000 });
    }
    if (sub === 'hits') {
      const hits = client.state.keywordHits || [];
      if (!hits.length) return errorBox(message, 'Aucun résultat depuis le démarrage.');
      return respond(message, ansiBlock([title('MOTS-CLÉS DÉTECTÉS'), ...hits.slice(0, 8).map((h) => `${A.gray}${moment(h.at).format('HH:mm')} ${A.yellow}${h.word} ${A.cyan}${h.authorTag} ${A.gray}(${h.where}) ${A.white}${h.content.slice(0, 80)}${A.reset}`)]));
    }
    if (sub !== 'list') return usageError(client, message, this);
    return respond(message, ansiBlock([title('MOTS-CLÉS'), `${A.white}${data.words.join(', ') || 'aucun'}${A.reset}`]));
  }
};
