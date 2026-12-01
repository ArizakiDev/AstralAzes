'use strict';

const { respond, moment } = require('../../utils/helpers');
const { errorBox } = require('../../utils/cmdutil');

module.exports = {
  name: 'timestamp',
  aliases: ['ts'],
  description: 'Génère les timestamps Discord d\'une date (ou maintenant).',
  usage: 'timestamp [date, ex: 2026-12-25 18:00]',

  async execute(client, message, args) {
    const date = args.length ? moment(new Date(args.join(' '))) : moment();
    if (!date.isValid()) return errorBox(message, 'Date invalide (essaie le format AAAA-MM-JJ HH:mm).');
    const t = date.unix();
    const formats = { t: 'Heure courte', T: 'Heure longue', d: 'Date courte', D: 'Date longue', f: 'Date + heure', F: 'Complet', R: 'Relatif' };
    const lignes = Object.entries(formats).map(([f, nom]) => `\`<t:${t}:${f}>\` ${nom} : <t:${t}:${f}>`);
    return respond(message, lignes.join('\n'));
  }
};
