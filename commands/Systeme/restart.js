'use strict';

const { sleep, respond, ansiBlock, A, log } = require('../../utils/helpers');

module.exports = {
  sensitive: true,
  name: 'restart',
  aliases: ['reboot'],
  description: 'Redémarre le script (nécessite start.bat pour la relance automatique).',
  usage: 'restart',

  async execute(client, message) {
    const sent = await respond(message, ansiBlock([`${A.yellow}↻ Redémarrage...${A.reset}`]));
    log.info('Redémarrage demandé via la commande restart.');

    client.state.spam.stop = true;
    if (client.state.clear) client.state.clear.stop = true;
    for (const r of client.state.reminders.values()) clearTimeout(r.timeout);

    await sleep(1000);
    await sent.delete().catch(() => {});
    client.destroy();
    process.exit(3); // code 3 = redémarrage demandé (géré par start.bat)
  }
};
