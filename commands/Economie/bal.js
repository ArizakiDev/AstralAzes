'use strict';

const { respond, ansiBlock, kv, title } = require('../../utils/helpers');
const eco = require('../../utils/economy');

module.exports = {
  name: 'bal',
  aliases: ['balance', 'solde', 'wallet'],
  description: 'Affiche ton solde et tes statistiques de monnaie locale.',
  usage: 'bal',

  async execute(client, message) {
    const e = eco.get();
    return respond(message, ansiBlock([title('PORTEFEUILLE'), kv('Solde', eco.fmt(e.balance), 14), kv('Série daily', `${e.streak} jour(s)`, 14), kv('Missions', e.worked, 14), kv('Paris gagnés', e.won, 14), kv('Paris perdus', e.lost, 14)]));
  }
};
