'use strict';

const { respond, ansiBlock, kv, title } = require('../../utils/helpers');
const { errorBox } = require('../../utils/cmdutil');
const eco = require('../../utils/economy');

const METIERS = ['codé un bot Discord', 'réparé le wifi du voisin', 'livré des pizzas', 'corrigé un bug du vendredi soir', 'vendu des skins douteux', 'modéré un serveur toute la nuit', 'streamé devant 3 spectateurs'];
const DELAI = 30 * 60 * 1000;

module.exports = {
  name: 'work',
  aliases: ['travailler', 'job'],
  description: 'Travaille pour gagner un peu de monnaie locale (cooldown 30 min).',
  usage: 'work',

  async execute(client, message) {
    const e = eco.get();
    const attente = eco.reste(e.lastWork, DELAI);
    if (attente) return errorBox(message, `Tu es fatigué : reviens dans ${attente}.`);
    const gain = 20 + Math.floor(Math.random() * 61);
    e.balance += gain;
    e.lastWork = Date.now();
    e.worked++;
    eco.save(e);
    return respond(message, ansiBlock([title('TRAVAIL'), kv('Mission', `Tu as ${METIERS[Math.floor(Math.random() * METIERS.length)]}`, 8), kv('Gain', eco.fmt(gain), 8), kv('Solde', eco.fmt(e.balance), 8)]));
  }
};
