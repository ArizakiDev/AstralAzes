'use strict';

const { respond, ansiBlock, A, title, moment } = require('../../utils/helpers');
const { errorBox } = require('../../utils/cmdutil');
const audit = require('../../utils/audit');

module.exports = {
  name: 'audit',
  aliases: ['auditlog'],
  description: 'Affiche le journal d\'audit : commandes sensibles exécutées (logs/audit.log).',
  usage: 'audit [nombre=10]',

  async execute(client, message, args) {
    const n = Math.min(Math.max(parseInt(args[0], 10) || 10, 1), 25);
    const entrees = audit.tail(n);
    if (!entrees.length) return errorBox(message, 'Journal vide.');
    return respond(message, ansiBlock([title('JOURNAL D\'AUDIT'), ...entrees.map((e) => `${A.gray}${moment(e.t).format('DD/MM HH:mm:ss')} ${A.yellow}${e.action} ${A.white}${e.detail.slice(0, 70)}${A.reset}`)]));
  }
};
