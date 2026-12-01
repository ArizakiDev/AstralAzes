'use strict';

const { respond, ansiBlock, kv, title, moment } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');

module.exports = {
  name: 'countdown',
  aliases: ['cd', 'jours'],
  description: 'Temps restant (ou écoulé) jusqu\'à une date.',
  usage: 'countdown <date ex: 2026-12-25 ou 2026-12-25 18:00>',

  async execute(client, message, args) {
    if (!args.length) return usageError(client, message, this);
    const cible = moment(new Date(args.join(' ')));
    if (!cible.isValid()) return errorBox(message, 'Date invalide (format AAAA-MM-JJ [HH:mm]).');

    const diff = cible.diff(moment());
    const abs = Math.abs(diff);
    const j = Math.floor(abs / 86400000);
    const h = Math.floor((abs % 86400000) / 3600000);
    const m = Math.floor((abs % 3600000) / 60000);
    return respond(
      message,
      ansiBlock([title('COUNTDOWN'), kv('Date', cible.format('dddd DD MMMM YYYY HH:mm')), kv(diff >= 0 ? 'Il reste' : 'Écoulé depuis', `${j}j ${h}h ${m}min`), kv('Relatif', cible.fromNow())])
    );
  }
};
