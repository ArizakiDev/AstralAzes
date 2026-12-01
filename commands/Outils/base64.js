'use strict';

const { respond, ansiBlock, kv } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');

module.exports = {
  name: 'base64',
  aliases: ['b64'],
  description: 'Encode ou décode du Base64.',
  usage: 'base64 <enc|dec> <texte>',

  async execute(client, message, args) {
    const mode = (args[0] || '').toLowerCase();
    const texte = args.slice(1).join(' ');
    if (!['enc', 'dec'].includes(mode) || !texte) return usageError(client, message, this);

    const resultat = mode === 'enc' ? Buffer.from(texte, 'utf8').toString('base64') : Buffer.from(texte, 'base64').toString('utf8');
    if (!resultat) return errorBox(message, 'Entrée invalide.');
    return respond(message, ansiBlock([kv('Mode', mode === 'enc' ? 'encodage' : 'décodage', 10), kv('Résultat', resultat.replace(/```/g, "'''").slice(0, 1500), 10)]));
  }
};
