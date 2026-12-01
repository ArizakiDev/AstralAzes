'use strict';

const { respond, ansiBlock, A, kv, title, log } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');

module.exports = {
  sensitive: true,
  name: 'guilddelete',
  aliases: ['deleteguild', 'supprimerserveur'],
  description: 'Supprime DÉFINITIVEMENT un serveur que tu possèdes (ID obligatoire + "confirm").',
  usage: 'guilddelete <id> [confirm]',

  async execute(client, message, args) {
    const id = (args[0] || '').trim();
    if (!/^\d{15,25}$/.test(id)) return usageError(client, message, this);
    const g = client.guilds.cache.get(id);
    if (!g) return errorBox(message, 'Serveur inconnu.');
    if (g.ownerId !== client.user.id) return errorBox(message, `Tu n'es pas propriétaire de « ${g.name} ». (guildleave pour le quitter)`);

    if ((args[1] || '').toLowerCase() !== 'confirm') {
      return respond(message, ansiBlock([title('SUPPRESSION - CONFIRMATION'), kv('Serveur', g.name), kv('Membres', g.memberCount), `${A.red}Irréversible. Relance : ${client.prefix}guilddelete ${id} confirm${A.reset}`]));
    }
    try {
      await client.governor.schedule('delete', () => g.delete());
      log.success(`guilddelete : ${g.name} supprimé.`);
      return respond(message, ansiBlock([`${A.green}✔ Serveur « ${g.name} » supprimé.${A.reset}`]), { deleteAfter: 8000 });
    } catch (err) {
      return errorBox(message, `Suppression impossible : ${err.message}`);
    }
  }
};
