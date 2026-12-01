'use strict';

const { respond, ansiBlock, A, kv, title } = require('../../utils/helpers');
const { errorBox } = require('../../utils/cmdutil');
const eco = require('../../utils/economy');

const DELAI = 22 * 3600 * 1000;

module.exports = {
  name: 'daily',
  aliases: ['quotidien'],
  description: 'Récompense quotidienne (monnaie locale) avec bonus de série.',
  usage: 'daily',

  async execute(client, message) {
    const e = eco.get();
    const attente = eco.reste(e.lastDaily, DELAI);
    if (attente) return errorBox(message, `Déjà récupérée : reviens dans ${attente}.`);

    e.streak = Date.now() - e.lastDaily < 48 * 3600 * 1000 ? e.streak + 1 : 1;
    const gain = 100 + 25 * Math.min(e.streak - 1, 10);
    e.balance += gain;
    e.lastDaily = Date.now();
    eco.save(e);
    return respond(message, ansiBlock([title('RÉCOMPENSE QUOTIDIENNE'), kv('Gain', eco.fmt(gain), 10), kv('Série', `${e.streak} jour(s) 🔥`, 10), kv('Solde', eco.fmt(e.balance), 10), `${A.gray}Bonus de série plafonné à +250.${A.reset}`]));
  }
};
