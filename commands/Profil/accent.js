'use strict';

const { respond, ansiBlock, A } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');

module.exports = {
  sensitive: true,
  name: 'accent',
  aliases: ['accentcolor', 'couleurprofil'],
  description: 'Change la couleur d\'accent de ton profil (hex) ou la retire avec "reset".',
  usage: 'accent <#rrggbb | reset>',

  async execute(client, message, args) {
    const v = (args[0] || '').trim();
    if (!v) return usageError(client, message, this);
    const reset = v.toLowerCase() === 'reset';
    if (!reset && !/^#?[0-9a-f]{6}$/i.test(v)) return usageError(client, message, this);
    try {
      await client.governor.schedule('edit', () => client.user.setAccentColor(reset ? null : (v.startsWith('#') ? v : `#${v}`)));
      return respond(message, ansiBlock([`${A.green}✔ Couleur d'accent ${reset ? 'retirée' : 'mise à jour'}.${A.reset}`]), { deleteAfter: 5000 });
    } catch (err) {
      return errorBox(message, `Échec : ${err.message}`);
    }
  }
};
