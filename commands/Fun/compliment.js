'use strict';

const { respond } = require('../../utils/helpers');

const COMPLIMENTS = [
  'Tu as le don de rendre les choses compliquées simples.',
  'Ta présence change l\'ambiance, dans le bon sens.',
  'Tu as un humour qui mérite d\'être mieux connu.',
  'On sent que tu fais les choses avec soin.',
  'Tu es le genre de personne qu\'on est content de croiser.',
  'Ta curiosité est contagieuse.',
  'Tu as de bonnes idées, et en plus tu les écoutes chez les autres.',
  'Quand tu t\'y mets, ça avance vite.',
  'Tu as une énergie qui donne envie de s\'y mettre aussi.',
  'Ton avis compte, et ça se voit.'
];

module.exports = {
  name: 'compliment',
  aliases: ['gentil2', 'flatter'],
  description: 'Un compliment au hasard, pour toi ou pour quelqu\'un.',
  usage: 'compliment [cible]',

  async execute(client, message, args) {
    const cible = args.join(' ').trim();
    const phrase = COMPLIMENTS[Math.floor(Math.random() * COMPLIMENTS.length)];
    return respond(message, `💐 ${cible ? `${cible} : ` : ''}${phrase}`);
  }
};
