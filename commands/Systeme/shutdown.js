'use strict';

const { sleep, respond, ansiBlock, A, log } = require('../../utils/helpers');

module.exports = {
  sensitive: true,
  name: 'shutdown',
  aliases: ['stopbot', 'exit'],
  description: 'Arrête proprement le script (start.bat ne le relancera pas).',
  usage: 'shutdown',

  async execute(client, message) {
    const sent = await respond(message, ansiBlock([`${A.yellow}⏻ Arrêt du script...${A.reset}`]));
    log.info('Arrêt demandé via la commande shutdown.');

    // Interrompt les boucles en cours (spam / clearall) et annule les rappels
    client.state.spam.stop = true;
    if (client.state.clear) client.state.clear.stop = true;
    for (const r of client.state.reminders.values()) clearTimeout(r.timeout);

    await sleep(1000);
    await sent.delete().catch(() => {});
    client.destroy();
    process.exit(0); // code 0 = arrêt volontaire
  }
};
