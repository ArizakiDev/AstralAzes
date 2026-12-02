'use strict';

const { respond, ansiBlock, A, kv, moment } = require('../../utils/helpers');
const afkState = require('../../utils/afk');

module.exports = {
  name: 'afk',
  description: 'Mode AFK : réponses automatiques aux mentions et DM. Se coupe quand tu écris un message normal, ou avec "afk off".',
  usage: 'afk [raison] | afk off | afk status',

  async execute(client, message, args) {
    const afk = client.state.afk;
    const sub = (args[0] || '').toLowerCase();

    if (sub === 'off') {
      afk.active = false;
      afk.cooldowns.clear();
      afkState.save(afk);
      return respond(message, ansiBlock([`${A.green}✔ Mode AFK désactivé.${A.reset}`]), { deleteAfter: 4000 });
    }

    if (sub === 'status') {
      if (!afk.active) return respond(message, ansiBlock([`${A.gray}Mode AFK inactif.${A.reset}`]), { deleteAfter: 5000 });
      return respond(message, ansiBlock([kv('AFK', 'actif', 8), kv('Raison', afk.reason, 8), kv('Depuis', moment(afk.since).fromNow(true), 8)]), { deleteAfter: 8000 });
    }

    afk.active = true;
    afk.reason = args.join(' ') || client.config.afk.defaultReason;
    afk.since = Date.now();
    afk.cooldowns.clear();
    afkState.save(afk);
    return respond(message, ansiBlock([`${A.green}✔ Mode AFK activé${A.gray} - ${afk.reason}${A.reset}`]), { deleteAfter: 5000 });
  }
};
