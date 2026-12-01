'use strict';

const { respond, ansiBlock, A, kv, title } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');
const eco = require('../../utils/economy');

module.exports = {
  name: 'gamble',
  aliases: ['parier', 'bet'],
  description: 'Parie de la monnaie locale : 45 % de chances de doubler ta mise (minimum 10).',
  usage: 'gamble <montant | all>',

  async execute(client, message, args) {
    const e = eco.get();
    const mise = (args[0] || '').toLowerCase() === 'all' ? e.balance : parseInt(args[0], 10);
    if (!(mise >= 1)) return usageError(client, message, this);
    if (mise < 10) return errorBox(message, 'Mise minimale : 10.');
    if (mise > e.balance) return errorBox(message, `Solde insuffisant (${eco.fmt(e.balance)}).`);

    const gagne = Math.random() < 0.45;
    e.balance += gagne ? mise : -mise;
    e[gagne ? 'won' : 'lost']++;
    eco.save(e);
    return respond(message, ansiBlock([title(gagne ? 'GAGNÉ' : 'PERDU'), kv('Mise', eco.fmt(mise), 8), `${gagne ? A.green + '+' : A.red + '-'}${eco.fmt(mise)}${A.reset}`, kv('Solde', eco.fmt(e.balance), 8)]));
  }
};
