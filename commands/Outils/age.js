'use strict';

const { respond, ansiBlock, kv, moment } = require('../../utils/helpers');
const { usageError } = require('../../utils/cmdutil');

module.exports = {
  name: 'age',
  aliases: ['anniv'],
  description: 'Calcule un âge exact et le temps avant le prochain anniversaire.',
  usage: 'age <JJ/MM/AAAA>',

  async execute(client, message, args) {
    const naiss = moment(args[0] || '', 'DD/MM/YYYY', true);
    if (!naiss.isValid() || naiss.isAfter(moment())) return usageError(client, message, this);
    const now = moment();
    const ans = now.diff(naiss, 'years');
    const mois = now.clone().subtract(ans, 'years').diff(naiss, 'months');
    let prochain = naiss.clone().year(now.year());
    if (!prochain.isAfter(now, 'day') && !prochain.isSame(now, 'day')) prochain.add(1, 'year');
    return respond(message, ansiBlock([kv('Âge', `${ans} ans et ${mois} mois`, 16), kv('Jours vécus', now.diff(naiss, 'days').toLocaleString('fr-FR'), 16), kv('Prochain anniv.', prochain.isSame(now, 'day') ? 'aujourd\'hui 🎂' : `dans ${prochain.diff(now, 'days') + 1} jours`, 16)]));
  }
};
