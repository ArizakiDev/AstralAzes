'use strict';

const { respond } = require('../../utils/helpers');

const ROASTS = [
  'Ton code compile du premier coup ? Menteur.',
  'Tu es la preuve qu\'un CTRL+Z ne règle pas tout.',
  'Ta connexion est si lente que même le ping prend des vacances.',
  'Tu fais passer un « Hello World » pour un projet de fin d\'études.',
  'Tu es le genre à lire la FAQ… après avoir posé la question.',
  'Même Clippy ne voulait pas t\'aider.',
  'Tu procrastines tellement que ta to-do list a une to-do list.'
];

module.exports = {
  name: 'roast',
  aliases: ['clash'],
  description: 'Une petite pique amicale (optionnellement adressée à quelqu\'un).',
  usage: 'roast [cible]',

  async execute(client, message, args) {
    const cible = args.join(' ');
    const pique = ROASTS[Math.floor(Math.random() * ROASTS.length)];
    return respond(message, `🔥 ${cible ? `${cible} : ` : ''}${pique}`);
  }
};
