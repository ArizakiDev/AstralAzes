'use strict';

const crypto = require('crypto');
const { respond, ansiBlock, kv } = require('../../utils/helpers');

const CARACTERES = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()-_=+';

module.exports = {
  name: 'password',
  aliases: ['mdp', 'pwd'],
  description: 'Génère un mot de passe aléatoire sûr (8 à 64 caractères). Le message est supprimé après 30 s.',
  usage: 'password [longueur=20]',

  async execute(client, message, args) {
    const longueur = Math.min(Math.max(parseInt(args[0], 10) || 20, 8), 64);
    const mdp = Array.from({ length: longueur }, () => CARACTERES[crypto.randomInt(CARACTERES.length)]).join('');
    return respond(message, ansiBlock([kv('Mot de passe', mdp, 14), kv('Longueur', longueur, 14)]), { deleteAfter: 30000 });
  }
};
