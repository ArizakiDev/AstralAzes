'use strict';

const { ActionQueue, sleep, respond, ansiBlock, A, log } = require('../../utils/helpers');
const { usageError } = require('../../utils/cmdutil');

module.exports = {
  sensitive: true,
  name: 'purge',
  aliases: ['clear'],
  description: 'Supprime tes X derniers messages dans le salon courant.',
  usage: 'purge <nombre (1-500)>',

  async execute(client, message, args) {
    const n = parseInt(args[0], 10);
    if (!n || n < 1 || n > 500) return usageError(client, message, this);

    const rl = client.config.rateLimit;
    await respond(message, ansiBlock([`${A.yellow}Recherche de tes ${n} derniers messages...${A.reset}`]));

    // Collecte : on remonte l'historique par lots de 100
    const cibles = [];
    let before = message.id;
    for (let page = 0; page < 20 && cibles.length < n; page++) {
      const lot = await client.governor.schedule('read', () => message.channel.messages.fetch({ limit: 100, before }));
      if (!lot.size) break;
      before = lot.last().id; // le plus ancien du lot
      for (const m of lot.values()) {
        if (m.author.id === client.user.id && !m.system) cibles.push(m);
        if (cibles.length >= n) break;
      }
    }

    // Suppression avec file d'attente (délai dynamique)
    const queue = new ActionQueue(rl.deleteDelayMs, rl.jitterMs, 'delete');
    let supprimes = 0;
    let echecs = 0;
    await Promise.all(
      cibles.map((m) =>
        queue
          .add(() => m.delete())
          .then(() => supprimes++)
          .catch(() => echecs++)
      )
    );

    log.success(`purge : ${supprimes} message(s) supprimé(s), ${echecs} échec(s).`);
    await respond(
      message,
      ansiBlock([`${A.green}✔ ${supprimes} message(s) supprimé(s)${echecs ? `${A.red} (${echecs} échec(s))` : ''}${A.reset}`]),
      { deleteAfter: 4000 }
    );
  }
};
