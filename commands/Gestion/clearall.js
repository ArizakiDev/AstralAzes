'use strict';

const { ActionQueue, sleep, respond, ansiBlock, A, log } = require('../../utils/helpers');
const { errorBox } = require('../../utils/cmdutil');

module.exports = {
  sensitive: true,
  name: 'clearall',
  aliases: ['wipe'],
  description: 'Supprime TOUS tes messages d\'un salon/DM (courant ou ID donné), par lots de 100.',
  usage: 'clearall [ID du salon]',

  async execute(client, message, args) {
    if (client.state.clear && client.state.clear.active) return errorBox(message, 'Un nettoyage est déjà en cours (stopclear pour l\'arrêter).');

    // Salon cible : argument ou salon courant
    let channel = message.channel;
    if (args[0]) {
      channel = client.channels.cache.get(args[0]) || (await client.channels.fetch(args[0]).catch(() => null));
      if (!channel || !channel.messages) return errorBox(message, 'Salon introuvable ou inaccessible.');
    }

    const rl = client.config.rateLimit;
    client.state.clear = { active: true, stop: false };
    const queue = new ActionQueue(rl.deleteDelayMs, rl.jitterMs, 'delete');

    let supprimes = 0;
    let echecs = 0;
    let before;
    let vides = 0;

    await respond(message, ansiBlock([`${A.yellow}Nettoyage en cours... (stopclear pour interrompre)${A.reset}`]));

    try {
      while (!client.state.clear.stop) {
        const opts = { limit: 100 };
        if (before) opts.before = before;
        const lot = await client.governor.schedule('read', () => channel.messages.fetch(opts));
        if (!lot.size) break; // historique épuisé
        before = lot.last().id;

        const miens = [...lot.values()].filter((m) => m.author.id === client.user.id && m.id !== message.id && !m.system);
        if (!miens.length) {
          vides++;
          continue;
        }

        for (const m of miens) {
          if (client.state.clear.stop) break;
          try {
            await queue.add(() => m.delete());
            supprimes++;
          } catch {
            echecs++;
          }
          if (supprimes % 15 === 0 && supprimes > 0) {
            await respond(message, ansiBlock([`${A.yellow}Nettoyage : ${supprimes} supprimé(s)...${A.reset}`])).catch(() => {});
          }
        }
      }
    } finally {
      const interrompu = client.state.clear.stop;
      client.state.clear.active = false;
      log.success(`clearall : ${supprimes} supprimé(s), ${echecs} échec(s)${interrompu ? ' (interrompu)' : ''}.`);
      await respond(
        message,
        ansiBlock([`${A.green}✔ ${supprimes} message(s) supprimé(s)${interrompu ? ' (interrompu)' : ''}${echecs ? `${A.red} - ${echecs} échec(s)` : ''}${A.reset}`]),
        { deleteAfter: 5000 }
      ).catch(() => {});
    }
  }
};
