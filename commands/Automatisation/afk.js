'use strict';

const { respond, ansiBlock, A } = require('../../utils/helpers');

module.exports = {
  name: 'afk',
  description: 'Active le mode AFK : réponses automatiques aux mentions/DM (désactivé dès que tu écris).',
  usage: 'afk [raison]',

  async execute(client, message, args) {
    const afk = client.state.afk;
    afk.active = true;
    afk.reason = args.join(' ') || client.config.afk.defaultReason;
    afk.since = Date.now();
    afk.cooldowns.clear();
    return respond(message, ansiBlock([`${A.green}✔ Mode AFK activé${A.gray} - ${afk.reason}${A.reset}`]), { deleteAfter: 5000 });
  }
};
