'use strict';

const { respond, ansiBlock, A, kv } = require('../../utils/helpers');
const { applyRpc, clearRpc, TYPES_VALIDES } = require('../../utils/rpc');
const { usageError, errorBox } = require('../../utils/cmdutil');

module.exports = {
  name: 'rpc',
  description: 'Change la Rich Presence : rpc <PLAYING|STREAMING|LISTENING|WATCHING|COMPETING> <texte>, ou "rpc off" / "rpc reset".',
  usage: 'rpc <type> <texte> | rpc off | rpc reset',

  async execute(client, message, args) {
    const sub = (args[0] || '').toLowerCase();
    if (!sub) return usageError(client, message, this);

    if (sub === 'off') {
      clearRpc(client);
      return respond(message, ansiBlock([`${A.green}✔ Rich Presence retirée.${A.reset}`]), { deleteAfter: 4000 });
    }

    // Restaure la configuration de config.json
    if (sub === 'reset') {
      try {
        await applyRpc(client, client.config.rpc);
        return respond(message, ansiBlock([`${A.green}✔ Rich Presence de config.json restaurée.${A.reset}`]), { deleteAfter: 4000 });
      } catch (err) {
        return errorBox(message, err.message);
      }
    }

    const type = sub.toUpperCase();
    const texte = args.slice(1).join(' ');
    if (!TYPES_VALIDES.includes(type) || !texte) return usageError(client, message, this);

    try {
      // On repart de la config (images, boutons, details) en remplaçant type et titre
      await applyRpc(client, { ...client.config.rpc, type, name: texte });
      return respond(message, ansiBlock([`${A.green}✔ Rich Presence mise à jour${A.reset}`, kv('Type', type), kv('Titre', texte)]), { deleteAfter: 5000 });
    } catch (err) {
      return errorBox(message, err.message);
    }
  }
};
