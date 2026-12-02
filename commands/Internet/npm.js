'use strict';

const { respond, ansiBlock, kv, title } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');
const { getJson } = require('../../utils/web');

module.exports = {
  name: 'npm',
  aliases: ['package', 'paquet'],
  description: 'Infos sur un paquet npm : version, description, licence, téléchargements de la semaine.',
  usage: 'npm <paquet>',

  async execute(client, message, args) {
    const nom = (args[0] || '').trim();
    if (!/^(@[\w.-]+\/)?[\w.-]+$/.test(nom)) return usageError(client, message, this);
    try {
      const p = await getJson(`https://registry.npmjs.org/${nom.replace('/', '%2F')}/latest`);
      const dl = await getJson(`https://api.npmjs.org/downloads/point/last-week/${nom}`).catch(() => null);
      return respond(
        message,
        ansiBlock([
          title(`${p.name} ${p.version}`),
          kv('Description', (p.description || '—').slice(0, 70), 14),
          kv('Licence', typeof p.license === 'string' ? p.license : '—', 14),
          kv('Téléchargements', dl ? `${dl.downloads.toLocaleString('fr-FR')} / semaine` : '—', 14),
          kv('Dépendances', Object.keys(p.dependencies || {}).length, 14)
        ]) + `https://www.npmjs.com/package/${nom}`
      );
    } catch (err) {
      return errorBox(message, /404/.test(err.message) ? 'Paquet introuvable.' : `npm indisponible : ${err.message}`);
    }
  }
};
