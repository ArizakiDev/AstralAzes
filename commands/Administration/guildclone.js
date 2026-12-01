'use strict';

const { ActionQueue, respond, ansiBlock, A, kv, title, log } = require('../../utils/helpers');
const { errorBox } = require('../../utils/cmdutil');

const TYPES = ['GUILD_CATEGORY', 'GUILD_TEXT', 'GUILD_VOICE', 'GUILD_NEWS', 'GUILD_STAGE_VOICE'];

module.exports = {
  sensitive: true,
  name: 'guildclone',
  aliases: ['cloneguild', 'clonerserveur'],
  description: 'Clone la structure du serveur actuel (rôles, catégories, salons, permissions, icône) dans un NOUVEAU serveur que tu possèdes.',
  usage: 'guildclone [nom du nouveau serveur]',

  async execute(client, message, args) {
    const src = message.guild;
    if (!src) return errorBox(message, 'À utiliser dans un serveur.');

    const nom = (args.join(' ').trim() || `${src.name} (clone)`).slice(0, 100);
    const progression = (t) => respond(message, ansiBlock([`${A.yellow}${t}${A.reset}`])).catch(() => {});
    await progression('Clonage : création du serveur...');

    let cible;
    try {
      cible = await client.governor.schedule('create', () => client.guilds.create(nom, { icon: src.iconURL({ format: 'png', size: 512 }) || null }));
    } catch (err) {
      return errorBox(message, `Création du serveur impossible : ${err.message}`);
    }

    const rl = client.config.rateLimit;
    const queue = new ActionQueue(rl.bulkDelayMs, rl.jitterMs, 'create');
    await src.roles.fetch().catch(() => {});
    await src.channels.fetch().catch(() => {});
    await cible.channels.fetch().catch(() => {});

    // Retire les salons par défaut du serveur neuf
    for (const c of cible.channels.cache.values()) await queue.add(() => c.delete()).catch(() => {});

    // Rôles (du plus bas au plus haut), hors @everyone et rôles de bots
    const mapRoles = new Map([[src.id, cible.id]]);
    let roles = 0;
    let salons = 0;
    let echecs = 0;
    await progression('Clonage : rôles...');
    for (const r of [...src.roles.cache.values()].filter((x) => x.id !== src.id && !x.managed).sort((a, b) => a.position - b.position)) {
      try {
        const n = await queue.add(() => cible.roles.create({ name: r.name, color: r.color, hoist: r.hoist, mentionable: r.mentionable, permissions: r.permissions.bitfield }));
        mapRoles.set(r.id, n.id);
        roles++;
      } catch (err) {
        echecs++;
        log.warn(`guildclone rôle "${r.name}" : ${err.message}`);
      }
    }
    await cible.roles.everyone.setPermissions(src.roles.everyone.permissions.bitfield).catch(() => {});

    const overwrites = (c) =>
      c.permissionOverwrites.cache
        .filter((o) => o.type === 'role' && mapRoles.has(o.id))
        .map((o) => ({ id: mapRoles.get(o.id), type: 'role', allow: o.allow.bitfield, deny: o.deny.bitfield }));

    // Catégories d'abord, puis les salons
    const mapSalons = new Map();
    const liste = [...src.channels.cache.values()].filter((c) => TYPES.includes(c.type)).sort((a, b) => (a.type === 'GUILD_CATEGORY' ? -1 : 1) - (b.type === 'GUILD_CATEGORY' ? -1 : 1) || a.rawPosition - b.rawPosition);
    await progression(`Clonage : ${roles} rôle(s), salons...`);
    for (const c of liste) {
      const type = c.type === 'GUILD_NEWS' ? 'GUILD_TEXT' : c.type === 'GUILD_STAGE_VOICE' ? 'GUILD_VOICE' : c.type;
      const opts = { type, permissionOverwrites: overwrites(c) };
      if (c.parentId && mapSalons.has(c.parentId)) opts.parent = mapSalons.get(c.parentId);
      if (type === 'GUILD_TEXT') Object.assign(opts, { topic: (c.topic || '').slice(0, 1024) || undefined, nsfw: !!c.nsfw, rateLimitPerUser: c.rateLimitPerUser || 0 });
      if (type === 'GUILD_VOICE') Object.assign(opts, { bitrate: Math.min(c.bitrate || 64000, 64000), userLimit: c.userLimit || 0 });
      try {
        const n = await queue.add(() => cible.channels.create(c.name, opts));
        mapSalons.set(c.id, n.id);
        salons++;
      } catch (err) {
        echecs++;
        log.warn(`guildclone salon "${c.name}" : ${err.message}`);
      }
    }

    log.success(`guildclone : ${cible.name} (${roles} rôles, ${salons} salons, ${echecs} échecs)`);
    return respond(message, ansiBlock([title('CLONAGE TERMINÉ'), kv('Nouveau serveur', cible.name), kv('ID', cible.id), kv('Rôles', roles), kv('Salons', salons), kv('Échecs', echecs)]));
  }
};
