'use strict';

const { respond, ansiBlock, kv, title } = require('../../utils/helpers');

module.exports = {
  name: 'cmds',
  aliases: ['commands'],
  description: 'Nombre de commandes par catégorie et commandes désactivées.',
  usage: 'cmds',

  async execute(client, message) {
    const cats = {};
    for (const cmd of client.commands.values()) cats[cmd.category] = (cats[cmd.category] || 0) + 1;
    const disabled = (client.config.traffic && client.config.traffic.disabledCommands) || [];
    const lines = Object.entries(cats).sort().map(([k, v]) => kv(k, v, 16));
    return respond(
      message,
      ansiBlock([title(`${client.commands.size} commandes`), ...lines, kv('Désactivées', disabled.join(', ') || 'aucune', 16)])
    );
  }
};
