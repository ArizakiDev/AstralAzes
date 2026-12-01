'use strict';

const { respond, ansiBlock, A } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');

const MAISONS = { bravery: 'HOUSE_BRAVERY', brilliance: 'HOUSE_BRILLIANCE', balance: 'HOUSE_BALANCE', leave: 'LEAVE' };

module.exports = {
  sensitive: true,
  name: 'hypesquad',
  aliases: ['hs'],
  description: 'Change ta maison HypeSquad (bravery, brilliance, balance) ou la quitte (leave).',
  usage: 'hypesquad <bravery|brilliance|balance|leave>',

  async execute(client, message, args) {
    const maison = MAISONS[(args[0] || '').toLowerCase()];
    if (!maison) return usageError(client, message, this);
    try {
      await client.governor.schedule('edit', () => client.user.setHypeSquad(maison));
      return respond(message, ansiBlock([`${A.green}✔ HypeSquad : ${maison}.${A.reset}`]), { deleteAfter: 5000 });
    } catch (err) {
      return errorBox(message, `Échec : ${err.message}`);
    }
  }
};
