'use strict';

const { ActionQueue, respond, ansiBlock, A, kv, title, log } = require('../../utils/helpers');

module.exports = {
  sensitive: true,
  name: 'leaveall',
  aliases: ['quittertout'],
  description: 'Quitte TOUS les serveurs que tu ne possèdes pas (sauf les IDs à garder). Sans "confirm" : simple aperçu.',
  usage: 'leaveall [confirm] [idAGarder ...]',

  async execute(client, message, args) {
    const confirme = (args[0] || '').toLowerCase() === 'confirm';
    const garder = new Set(args.filter((a) => /^\d{15,25}$/.test(a)));
    const cibles = [...client.guilds.cache.values()].filter((g) => g.ownerId !== client.user.id && !garder.has(g.id));

    if (!confirme) {
      return respond(message, ansiBlock([title('LEAVEALL - APERÇU'), kv('À quitter', `${cibles.length} serveur(s)`), kv('Exemples', cibles.slice(0, 5).map((g) => g.name).join(', ') || '—'), `${A.yellow}Relance : ${client.prefix}leaveall confirm [idAGarder ...]${A.reset}`]));
    }

    const queue = new ActionQueue(client.config.rateLimit.bulkDelayMs, client.config.rateLimit.jitterMs, 'close');
    let ok = 0;
    let echecs = 0;
    for (const g of cibles) {
      try {
        await queue.add(() => g.leave());
        ok++;
      } catch (err) {
        echecs++;
        log.warn(`leaveall ${g.name} : ${err.message}`);
      }
    }
    return respond(message, ansiBlock([title('LEAVEALL TERMINÉ'), kv('Quittés', ok), kv('Échecs', echecs), kv('Conservés', client.guilds.cache.size)]));
  }
};
