'use strict';

const { respond } = require('../../utils/helpers');
const { usageError } = require('../../utils/cmdutil');

const COUPS = ['un coup de poing', 'un coup de pied retourné', 'une prise de judo', 'un lancer de chaise', 'un uppercut', 'un balayage', 'un coup de boule', 'un coup de clavier'];
const alea = (a) => a[Math.floor(Math.random() * a.length)];

module.exports = {
  name: 'fight',
  aliases: ['combat', 'duel'],
  description: 'Un combat au hasard entre deux adversaires.',
  usage: 'fight <nom1> | <nom2>',

  async execute(client, message, args) {
    const [a, b] = args.join(' ').split('|').map((s) => s.trim());
    if (!a || !b) return usageError(client, message, this);

    const pv = { [a]: 100, [b]: 100 };
    const journal = [];
    let attaquant = Math.random() < 0.5 ? a : b;
    for (let tour = 1; tour <= 12 && pv[a] > 0 && pv[b] > 0; tour++) {
      const defenseur = attaquant === a ? b : a;
      const degats = Math.floor(Math.random() * 26) + 5;
      pv[defenseur] = Math.max(0, pv[defenseur] - degats);
      if (journal.length < 5) journal.push(`**${attaquant}** place ${alea(COUPS)} (-${degats}) → ${defenseur} : ${pv[defenseur]} PV`);
      attaquant = defenseur;
    }
    const gagnant = pv[a] === pv[b] ? null : pv[a] > pv[b] ? a : b;
    return respond(message, `🥊 **${a}** vs **${b}**\n${journal.join('\n')}\n${gagnant ? `🏆 Vainqueur : **${gagnant}** (${pv[gagnant]} PV)` : '🤝 Égalité parfaite.'}`);
  }
};
