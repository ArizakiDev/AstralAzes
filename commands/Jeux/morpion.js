'use strict';

const { respond } = require('../../utils/helpers');
const games = require('../../utils/games');

const LIGNES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const CHIFFRES = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣'];

const gagnant = (b) => {
  for (const [x, y, z] of LIGNES) if (b[x] && b[x] === b[y] && b[x] === b[z]) return b[x];
  return b.every(Boolean) ? 'nul' : null;
};

// Minimax complet (9 cases : instantané). Renvoie { score, coup } pour le joueur `qui`.
function minimax(b, qui) {
  const g = gagnant(b);
  if (g === 'O') return { score: 1 };
  if (g === 'X') return { score: -1 };
  if (g === 'nul') return { score: 0 };
  let meilleur = { score: qui === 'O' ? -2 : 2, coup: -1 };
  for (let i = 0; i < 9; i++) {
    if (b[i]) continue;
    b[i] = qui;
    const { score } = minimax(b, qui === 'O' ? 'X' : 'O');
    b[i] = null;
    if (qui === 'O' ? score > meilleur.score : score < meilleur.score) meilleur = { score, coup: i };
  }
  return meilleur;
}

function dessiner(game) {
  const b = game.board_;
  const ligne = (r) => [0, 1, 2].map((c) => (b[r * 3 + c] === 'X' ? '❌' : b[r * 3 + c] === 'O' ? '⭕' : CHIFFRES[r * 3 + c])).join('');
  const etat = game.fin ? game.fin : 'À toi (❌) : envoie un chiffre de 1 à 9 · `stop` pour abandonner';
  return `**Morpion** vs IA\n${ligne(0)}\n${ligne(1)}\n${ligne(2)}\n${etat}`;
}

module.exports = {
  name: 'morpion',
  aliases: ['tictactoe', 'ttt'],
  description: 'Morpion contre une IA invincible (au mieux : match nul). Tes coups (1-9) sont envoyés dans le salon puis supprimés.',
  usage: 'morpion [stop]',

  async execute(client, message, args) {
    if ((args[0] || '').toLowerCase() === 'stop') {
      games.stop(client, message.channelId);
      return respond(message, '🛑 Partie arrêtée.', { deleteAfter: 4000 });
    }

    const game = {
      type: 'morpion',
      board_: Array(9).fill(null),
      fin: null,
      accept(c) {
        return c === 'stop' || (/^[1-9]$/.test(c) && !this.board_[parseInt(c, 10) - 1]);
      },
      async play(c) {
        if (c === 'stop') {
          this.fin = '🛑 Partie abandonnée.';
          return 'end';
        }
        this.board_[parseInt(c, 10) - 1] = 'X';
        let g = gagnant(this.board_);
        if (!g) {
          const { coup } = minimax(this.board_, 'O');
          this.board_[coup] = 'O';
          g = gagnant(this.board_);
        }
        if (g) {
          this.fin = g === 'X' ? '🏆 Tu as gagné !' : g === 'O' ? '🤖 L\'IA gagne.' : '🤝 Match nul.';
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
