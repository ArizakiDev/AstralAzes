'use strict';

const { respond, ansiBlock, A, title, moment } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');
const { getJson } = require('../../utils/web');

module.exports = {
  name: 'holiday',
  aliases: ['ferie', 'feries'],
  description: 'Prochains jours fériés d\'un pays (code à 2 lettres, FR par défaut).',
  usage: 'holiday [pays=FR]',

  async execute(client, message, args) {
    const pays = (args[0] || 'FR').toUpperCase();
    if (!/^[A-Z]{2}$/.test(pays)) return usageError(client, message, this);
    try {
      const liste = await getJson(`https://date.nager.at/api/v3/NextPublicHolidays/${pays}`);
      if (!Array.isArray(liste) || !liste.length) return errorBox(message, 'Aucun jour férié trouvé.');
      return respond(message, ansiBlock([title(`JOURS FÉRIÉS ${pays}`), ...liste.slice(0, 6).map((h) => `${A.cyan}${moment(h.date).format('ddd DD/MM/YYYY').padEnd(18)}${A.white}${h.localName}${A.gray} (${moment(h.date).fromNow()})${A.reset}`)]));
    } catch (err) {
      return errorBox(message, /404/.test(err.message) ? `Pays inconnu : ${pays}` : `Service indisponible : ${err.message}`);
    }
  }
};
