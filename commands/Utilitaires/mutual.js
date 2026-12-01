'use strict';

const { respond, ansiBlock, A, kv, title, parseUserId } = require('../../utils/helpers');
const { usageError, errorBox, getUser } = require('../../utils/cmdutil');

module.exports = {
  name: 'mutual',
  aliases: ['communs'],
  description: 'Serveurs et amis en commun avec un utilisateur.',
  usage: 'mutual <@user | id>',

  async execute(client, message, args) {
    const id = parseUserId(args[0]) || (message.mentions.users.first() || {}).id;
    if (!id) return usageError(client, message, this);
    try {
      const user = await getUser(client, id);
      const p = await client.governor.schedule('read', () => user.getProfile());
      const serveurs = (p.mutual_guilds || []).map((m) => (client.guilds.cache.get(m.id) || {}).name || m.id);
      const amis = (p.mutual_friends || []).map((u) => u.username);
      return respond(
        message,
        ansiBlock([
          title(`EN COMMUN : ${user.username}`),
          kv('Serveurs', serveurs.length, 10),
          ...serveurs.slice(0, 10).map((n) => `${A.white}  • ${n}${A.reset}`),
          kv('Amis', p.mutual_friends_count !== undefined ? p.mutual_friends_count : amis.length, 10),
          ...amis.slice(0, 10).map((n) => `${A.white}  • ${n}${A.reset}`)
        ])
      );
    } catch (err) {
      return errorBox(message, `Profil inaccessible (aucun serveur/ami en commun ?) : ${err.message}`);
    }
  }
};
