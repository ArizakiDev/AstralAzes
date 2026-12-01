'use strict';

const { respond } = require('../../utils/helpers');
const { usageError } = require('../../utils/cmdutil');

const VERITES = [
  'Quelle est ta plus grosse honte sur Discord ?',
  'Quel est le dernier mensonge que tu as dit ?',
  'Quelle appli ouvres-tu le plus souvent pour rien ?',
  'Quel est ton plus vieux souvenir d\'internet ?',
  'Qui stalkes-tu le plus sur les réseaux ?'
];
const ACTIONS = [
  'Change ton pseudo en « Patate » pendant 10 minutes.',
  'Envoie un message vocal en imitant un animal.',
  'Écris ton prochain message sans la lettre « e ».',
  'Fais un compliment sincère à la dernière personne qui a parlé.',
  'Raconte une blague nulle, et assume.'
];
const pick = (a) => a[Math.floor(Math.random() * a.length)];

module.exports = {
  name: 'truthdare',
  aliases: ['td'],
  description: 'Action ou vérité : tirage au sort si aucun choix.',
  usage: 'truthdare [truth|dare]',

  async execute(client, message, args) {
    let mode = (args[0] || '').toLowerCase();
    if (mode && !['truth', 'dare', 'verite', 'action'].includes(mode)) return usageError(client, message, this);
    if (!mode) mode = Math.random() < 0.5 ? 'truth' : 'dare';
    const verite = mode === 'truth' || mode === 'verite';
    return respond(message, verite ? `🎤 **Vérité** : ${pick(VERITES)}` : `🎯 **Action** : ${pick(ACTIONS)}`);
  }
};
