'use strict';

const { respond } = require('../../utils/helpers');
const { errorBox } = require('../../utils/cmdutil');
const { getJson } = require('../../utils/web');

const decode = (s) => s.replace(/&quot;/g, '"').replace(/&#039;/g, '\'').replace(/&amp;/g, '&').replace(/&eacute;/g, 'é').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&ldquo;|&rdquo;/g, '"').replace(/&#?\w+;/g, '');

module.exports = {
  name: 'trivia',
  aliases: ['quiz'],
  description: 'Question de culture générale (Open Trivia DB) ; la réponse est en spoiler.',
  usage: 'trivia',

  async execute(client, message) {
    try {
      const d = await getJson('https://opentdb.com/api.php?amount=1');
      const q = d.results && d.results[0];
      if (!q) throw new Error('aucune question');
      const choix = [...q.incorrect_answers, q.correct_answer].sort(() => Math.random() - 0.5).map(decode);
      const lettres = 'ABCD';
      const bonne = lettres[choix.indexOf(decode(q.correct_answer))];
      const options = q.type === 'boolean' ? 'Vrai / Faux' : choix.map((c, i) => `**${lettres[i]}.** ${c}`).join('\n');
      return respond(message, `🧠 **${decode(q.category)}** (${q.difficulty})\n${decode(q.question)}\n${options}\n||Réponse : ${q.type === 'boolean' ? decode(q.correct_answer) : `${bonne}. ${decode(q.correct_answer)}`}||`);
    } catch (err) {
      return errorBox(message, `Trivia indisponible : ${err.message}`);
    }
  }
};
