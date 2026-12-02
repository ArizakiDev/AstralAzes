'use strict';

const { respond, ansiBlock, A, kv, title } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');
const { saveConfig } = require('../../utils/configstore');

module.exports = {
  name: 'cooldown',
  aliases: ['cd2', 'delai'],
  description: 'Impose un délai minimum entre deux utilisations d\'une commande (en secondes, "off" pour retirer).',
  usage: 'cooldown <commande> <secondes|off> | cooldown list',

  async execute(client, message, args) {
    const map = (client.config.cooldowns = client.config.cooldowns || {});
    if (!args[0] || args[0].toLowerCase() === 'list') {
      const lignes = Object.entries(map).map(([c, s]) => kv(c, `${s} s`, 14));
      return respond(message, ansiBlock([title('COOLDOWNS'), ...(lignes.length ? lignes : [`${A.gray}Aucun.${A.reset}`])]));
    }

    const nom = args[0].toLowerCase();
    const cmd = client.commands.get(nom) || client.commands.get(client.aliases.get(nom));
    if (!cmd) return errorBox(message, `Commande inconnue : ${nom}`);
    const v = (args[1] || '').toLowerCase();
    if (!v) return usageError(client, message, this);

    if (v === 'off') delete map[cmd.name];
    else {
      const s = parseInt(v, 10);
      if (!(s >= 1 && s <= 86400)) return errorBox(message, 'Durée entre 1 et 86400 secondes.');
      map[cmd.name] = s;
    }
    saveConfig(client);
    return respond(message, ansiBlock([`${A.green}✔ ${cmd.name} : ${map[cmd.name] ? map[cmd.name] + ' s' : 'sans cooldown'}${A.reset}`]), { deleteAfter: 5000 });
  }
};
