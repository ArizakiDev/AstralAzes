'use strict';

const { respond, ansiBlock, A, kv, title, moment } = require('../../utils/helpers');
const { errorBox } = require('../../utils/cmdutil');

module.exports = {
  name: 'guildstats',
  aliases: ['gstats', 'statsserveur'],
  description: 'Statistiques d\'un serveur (celui-ci, ou un ID) : membres, salons, rôles, boosts. Basé sur le cache local.',
  usage: 'guildstats [id]',

  async execute(client, message, args) {
    const g = args[0] ? client.guilds.cache.get(args[0]) : message.guild;
    if (!g) return errorBox(message, 'Serveur introuvable.');

    const membres = g.members.cache;
    const bots = membres.filter((m) => m.user.bot).size;
    const salons = g.channels.cache;
    const compte = (...types) => salons.filter((c) => types.includes(c.type)).size;
    const top = [...g.roles.cache.values()]
      .filter((r) => r.id !== g.id)
      .sort((a, b) => b.members.size - a.members.size)
      .slice(0, 5)
      .map((r) => `${r.name} (${r.members.size})`)
      .join(', ');

    return respond(
      message,
      ansiBlock([
        title(g.name.slice(0, 30)),
        kv('Créé', `${moment(g.createdAt).format('DD/MM/YYYY')} (${moment(g.createdAt).fromNow()})`, 14),
        kv('Membres', `${g.memberCount} (cache : ${membres.size}, bots : ${bots})`, 14),
        kv('Salons', `${compte('GUILD_TEXT', 'GUILD_NEWS')} texte · ${compte('GUILD_VOICE', 'GUILD_STAGE_VOICE')} vocal · ${compte('GUILD_CATEGORY')} catégories`, 14),
        kv('Rôles', g.roles.cache.size, 14),
        kv('Emojis', g.emojis.cache.size, 14),
        kv('Boosts', `${g.premiumSubscriptionCount || 0} (niveau ${String(g.premiumTier).replace('TIER_', '')})`, 14),
        kv('Top rôles', top || '—', 14),
        `${A.gray}Chiffres de membres issus du cache : approximatifs sur les gros serveurs.${A.reset}`
      ])
    );
  }
};
