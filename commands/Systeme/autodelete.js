'use strict';

const { respond, ansiBlock, A, kv, title } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');
const { saveConfig } = require('../../utils/configstore');

module.exports = {
  name: 'autodelete',
  aliases: ['autodel'],
  description: 'Supprime automatiquement la réponse de tes commandes après N secondes (0 = désactivé). Catégories exclues possibles.',
  usage: 'autodelete [secondes | off | exclude <catégorie> | include <catégorie>]',

  async execute(client, message, args) {
    const cfg = (client.config.autodelete = client.config.autodelete || { seconds: 0, excludeCategories: [] });
    cfg.excludeCategories = cfg.excludeCategories || [];
    const sub = (args[0] || '').toLowerCase();

    if (!sub) {
      return respond(message, ansiBlock([title('AUTODELETE'), kv('Délai', cfg.seconds > 0 ? `${cfg.seconds} s` : 'désactivé'), kv('Exclues', cfg.excludeCategories.join(', ') || '—')]));
    }
    if (sub === 'off') cfg.seconds = 0;
    else if (sub === 'exclude' || sub === 'include') {
      const cat = [...new Set([...client.commands.values()].map((c) => c.category))].find((c) => c.toLowerCase() === (args[1] || '').toLowerCase());
      if (!cat) return errorBox(message, 'Catégorie inconnue.');
      cfg.excludeCategories = sub === 'exclude' ? [...new Set([...cfg.excludeCategories, cat])] : cfg.excludeCategories.filter((c) => c !== cat);
    } else {
      const s = parseInt(sub, 10);
      if (!(s >= 0 && s <= 3600)) return usageError(client, message, this);
      cfg.seconds = s;
    }
    saveConfig(client);
    return respond(message, ansiBlock([`${A.green}✔ Autodelete : ${cfg.seconds > 0 ? `${cfg.seconds} s` : 'désactivé'}${A.reset}`]), { deleteAfter: 5000 });
  }
};
