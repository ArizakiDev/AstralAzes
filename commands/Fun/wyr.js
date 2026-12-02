'use strict';

const { respond } = require('../../utils/helpers');

const DILEMMES = [
  ['ne plus jamais utiliser de clavier', 'ne plus jamais utiliser de souris'],
  ['avoir toujours 1 % de batterie', 'avoir toujours un wifi instable'],
  ['pouvoir voler mais lentement', 'courir à 100 km/h mais sans pouvoir t\'arrêter'],
  ['connaître la date de ta mort', 'connaître la cause de ta mort'],
  ['ne manger que des pâtes', 'ne manger que du riz'],
  ['vivre sans musique', 'vivre sans films ni séries'],
  ['toujours dire ce que tu penses', 'ne jamais pouvoir mentir'],
  ['avoir un bug en production le vendredi soir', 'tout perdre faute de sauvegarde'],
  ['parler toutes les langues', 'jouer de tous les instruments'],
  ['voyager dans le passé', 'voyager dans le futur']
];

module.exports = {
  name: 'wyr',
  aliases: ['tuprefere', 'dilemme'],
  description: 'Un dilemme « tu préfères... ? ». Réagis avec 🅰️ ou 🅱️.',
  usage: 'wyr',

  async execute(client, message) {
    const [a, b] = DILEMMES[Math.floor(Math.random() * DILEMMES.length)];
    return respond(message, `🤔 **Tu préfères...**\n🅰️ ${a}\n🅱️ ${b}`);
  }
};
