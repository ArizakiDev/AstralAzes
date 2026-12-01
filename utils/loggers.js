'use strict';

// Écouteurs d'événements alimentant le système de logs (utils/logger.js) :
// messages (créations / modifications / suppressions), serveurs, membres, salons,
// rôles, bannissements, amis, profils, vocal et présence des amis.
// Chaque écouteur est protégé : une erreur de log ne doit jamais impacter le bot.

const logger = require('./logger');

const RELATION = { 1: 'ami', 2: 'bloqué', 3: 'demande reçue', 4: 'demande envoyée', FRIEND: 'ami', BLOCKED: 'bloqué', PENDING_INCOMING: 'demande reçue', PENDING_OUTGOING: 'demande envoyée', NONE: 'aucune' };
const relName = (t) => RELATION[t] || String(t);

const tagOf = (u) => (u ? u.tag || u.username || u.id : 'Inconnu');
const where = (m) => (m.guild ? `${m.guild.name} #${m.channel && m.channel.name}` : 'DM');

function register(client) {
  const safe = (name, fn) =>
    client.on(name, (...args) => {
      try {
        fn(...args);
      } catch (err) {
        logger.write('system', `Erreur logger ${name} : ${err.message}`, {}, { quiet: true });
      }
    });
  const self = () => client.user && client.user.id;

  /* ------------------------------ Messages ------------------------------ */

  safe('messageCreate', (m) => {
    if (!m.author) return;
    const s = logger.settings();
    const own = m.author.id === self();
    if (own && !s.logOwnMessages) return;

    const isDM = !m.guild;
    const mentioned = m.mentions && m.mentions.users && m.mentions.users.has(self());
    const wanted = s.messageScope === 'all' || (s.messageScope === 'dm' && isDM) || (s.messageScope === 'mentions' && (isDM || mentioned));
    const data = {
      guildId: m.guild && m.guild.id,
      guild: m.guild && m.guild.name,
      channelId: m.channelId,
      channel: m.channel && (m.channel.name || 'DM'),
      userId: m.author.id,
      author: tagOf(m.author),
      messageId: m.id,
      content: m.content,
      attachments: [...m.attachments.values()].map((a) => a.url).join(' ') || undefined,
      url: m.url
    };
    if (wanted && !(own && !isDM)) {
      logger.write('messages', `${tagOf(m.author)} (${where(m)}) : ${(m.content || '[pièce jointe]').slice(0, 100)}`, data, { quiet: !isDM });
    }
  });

  safe('messageUpdate', (oldM, newM) => {
    if (!newM.author || newM.author.id === self() || oldM.content === newM.content) return;
    const s = logger.settings();
    if (s.messageScope === 'dm' && newM.guild) return;
    logger.write('edits', `${tagOf(newM.author)} a modifié un message (${where(newM)})`, {
      guildId: newM.guild && newM.guild.id,
      channelId: newM.channelId,
      userId: newM.author.id,
      author: tagOf(newM.author),
      before: oldM.partial ? '[non en cache]' : oldM.content,
      after: newM.content,
      url: newM.url
    }, { quiet: !!newM.guild });
  });

  safe('messageDelete', (m) => {
    if (!m.author || m.author.id === self()) return;
    const s = logger.settings();
    if (s.messageScope === 'dm' && m.guild) return;
    logger.write('deletes', `${tagOf(m.author)} a supprimé un message (${where(m)})`, {
      guildId: m.guild && m.guild.id,
      channelId: m.channelId,
      userId: m.author.id,
      author: tagOf(m.author),
      content: m.content,
      attachments: [...(m.attachments ? m.attachments.values() : [])].map((a) => a.url).join(' ') || undefined
    }, { quiet: !!m.guild });
  });

  safe('messageDeleteBulk', (messages) => {
    const first = messages.first();
    if (!first) return;
    logger.write('deletes', `${messages.size} messages supprimés en masse (${where(first)})`, {
      guildId: first.guild && first.guild.id,
      channelId: first.channelId,
      count: messages.size
    });
  });

  /* ------------------------------ Serveurs ------------------------------ */

  safe('guildCreate', (g) => logger.write('guilds', `Serveur rejoint : ${g.name} (${g.memberCount} membres)`, { guildId: g.id, guild: g.name, members: g.memberCount, ownerId: g.ownerId }, { webhook: true }));
  safe('guildDelete', (g) => logger.write('guilds', `Serveur quitté / indisponible : ${g.name}`, { guildId: g.id, guild: g.name }, { webhook: true }));
  safe('guildUpdate', (o, n) => {
    const changes = [];
    if (o.name !== n.name) changes.push(`nom "${o.name}" -> "${n.name}"`);
    if (o.icon !== n.icon) changes.push('icône modifiée');
    if (o.ownerId !== n.ownerId) changes.push(`propriétaire ${o.ownerId} -> ${n.ownerId}`);
    if (o.vanityURLCode !== n.vanityURLCode) changes.push(`vanity ${o.vanityURLCode || '-'} -> ${n.vanityURLCode || '-'}`);
    if (changes.length) logger.write('guilds', `${n.name} modifié : ${changes.join(', ')}`, { guildId: n.id, guild: n.name, changes: changes.join(' | ') });
  });

  /* ------------------------------- Membres ------------------------------ */

  safe('guildMemberAdd', (m) => logger.write('members', `${tagOf(m.user)} a rejoint ${m.guild.name}`, { guildId: m.guild.id, guild: m.guild.name, userId: m.id, author: tagOf(m.user), accountCreated: m.user.createdAt && m.user.createdAt.toISOString() }, { quiet: m.guild.memberCount > 1000 }));
  safe('guildMemberRemove', (m) => logger.write('members', `${tagOf(m.user)} a quitté ${m.guild.name}`, { guildId: m.guild.id, guild: m.guild.name, userId: m.id, author: tagOf(m.user) }, { quiet: m.guild.memberCount > 1000 }));
  safe('guildMemberUpdate', (o, n) => {
    const changes = [];
    if (o.nickname !== n.nickname) changes.push(`pseudo "${o.nickname || '-'}" -> "${n.nickname || '-'}"`);
    const added = n.roles.cache.filter((r) => !o.roles.cache.has(r.id)).map((r) => r.name);
    const removed = o.roles.cache.filter((r) => !n.roles.cache.has(r.id)).map((r) => r.name);
    if (added.length) changes.push(`+rôles ${added.join(', ')}`);
    if (removed.length) changes.push(`-rôles ${removed.join(', ')}`);
    if (!changes.length) return;
    const mine = n.id === self();
    logger.write('members', `${tagOf(n.user)} sur ${n.guild.name} : ${changes.join(' ; ')}`, { guildId: n.guild.id, guild: n.guild.name, userId: n.id, author: tagOf(n.user), changes: changes.join(' | ') }, { quiet: !mine });
  });

  /* ------------------------- Salons / rôles / bans ---------------------- */

  safe('channelCreate', (c) => c.guild && logger.write('channels', `Salon créé : #${c.name} (${c.guild.name})`, { guildId: c.guild.id, guild: c.guild.name, channelId: c.id, channel: c.name, type: c.type }));
  safe('channelDelete', (c) => c.guild && logger.write('channels', `Salon supprimé : #${c.name} (${c.guild.name})`, { guildId: c.guild.id, guild: c.guild.name, channelId: c.id, channel: c.name, type: c.type }));
  safe('channelUpdate', (o, n) => {
    if (!n.guild) return;
    const changes = [];
    if (o.name !== n.name) changes.push(`nom #${o.name} -> #${n.name}`);
    if (o.topic !== n.topic) changes.push('sujet modifié');
    if (o.parentId !== n.parentId) changes.push('catégorie modifiée');
    if (changes.length) logger.write('channels', `#${n.name} (${n.guild.name}) : ${changes.join(', ')}`, { guildId: n.guild.id, guild: n.guild.name, channelId: n.id, channel: n.name, changes: changes.join(' | ') }, { quiet: true });
  });
  safe('roleCreate', (r) => logger.write('roles', `Rôle créé : ${r.name} (${r.guild.name})`, { guildId: r.guild.id, guild: r.guild.name, roleId: r.id }, { quiet: true }));
  safe('roleDelete', (r) => logger.write('roles', `Rôle supprimé : ${r.name} (${r.guild.name})`, { guildId: r.guild.id, guild: r.guild.name, roleId: r.id }, { quiet: true }));
  safe('guildBanAdd', (b) => logger.write('bans', `${tagOf(b.user)} banni de ${b.guild.name}${b.reason ? ` (${b.reason})` : ''}`, { guildId: b.guild.id, guild: b.guild.name, userId: b.user.id, author: tagOf(b.user), reason: b.reason || undefined }, { webhook: true }));
  safe('guildBanRemove', (b) => logger.write('bans', `${tagOf(b.user)} débanni de ${b.guild.name}`, { guildId: b.guild.id, guild: b.guild.name, userId: b.user.id, author: tagOf(b.user) }));

  /* -------------------------------- Amis -------------------------------- */

  const userName = (id) => {
    const u = client.users.cache.get(id);
    return u ? tagOf(u) : id;
  };

  safe('relationshipAdd', (id) => {
    const type = client.relationships.cache.get(id);
    logger.write('friends', `Relation : ${userName(id)} -> ${relName(type)}`, { userId: id, author: userName(id), type: relName(type) }, { webhook: true });
  });
  safe('relationshipRemove', (id, type, nickname) =>
    logger.write('friends', `Relation retirée : ${userName(id)} (${relName(type)})`, { userId: id, author: userName(id), type: relName(type), nickname: nickname || undefined }, { webhook: true })
  );
  safe('relationshipUpdate', (id, oldR, newR) => {
    const changes = [];
    if (oldR.nickname !== newR.nickname) changes.push(`surnom "${oldR.nickname || '-'}" -> "${newR.nickname || '-'}"`);
    if (newR.type && oldR.type !== newR.type) changes.push(`type ${relName(oldR.type)} -> ${relName(newR.type)}`);
    if (changes.length) logger.write('friends', `${userName(id)} : ${changes.join(', ')}`, { userId: id, author: userName(id), changes: changes.join(' | ') });
  });

  // Seuls les amis, les membres des DM et moi sont suivis pour les profils / la présence.
  const isFriend = (id) => {
    const t = client.relationships && client.relationships.cache.get(id);
    return t === 1 || t === 'FRIEND';
  };

  safe('userUpdate', (o, n) => {
    if (n.id !== self() && !isFriend(n.id)) return;
    const changes = [];
    if (o.username !== n.username) changes.push(`nom ${o.username} -> ${n.username}`);
    if (o.globalName !== n.globalName) changes.push(`pseudo global ${o.globalName || '-'} -> ${n.globalName || '-'}`);
    if (o.avatar !== n.avatar) changes.push('avatar modifié');
    if (o.banner !== n.banner) changes.push('bannière modifiée');
    if (changes.length) logger.write('profiles', `${tagOf(n)} : ${changes.join(', ')}`, { userId: n.id, author: tagOf(n), changes: changes.join(' | ') });
  });

  safe('presenceUpdate', (o, n) => {
    if (!n || !n.userId || !isFriend(n.userId)) return;
    const before = o ? o.status : 'offline';
    const acts = (n.activities || []).map((a) => a.name).join(', ');
    if (before === n.status && !acts) return;
    logger.write('presence', `${userName(n.userId)} : ${before} -> ${n.status}${acts ? ` | ${acts}` : ''}`, { userId: n.userId, author: userName(n.userId), from: before, to: n.status, activities: acts || undefined }, { quiet: true });
  });

  /* -------------------------------- Vocal ------------------------------- */

  safe('voiceStateUpdate', (o, n) => {
    const id = n.id || (n.member && n.member.id);
    if (id !== self() && !isFriend(id)) return;
    const who = userName(id);
    const guild = (n.guild || o.guild || {}).name || 'DM';
    let action;
    if (!o.channelId && n.channelId) action = `a rejoint ${n.channel && n.channel.name}`;
    else if (o.channelId && !n.channelId) action = `a quitté ${o.channel && o.channel.name}`;
    else if (o.channelId !== n.channelId) action = `est passé de ${o.channel && o.channel.name} à ${n.channel && n.channel.name}`;
    else return;
    logger.write('voice', `${who} ${action} (${guild})`, { guildId: (n.guild || o.guild || {}).id, userId: id, author: who });
  });
}

module.exports = { register };
