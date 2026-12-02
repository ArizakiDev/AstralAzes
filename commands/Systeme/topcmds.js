'use strict';

const { respond, ansiBlock, A, title } = require('../../utils/helpers');
const { errorBox } = require('../../utils/cmdutil');
const usage = require('../../utils/usage');

module.exports = {
  name: 'topcmds',
  aliases: ['usage', 'classement'],
  description: 'Tes commandes les plus utilisées (compteur dans data/usage.json).',
  usage: 'topcmds [nombre=10]',

  async execute(client, message, args) {
    const n = Math.min(Math.max(parseInt(args[0], 10) || 10, 1), 20);
    const top = usage.top(n);
    if (!top.length) return errorBox(message, 'Pas encore de statistiques.');
    const max = top[0][1];
    return respond(message, ansiBlock([title('COMMANDES LES PLUS UTILISÉES'), ...top.map(([nom, c], i) => `${A.gray}${String(i + 1).padStart(2)}. ${A.cyan}${nom.padEnd(14)}${A.pink}${'█'.repeat(Math.max(1, Math.round((c / max) * 14)))} ${A.white}${c}${A.reset}`)]));
  }
};
