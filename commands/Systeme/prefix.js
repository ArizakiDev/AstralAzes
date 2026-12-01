'use strict';

const { respond, ansiBlock, A } = require('../../utils/helpers');
const { errorBox } = require('../../utils/cmdutil');
const { saveConfig } = require('../../utils/configstore');

module.exports = {
  sensitive: true,
  name: 'prefix',
  aliases: ['setprefix'],
  description: 'Affiche ou change le préfixe (enregistré dans config.json, effet immédiat).',
  usage: 'prefix [nouveau]',

  async execute(client, message, args) {
    const nouveau = args[0];
    if (!nouveau) return respond(message, ansiBlock([`${A.cyan}Préfixe actuel${A.gray}: ${A.white}${client.prefix}${A.reset}`]));
    if (nouveau.length > 3 || /[\s`\\]/.test(nouveau)) return errorBox(message, 'Préfixe invalide (1 à 3 caractères, sans espace ni ` ou \\).');
    client.prefix = nouveau;
    client.config.prefix = nouveau;
    saveConfig(client);
    return respond(message, ansiBlock([`${A.green}✔ Préfixe : ${nouveau}${A.reset}`]), { deleteAfter: 6000 });
  }
};
