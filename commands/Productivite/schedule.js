'use strict';

const { respond, ansiBlock, A, kv, title } = require('../../utils/helpers');
const { usageError, errorBox, parseDuration } = require('../../utils/cmdutil');

module.exports = {
  name: 'schedule',
  aliases: ['planifier', 'later'],
  description: 'Envoie un message dans ce salon après un délai (en mémoire : perdu au redémarrage).',
  usage: 'schedule <délai ex: 1h30m> <message> | schedule list | schedule cancel <id>',

  async execute(client, message, args) {
    const planifies = (client.state.scheduled = client.state.scheduled || new Map());
    const sub = (args[0] || '').toLowerCase();

    if (sub === 'list') {
      const lignes = [...planifies.entries()].map(([id, p]) => kv(`#${id}`, `${new Date(p.at).toLocaleTimeString('fr-FR')} : ${p.text.slice(0, 40)}`, 5));
      return respond(message, ansiBlock([title('MESSAGES PLANIFIÉS'), ...(lignes.length ? lignes : [`${A.gray}Aucun.${A.reset}`])]));
    }
    if (sub === 'cancel') {
      const p = planifies.get(parseInt(args[1], 10));
      if (!p) return errorBox(message, 'Planification introuvable.');
      clearTimeout(p.timer);
      planifies.delete(parseInt(args[1], 10));
      return respond(message, ansiBlock([`${A.green}✔ Annulé.${A.reset}`]), { deleteAfter: 4000 });
    }

    const delai = parseDuration(args[0] || '');
    const texte = args.slice(1).join(' ').trim();
    if (!delai || !texte) return usageError(client, message, this);
    if (delai > 24 * 3600 * 1000) return errorBox(message, 'Délai maximal : 24 h.');

    const id = (client.state.scheduleSeq = (client.state.scheduleSeq || 0) + 1);
    const canal = message.channel;
    const timer = setTimeout(() => {
      planifies.delete(id);
      client.governor.schedule('send', () => canal.send(texte)).catch(() => {});
    }, delai);
    planifies.set(id, { timer, text: texte, at: Date.now() + delai });
    return respond(message, ansiBlock([`${A.green}✔ Message #${id} planifié dans ${args[0]}.${A.reset}`]), { deleteAfter: 5000 });
  }
};
