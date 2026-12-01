'use strict';

const fs = require('fs');
const path = require('path');
const { ActionQueue, respond, ansiBlock, A, kv, title, log } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');

module.exports = {
  sensitive: true,
  name: 'restore',
  description: 'Reconstruit rôles et salons depuis une sauvegarde JSON sur un serveur de test (ajoute "confirm" pour lancer).',
  usage: 'restore <fichier.json> [confirm]',

  async execute(client, message, args) {
    const g = message.guild;
    if (!g) return errorBox(message, 'À utiliser dans un serveur.');
    if (!args[0]) return usageError(client, message, this);

    // Le fichier doit se trouver dans backups/ (basename : pas de remontée de dossier)
    const chemin = path.join(__dirname, '..', '..', 'backups', path.basename(args[0]));
    if (!fs.existsSync(chemin)) return errorBox(message, `Fichier introuvable dans backups/ : ${path.basename(args[0])}`);

    let data;
    try {
      data = JSON.parse(fs.readFileSync(chemin, 'utf8'));
      if (!Array.isArray(data.roles) || !Array.isArray(data.channels)) throw new Error('structure inattendue');
    } catch (err) {
      return errorBox(message, `Sauvegarde illisible : ${err.message}`);
    }

    // Vérification des permissions du compte sur CE serveur
    const moi = g.members.me || (await g.members.fetch(client.user.id).catch(() => null));
    if (!moi || !moi.permissions.has('MANAGE_CHANNELS') || !moi.permissions.has('MANAGE_ROLES')) {
      return errorBox(message, 'Il te faut les permissions Gérer les salons ET Gérer les rôles sur ce serveur.');
    }

    // Confirmation obligatoire : l'opération crée beaucoup d'éléments
    if ((args[1] || '').toLowerCase() !== 'confirm') {
      return respond(
        message,
        ansiBlock([
          title('RESTAURATION - CONFIRMATION'),
          kv('Source', `${data.guild.name} (${path.basename(chemin)})`),
          kv('Cible', g.name),
          kv('À créer', `${data.roles.length} rôle(s), ${data.channels.length} salon(s)`),
          `${A.yellow}Rien n'est supprimé. Relance avec : ${client.prefix}restore ${path.basename(chemin)} confirm${A.reset}`
        ])
      );
    }

    const rl = client.config.rateLimit;
    const queue = new ActionQueue(rl.bulkDelayMs, rl.jitterMs, 'create');
    const mapRoles = new Map(); // ancien ID de rôle -> nouveau ID
    const mapSalons = new Map(); // ancien ID de salon -> nouveau ID
    let rolesCrees = 0;
    let salonsCrees = 0;
    let echecs = 0;

    const progression = (txt) => respond(message, ansiBlock([`${A.yellow}${txt}${A.reset}`])).catch(() => {});
    await progression('Restauration : création des rôles...');

    // 1) Rôles, du plus bas au plus haut
    for (const r of data.roles) {
      try {
        const nouveau = await queue.add(() =>
          g.roles.create({ name: r.name, color: r.color, hoist: r.hoist, mentionable: r.mentionable, permissions: BigInt(r.permissions), reason: 'Restauration de structure' })
        );
        mapRoles.set(r.id, nouveau.id);
        rolesCrees++;
      } catch (err) {
        echecs++;
        log.warn(`restore rôle "${r.name}" : ${err.message}`);
      }
    }

    // Traduit les surcharges de permissions vers les nouveaux rôles
    const traduireOverwrites = (list) =>
      list
        .map((o) => ({ id: o.isEveryone ? g.id : mapRoles.get(o.roleId), type: 'role', allow: BigInt(o.allow), deny: BigInt(o.deny) }))
        .filter((o) => o.id);

    // 2) Catégories d'abord, puis les autres salons
    const ordre = [...data.channels].sort((a, b) => (a.type === 'GUILD_CATEGORY' ? -1 : 1) - (b.type === 'GUILD_CATEGORY' ? -1 : 1) || a.position - b.position);
    await progression(`Restauration : ${rolesCrees} rôle(s) créé(s), création des salons...`);

    for (const c of ordre) {
      // Les types nécessitant le mode Communauté sont convertis
      let type = c.type;
      if (type === 'GUILD_NEWS') type = 'GUILD_TEXT';
      if (type === 'GUILD_STAGE_VOICE') type = 'GUILD_VOICE';

      const options = { type, permissionOverwrites: traduireOverwrites(c.overwrites || []), reason: 'Restauration de structure' };
      if (c.parentId && mapSalons.has(c.parentId)) options.parent = mapSalons.get(c.parentId);
      if (type === 'GUILD_TEXT') {
        if (c.topic) options.topic = c.topic.slice(0, 1024);
        options.nsfw = !!c.nsfw;
        if (c.rateLimitPerUser) options.rateLimitPerUser = c.rateLimitPerUser;
      }
      if (type === 'GUILD_VOICE') {
        if (c.bitrate) options.bitrate = Math.min(c.bitrate, 64000); // plafond d'un serveur sans boost
        if (c.userLimit) options.userLimit = c.userLimit;
      }

      try {
        const nouveau = await queue.add(() => g.channels.create(c.name, options));
        mapSalons.set(c.id, nouveau.id);
        salonsCrees++;
      } catch (err) {
        echecs++;
        log.warn(`restore salon "${c.name}" : ${err.message}`);
      }
    }

    log.success(`restore : ${rolesCrees} rôle(s), ${salonsCrees} salon(s), ${echecs} échec(s).`);
    return respond(
      message,
      ansiBlock([title('RESTAURATION TERMINÉE'), kv('Rôles créés', `${rolesCrees}/${data.roles.length}`), kv('Salons créés', `${salonsCrees}/${data.channels.length}`), kv('Échecs', echecs)])
    );
  }
};
