'use strict';

const { ActionQueue, respond, ansiBlock, A, log } = require('../../utils/helpers');

module.exports = {
  name: 'dmclose',
  aliases: ['closedms'],
  description: 'Ferme tous les salons de messages privés ouverts (sans supprimer les conversations).',
  usage: 'dmclose',

  async execute(client, message) {
    const rl = client.config.rateLimit;
    const dms = client.channels.cache.filter((c) => c.type === 'DM' && c.id !== message.channel.id);
    const total = dms.size;
    const queue = new ActionQueue(rl.bulkDelayMs, rl.jitterMs, 'close');

    await respond(message, ansiBlock([`${A.yellow}Fermeture de ${total} DM(s)...${A.reset}`]));

    let ok = 0;
    let echecs = 0;
    await Promise.all(
      [...dms.values()].map((c) =>
        queue
          .add(() => c.delete())
          .then(() => ok++)
          .catch(() => echecs++)
      )
    );

    log.success(`dmclose : ${ok} DM fermé(s), ${echecs} échec(s).`);
    await respond(message, ansiBlock([`${A.green}✔ ${ok} DM fermé(s)${echecs ? `${A.red} - ${echecs} échec(s)` : ''}${A.reset}`]), { deleteAfter: 5000 });
  }
};
