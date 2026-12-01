'use strict';

const { respond, ansiBlock, A, kv, title } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');
const { saveConfig } = require('../../utils/configstore');

module.exports = {
  sensitive: true,
  name: 'alias',
  aliases: ['raccourci'],
  description: 'Crée tes propres raccourcis vers une commande (config.json > customAliases).',
  usage: 'alias add <raccourci> <commande> | alias del <raccourci> | alias list',

  async execute(client, message, args) {
    const sub = (args[0] || 'list').toLowerCase();
    const map = (client.config.customAliases = client.config.customAliases || {});

    if (sub === 'list') {
      const lignes = Object.entries(map).map(([a, c]) => kv(a, c, 14));
      return respond(message, ansiBlock([title('ALIAS PERSONNALISÉS'), ...(lignes.length ? lignes : [`${A.gray}Aucun.${A.reset}`])]));
    }
    if (sub === 'add') {
      const court = (args[1] || '').toLowerCase();
      const cible = (args[2] || '').toLowerCase();
      if (!court || !cible) return usageError(client, message, this);
      if (client.commands.has(court) || client.aliases.has(court)) return errorBox(message, `« ${court} » existe déjà.`);
      const reel = client.commands.has(cible) ? cible : client.aliases.get(cible);
      if (!reel) return errorBox(message, 'Commande cible inconnue.');
      map[court] = reel;
    } else if (sub === 'del') {
      if (!map[(args[1] || '').toLowerCase()]) return errorBox(message, 'Alias inconnu.');
      delete map[args[1].toLowerCase()];
    } else return usageError(client, message, this);

    saveConfig(client);
    return respond(message, ansiBlock([`${A.green}✔ Alias mis à jour.${A.reset}`]), { deleteAfter: 5000 });
  }
};
