'use strict';

const fs = require('fs');
const path = require('path');
const { respond, ansiBlock, A, kv, title, moment } = require('../../utils/helpers');
const { errorBox } = require('../../utils/cmdutil');

module.exports = {
  name: 'rolesdump',
  aliases: ['exportroles'],
  description: 'Exporte tous les rôles du serveur (position, ID, couleur, permissions, membres) dans exports/.',
  usage: 'rolesdump',

  async execute(client, message) {
    const g = message.guild;
    if (!g) return errorBox(message, 'À utiliser dans un serveur.');
    await g.roles.fetch().catch(() => {});

    const roles = [...g.roles.cache.values()].sort((a, b) => b.position - a.position);
    const lignes = roles.map((r) => `#${String(r.position).padStart(3)}  ${r.name}\n      id=${r.id}  couleur=${r.hexColor}  membres=${r.members.size}  gere_par_bot=${r.managed}  hoist=${r.hoist}\n      permissions: ${r.permissions.toArray().join(', ') || 'aucune'}\n`);
    const entete = `Rôles de « ${g.name} » (${roles.length}) - export du ${moment().format('DD/MM/YYYY HH:mm')}\n${'='.repeat(60)}\n\n`;

    const dossier = path.join(__dirname, '..', '..', 'exports');
    fs.mkdirSync(dossier, { recursive: true });
    const fichier = `roles_${g.name.replace(/[^a-z0-9]+/gi, '_').slice(0, 30)}_${moment().format('YYYYMMDD_HHmmss')}.txt`;
    fs.writeFileSync(path.join(dossier, fichier), entete + lignes.join('\n'), 'utf8');

    return respond(message, ansiBlock([title('EXPORT DES RÔLES'), kv('Rôles', roles.length), kv('Fichier', fichier), kv('Dossier', 'exports/'), `${A.white}${roles.slice(0, 6).map((r) => r.name).join(', ')}…${A.reset}`]));
  }
};
