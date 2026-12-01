'use strict';

const { respond, ansiBlock, A, kv, title, parseUserId } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');
const triggers = require('../../utils/triggers');

module.exports = {
  name: 'watch',
  aliases: ['surveiller'],
  description: 'Te prévient (console + webhook) quand un utilisateur suivi change de statut (en ligne, absent, hors ligne...). Fonctionne pour tes amis et les membres visibles.',
  usage: 'watch add <@user|id> | del <@user|id> | list',

  async execute(client, message, args) {
    const data = triggers.lire('watch');
    const sub = (args[0] || 'list').toLowerCase();

    if (sub === 'add' || sub === 'del') {
      const id = parseUserId(args[1]) || (message.mentions.users.first() || {}).id;
      if (!id) return usageError(client, message, this);
      data.ids = sub === 'add' ? [...new Set([...data.ids, id])] : data.ids.filter((x) => x !== id);
      triggers.ecrire('watch', data);
      return respond(message, ansiBlock([`${A.green}✔ ${sub === 'add' ? 'Suivi activé' : 'Suivi retiré'} pour ${id}.${A.reset}`]), { deleteAfter: 5000 });
    }
    if (sub !== 'list') return usageError(client, message, this);
    if (!data.ids.length) return errorBox(message, 'Aucun utilisateur suivi (watch add <@user>).');
    const lignes = data.ids.map((id) => {
      const u = client.users.cache.get(id);
      return kv(u ? u.tag : id, u ? id : '(inconnu du cache)', 24);
    });
    return respond(message, ansiBlock([title('SURVEILLANCE DE PRÉSENCE'), ...lignes]));
  }
};
