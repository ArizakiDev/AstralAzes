'use strict';

const { respond, ansiBlock, A } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');
const { saveConfig } = require('../../utils/configstore');

module.exports = {
  sensitive: true,
  name: 'enable',
  aliases: ['activer'],
  description: 'Réactive une commande désactivée.',
  usage: 'enable <commande>',

  async execute(client, message, args) {
    const nom = (args[0] || '').toLowerCase();
    if (!nom) return usageError(client, message, this);
    const liste = (client.config.traffic.disabledCommands = client.config.traffic.disabledCommands || []);
    const reel = client.aliases.get(nom) || nom;
    if (!liste.includes(reel)) return errorBox(message, `« ${nom} » n'est pas désactivée.`);
    client.config.traffic.disabledCommands = liste.filter((c) => c !== reel);
    saveConfig(client);
    return respond(message, ansiBlock([`${A.green}✔ ${reel} réactivée.${A.reset}`]), { deleteAfter: 5000 });
  }
};
