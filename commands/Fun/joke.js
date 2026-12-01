'use strict';

const { respond } = require('../../utils/helpers');

const BLAGUES = [
  'Pourquoi les développeurs confondent Halloween et Noël ? Parce que 31 oct = 25 déc.',
  'Un SQL entre dans un bar, s\'approche de deux tables et demande : « Je peux vous JOINdre ? »',
  'Il y a 10 types de personnes : celles qui comprennent le binaire et les autres.',
  'Mon code ne marche pas, je ne sais pas pourquoi. Mon code marche, je ne sais pas pourquoi.',
  'Pourquoi les plongeurs plongent-ils toujours en arrière ? Parce que sinon ils tombent dans le bateau.',
  'Qu\'est-ce qu\'un crocodile qui surveille la pharmacie ? Un Lacoste garde.',
  'Pourquoi Node.js est-il toujours en retard ? Il attend la fin de sa promesse.',
  'Combien de programmeurs faut-il pour changer une ampoule ? Aucun, c\'est un problème matériel.',
  'Un bug est entré dans un bar. Le serveur a planté.',
  'Le meilleur commentaire de code : // ne touche pas à ça, ça marche.'
];

module.exports = {
  name: 'joke',
  aliases: ['blague'],
  description: 'Une blague aléatoire.',
  usage: 'joke',

  async execute(client, message) {
    return respond(message, `😄 ${BLAGUES[Math.floor(Math.random() * BLAGUES.length)]}`);
  }
};
