'use strict';

const { respond, ansiBlock, kv, title, moment } = require('../../utils/helpers');
const { errorBox } = require('../../utils/cmdutil');

module.exports = {
  name: 'serverinfo',
  aliases: ['si', 'guildinfo'],
  description: 'Détails complets du serveur actuel.',
  usage: 'serverinfo',

  async execute(client, message) {
    const g = message.guild;
    if (!g) return errorBox(message, 'Cette commande doit être utilisée dans un serveur.');

    const proprio = await g.fetchOwner().catch(() => null);
    const salons = g.channels.cache;
    return respond(
      message,
      ansiBlock([
        title(`SERVERINFO - ${g.name}`),
        kv('ID', g.id),
        kv('Propriétaire', proprio ? `${proprio.user.tag} (${proprio.id})` : g.ownerId),
        kv('Membres', g.memberCount),
        kv('Salons', `${salons.size} (texte: ${salons.filter((c) => c.type === 'GUILD_TEXT').size}, vocal: ${salons.filter((c) => c.type === 'GUILD_VOICE').size}, catégories: ${salons.filter((c) => c.type === 'GUILD_CATEGORY').size})`),
        kv('Rôles', g.roles.cache.size),
        kv('Emojis', g.emojis.cache.size),
        kv('Boost', `${g.premiumTier} (${g.premiumSubscriptionCount || 0} boosts)`),
        kv('Vérification', g.verificationLevel),
        kv('Création', `${moment(g.createdTimestamp).format('DD/MM/YYYY HH:mm')} (${moment(g.createdTimestamp).fromNow()})`)
      ])
    );
  }
};
