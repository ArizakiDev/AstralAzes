'use strict';

const { sleep, respond } = require('../../utils/helpers');

const SYMBOLES = ['🍒', '🍋', '🍇', '🔔', '⭐', '💎', '7️⃣'];

module.exports = {
  name: 'slots',
  aliases: ['slot', 'machine'],
  description: 'Machine à sous animée.',
  usage: 'slots',

  async execute(client, message) {
    const tirage = () => Array.from({ length: 3 }, () => SYMBOLES[Math.floor(Math.random() * SYMBOLES.length)]);
    for (let i = 0; i < 2; i++) {
      await respond(message, `🎰 | ${tirage().join(' ')} | 🎰`);
      await sleep(1200);
    }
    const final = tirage();
    const gagne = final[0] === final[1] && final[1] === final[2];
    const paire = !gagne && (final[0] === final[1] || final[1] === final[2] || final[0] === final[2]);
    return respond(message, `🎰 | ${final.join(' ')} | 🎰\n**${gagne ? '🎉 JACKPOT !' : paire ? 'Presque... une paire !' : 'Perdu, retente ta chance.'}**`);
  }
};
