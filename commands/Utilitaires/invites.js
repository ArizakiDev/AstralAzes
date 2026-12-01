'use strict';

const { respond, ansiBlock, A, kv, title } = require('../../utils/helpers');
const { errorBox } = require('../../utils/cmdutil');

module.exports = {
  name: 'invites',
  aliases: ['invitations'],
  description: 'Liste les invitations actives du serveur (permission « Gérer le serveur » requise).',
  usage: 'invites',

  async execute(client, message) {
    const g = message.guild;
    if (!g) return errorBox(message, 'À utiliser dans un serveur.');
    try {
      const invites = await client.governor.schedule('read', () => g.invites.fetch());
      if (!invites.size) return respond(message, ansiBlock([`${A.gray}Aucune invitation active.${A.reset}`]), { deleteAfter: 6000 });
      const top = [...invites.values()].sort((a, b) => (b.uses || 0) - (a.uses || 0)).slice(0, 10);
      return respond(message, ansiBlock([title(`INVITATIONS (${invites.size})`), ...top.map((i) => kv(i.code, `${i.uses || 0} util. · ${i.inviter ? i.inviter.username : '?'}`, 12))]));
    } catch (err) {
      return errorBox(message, `Impossible de lire les invitations : ${err.message}`);
    }
  }
};
