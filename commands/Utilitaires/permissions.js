'use strict';

const { respond, ansiBlock, A, kv, title } = require('../../utils/helpers');
const { errorBox } = require('../../utils/cmdutil');

module.exports = {
  name: 'permissions',
  aliases: ['perms', 'mesperms'],
  description: 'Affiche tes permissions sur le serveur (ou dans ce salon avec "here").',
  usage: 'permissions [here]',

  async execute(client, message, args) {
    const g = message.guild;
    if (!g) return errorBox(message, 'À utiliser dans un serveur.');
    const membre = g.members.me || (await g.members.fetch(client.user.id).catch(() => null));
    if (!membre) return errorBox(message, 'Membre introuvable.');
    const ici = (args[0] || '').toLowerCase() === 'here';
    const perms = ici ? message.channel.permissionsFor(membre) : membre.permissions;
    const liste = perms.toArray();
    const admin = liste.includes('ADMINISTRATOR');
    return respond(
      message,
      ansiBlock([
        title(`PERMISSIONS - ${ici ? '#' + message.channel.name : g.name}`),
        kv('Propriétaire', g.ownerId === client.user.id ? 'oui' : 'non', 14),
        kv('Administrateur', admin ? 'oui' : 'non', 14),
        kv('Total', liste.length, 14),
        `${A.white}${liste.map((p) => p.toLowerCase()).join(', ').slice(0, 1200) || '—'}${A.reset}`
      ])
    );
  }
};
