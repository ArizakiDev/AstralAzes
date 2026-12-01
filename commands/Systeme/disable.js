'use strict';

const { respond, ansiBlock, A } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');
const { saveConfig } = require('../../utils/configstore');

const PROTEGEES = ['disable', 'enable', 'reload', 'help', 'restart', 'shutdown'];

module.exports = {
  sensitive: true,
  name: 'disable',
  aliases: ['desactiver'],
  description: 'Désactive une commande (config.json > traffic.disabledCommands).',
  usage: 'disable <commande>',

  async execute(client, message, args) {
    const cmd = client.commands.get((args[0] || '').toLowerCase()) || client.commands.get(client.aliases.get((args[0] || '').toLowerCase()));
    if (!args[0]) return usageError(client, message, this);
    if (!cmd) return errorBox(message, 'Commande inconnue.');
    if (PROTEGEES.includes(cmd.name)) return errorBox(message, `« ${cmd.name} » ne peut pas être désactivée.`);
    const liste = (client.config.traffic.disabledCommands = client.config.traffic.disabledCommands || []);
    if (!liste.includes(cmd.name)) liste.push(cmd.name);
    saveConfig(client);
    return respond(message, ansiBlock([`${A.green}✔ ${cmd.name} désactivée.${A.reset}`]), { deleteAfter: 5000 });
  }
};
