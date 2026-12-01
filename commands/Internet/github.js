'use strict';

const { respond, ansiBlock, kv, title } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');

module.exports = {
  name: 'github',
  aliases: ['gh'],
  description: 'Profil public d\'un utilisateur GitHub.',
  usage: 'github <utilisateur>',

  async execute(client, message, args) {
    const user = args[0];
    if (!user || !/^[A-Za-z0-9-]{1,39}$/.test(user)) return usageError(client, message, this);
    try {
      const res = await fetch(`https://api.github.com/users/${user}`, { headers: { 'User-Agent': 'astralazes' } });
      if (res.status === 404) return errorBox(message, 'Utilisateur GitHub introuvable.');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const d = await res.json();
      return respond(
        message,
        ansiBlock([
          title(d.login),
          kv('Nom', d.name || '-'),
          kv('Bio', (d.bio || '-').replace(/\s+/g, ' ').slice(0, 120)),
          kv('Dépôts publics', d.public_repos),
          kv('Followers', d.followers),
          kv('Suivis', d.following),
          kv('Créé le', (d.created_at || '').slice(0, 10)),
          kv('Lien', d.html_url)
        ])
      );
    } catch (err) {
      return errorBox(message, `GitHub indisponible : ${err.message}`);
    }
  }
};
