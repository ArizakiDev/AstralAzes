'use strict';

const { respond } = require('../../utils/helpers');
const games = require('../../utils/games');

const MOTS = ['ordinateur', 'clavier', 'serveur', 'discord', 'programme', 'internet', 'fenetre', 'souris', 'bibliotheque', 'montagne', 'chocolat', 'aventure', 'mystere', 'tortue', 'elephant', 'galaxie', 'horloge', 'parapluie', 'dragon', 'guitare', 'voyage', 'jardin', 'fromage', 'bouteille', 'planete', 'algorithme', 'telephone', 'camion', 'fantome', 'trousseau'];
const ESSAIS = 7;
const DESSIN = ['😀', '🙂', '😐', '😕', '😟', '😨', '😱', '💀'];

function dessiner(g) {
  const mot = [...g.mot].map((l) => (g.trouvees.has(l) || g.fin ? l : '_')).join(' ');
  const rates = [...g.utilisees].filter((l) => !g.mot.includes(l));
  const etat = g.fin || 'Envoie une lettre · `stop` pour abandonner';
  return `**Pendu** ${DESSIN[g.erreurs]}  (${ESSAIS - g.erreurs} essai(s))\n\`${mot}\`\nRatées : ${rates.join(' ') || '—'}\n${etat}`;
}

module.exports = {
  name: 'pendu',
  aliases: ['hangman'],
  description: 'Jeu du pendu. Pendant la partie, chaque lettre seule envoyée dans ce salon est jouée (et supprimée).',
  usage: 'pendu [stop]',

  async execute(client, message, args) {
    if ((args[0] || '').toLowerCase() === 'stop') {
      games.stop(client, message.channelId);
      return respond(message, '🛑 Partie arrêtée.', { deleteAfter: 4000 });
    }

    const game = {
      type: 'pendu',
      mot: MOTS[Math.floor(Math.random() * MOTS.length)],
      trouvees: new Set(),
      utilisees: new Set(),
      erreurs: 0,
      fin: null,
      accept(c) {
        return c === 'stop' || (/^[a-z]$/.test(c) && !this.utilisees.has(c));
      },
      async play(c) {
        if (c === 'stop') {
          this.fin = `🛑 Abandon : c'était « ${this.mot} ».`;
          return 'end';
        }
        this.utilisees.add(c);
        if (this.mot.includes(c)) this.trouvees.add(c);
        else this.erreurs++;
        if ([...this.mot].every((l) => this.trouvees.has(l))) {
          this.fin = '🏆 Bravo, mot trouvé !';
          return 'end';
        }
        if (this.erreurs >= ESSAIS) {
          this.fin = `💀 Perdu : c'était « ${this.mot} ».`;
          return 'end';
        }
        return 'continue';
      },
      render: dessiner
    };

    game.board = await respond(message, dessiner(game));
    games.start(client, message.channelId, game);
  }
};
