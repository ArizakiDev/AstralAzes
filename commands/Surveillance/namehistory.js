'use strict';

const { respond, ansiBlock, A, title, moment } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');
const logger = require('../../utils/logger');

module.exports = {
  name: 'namehistory',
  aliases: ['nh', 'historique'],
  description: 'Historique des changements de nom / pseudo / avatar d\'un ami (issu des logs « profiles »).',
  usage: 'namehistory <@ami | id | nom>',

  async execute(client, message, args) {
    const terme = (args[0] || '').replace(/[<@!>]/g, '').trim();
    if (!terme) return usageError(client, message, this);
    const res = logger.search(terme, 'profiles', 12);
    if (!res || !res.length) return errorBox(message, 'Aucun changement enregistré (seuls tes amis sont suivis, depuis l\'activation des logs).');
    return respond(message, ansiBlock([title(`HISTORIQUE « ${terme} »`), ...res.map((e) => `${A.gray}${moment(e.t).format('DD/MM/YY HH:mm')} ${A.white}${e.summary}${A.reset}`)]));
  }
};
