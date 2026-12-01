'use strict';

const fs = require('fs');
const path = require('path');
const { respond, ansiBlock, A, kv, title, log, moment } = require('../../utils/helpers');
const { errorBox } = require('../../utils/cmdutil');

module.exports = {
  name: 'backup',
  aliases: ['save'],
  description: 'Exporte la structure du serveur actuel (rôles, catégories, salons, permissions) en JSON horodaté.',
  usage: 'backup',

  async execute(client, message) {
    const g = message.guild;
    if (!g) return errorBox(message, 'À utiliser dans un serveur.');

    await respond(message, ansiBlock([`${A.yellow}Sauvegarde en cours...${A.reset}`]));

    // S'assure d'avoir tous les rôles et salons à jour
    await g.roles.fetch().catch(() => {});
    await g.channels.fetch().catch(() => {});

    const rolesParId = new Map(g.roles.cache.map((r) => [r.id, r]));

    // Rôles (hors @everyone et rôles gérés par des bots)
    const roles = g.roles.cache
      .filter((r) => r.id !== g.id && !r.managed)
      .sort((a, b) => a.position - b.position)
      .map((r) => ({
        id: r.id,
        name: r.name,
        color: r.color,
        hoist: r.hoist,
        mentionable: r.mentionable,
        permissions: r.permissions.bitfield.toString(),
        position: r.position
      }));

    const everyone = g.roles.everyone;

    // Salons (catégories, texte, vocal, annonces, stage) avec surcharges de permissions de rôles
    const TYPES = ['GUILD_CATEGORY', 'GUILD_TEXT', 'GUILD_VOICE', 'GUILD_NEWS', 'GUILD_STAGE_VOICE'];
    const salons = g.channels.cache
      .filter((c) => TYPES.includes(c.type))
      .sort((a, b) => a.rawPosition - b.rawPosition)
      .map((c) => ({
        id: c.id,
        name: c.name,
        type: c.type,
        parentId: c.parentId || null,
        position: c.rawPosition,
        topic: c.topic || null,
        nsfw: !!c.nsfw,
        bitrate: c.bitrate || null,
        userLimit: c.userLimit || 0,
        rateLimitPerUser: c.rateLimitPerUser || 0,
        overwrites: c.permissionOverwrites.cache
          .filter((o) => o.type === 'role' && (o.id === g.id || rolesParId.has(o.id)))
          .map((o) => ({
            roleId: o.id,
            isEveryone: o.id === g.id,
            allow: o.allow.bitfield.toString(),
            deny: o.deny.bitfield.toString()
          }))
      }));

    const sauvegarde = {
      version: 1,
      exportedAt: new Date().toISOString(),
      guild: { id: g.id, name: g.name, everyonePermissions: everyone.permissions.bitfield.toString() },
      roles,
      channels: salons
    };

    const dossier = path.join(__dirname, '..', '..', 'backups');
    fs.mkdirSync(dossier, { recursive: true });
    const nomSur = g.name.replace(/[^a-z0-9]+/gi, '_').slice(0, 30);
    const fichier = `backup_${nomSur}_${moment().format('YYYYMMDD_HHmmss')}.json`;
    fs.writeFileSync(path.join(dossier, fichier), JSON.stringify(sauvegarde, null, 2), 'utf8');

    log.success(`backup : ${fichier} (${roles.length} rôles, ${salons.length} salons)`);
    return respond(
      message,
      ansiBlock([title('BACKUP TERMINÉ'), kv('Fichier', fichier), kv('Dossier', 'backups/'), kv('Rôles', roles.length), kv('Salons', salons.length)])
    );
  }
};
