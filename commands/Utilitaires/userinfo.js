'use strict';

const { respond, ansiBlock, kv, title, parseUserId, moment } = require('../../utils/helpers');
const { errorBox, getUser } = require('../../utils/cmdutil');

module.exports = {
  name: 'userinfo',
  aliases: ['ui', 'whois'],
  description: 'Infos accessibles sur un utilisateur (ID, création, badges, présence, serveurs communs).',
  usage: 'userinfo [@mention/ID]',

  async execute(client, message, args) {
    const id = parseUserId(args[0]) || (message.mentions.users.first() || {}).id || message.author.id;

    let user;
    try {
      user = await getUser(client, id);
    } catch (err) {
      return errorBox(message, `Utilisateur introuvable : ${err.message || err}`);
    }

    const flags = user.flags ? user.flags.toArray() : [];
    const membre = message.guild ? message.guild.members.cache.get(id) : null;
    const presence = (membre && membre.presence) || user.presence;
    const statut = presence && presence.status ? presence.status : 'inconnu';
    const perso = presence && presence.activities ? presence.activities.find((a) => a.type === 'CUSTOM') : null;
    const communs = client.guilds.cache.filter((g) => g.members.cache.has(id));

    const lignes = [
      title(`USERINFO - ${user.tag}`),
      kv('ID', user.id),
      kv('Pseudo global', user.globalName || user.username),
      kv('Bot', user.bot ? 'oui' : 'non'),
      kv('Création', `${moment(user.createdTimestamp).format('DD/MM/YYYY HH:mm')} (${moment(user.createdTimestamp).fromNow()})`),
      kv('Badges', flags.length ? flags.join(', ') : 'aucun'),
      kv('Présence', statut),
      kv('Statut perso', perso ? `${perso.emoji ? perso.emoji.name + ' ' : ''}${perso.state || ''}`.trim() || 'vide' : 'aucun'),
      kv('Serveurs communs', communs.size ? `${communs.size} (${communs.map((g) => g.name).slice(0, 5).join(', ')}${communs.size > 5 ? '...' : ''})` : '0 (en cache)')
    ];
    if (membre) {
      lignes.push(kv('Pseudo serveur', membre.nickname || 'aucun'));
      lignes.push(kv('Arrivé le', membre.joinedTimestamp ? moment(membre.joinedTimestamp).format('DD/MM/YYYY HH:mm') : 'inconnu'));
      lignes.push(kv('Rôles', membre.roles.cache.size - 1));
    }
    return respond(message, ansiBlock(lignes));
  }
};
