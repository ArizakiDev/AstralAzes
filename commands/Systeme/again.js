'use strict';

const { errorBox } = require('../../utils/cmdutil');

module.exports = {
  name: 'again',
  aliases: ['!!', 'encore', 'redo'],
  description: 'Relance la dernière commande exécutée (avec les mêmes arguments).',
  usage: 'again',

  async execute(client, message) {
    const derniere = client.state.lastCommand;
    if (!derniere) return errorBox(message, 'Aucune commande à répéter.');
    const cmd = client.commands.get(derniere.name);
    if (!cmd) return errorBox(message, `La commande ${derniere.name} n'existe plus.`);
    return cmd.execute(client, message, [...derniere.args]);
  }
};
