'use strict';

const { respond } = require('../../utils/helpers');
const { usageError } = require('../../utils/cmdutil');

const COUPS = { pierre: '🪨', feuille: '📄', ciseaux: '✂️' };
const BAT = { pierre: 'ciseaux', feuille: 'pierre', ciseaux: 'feuille' };

module.exports = {
  name: 'rps',
  aliases: ['pfc'],
  description: 'Pierre-feuille-ciseaux contre le script.',
  usage: 'rps <pierre|feuille|ciseaux>',

  async execute(client, message, args) {
    const joueur = (args[0] || '').toLowerCase();
    if (!COUPS[joueur]) return usageError(client, message, this);
    const noms = Object.keys(COUPS);
    const bot = noms[Math.floor(Math.random() * noms.length)];
    const issue = joueur === bot ? 'Égalité !' : BAT[joueur] === bot ? 'Tu gagnes !' : 'Tu perds !';
    return respond(message, `${COUPS[joueur]} vs ${COUPS[bot]} - **${issue}**`);
  }
};
