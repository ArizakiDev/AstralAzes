'use strict';

const { respond, ansiBlock, A, kv, title } = require('../../utils/helpers');
const { applyRpc } = require('../../utils/rpc');
const profiles = require('../../utils/rpcprofiles');
const { usageError, errorBox } = require('../../utils/cmdutil');

module.exports = {
  name: 'rpcprofile',
  aliases: ['rpcp'],
  description: 'Profils Rich Presence créés avec RPC Studio (dossier rpc-profiles/).',
  usage: 'rpcprofile <list | use <nom> | save <nom> | show <nom>>',

  async execute(client, message, args) {
    const sub = (args[0] || '').toLowerCase();
    const name = args[1];

    if (sub === 'list') {
      const all = profiles.list();
      return respond(message, ansiBlock([title(`PROFILS RPC (${all.length})`), ...(all.length ? all.map((n) => `${A.white}${n}${A.reset}`) : [`${A.gray}Aucun profil : crée-en un avec RPC Studio.${A.reset}`])]), { deleteAfter: 30000 });
    }

    if (sub === 'save' && name) {
      try {
        const n = profiles.save(name, client.config.rpc);
        return respond(message, ansiBlock([`${A.green}✔ Configuration actuelle enregistrée dans le profil ${n}.${A.reset}`]), { deleteAfter: 5000 });
      } catch (err) {
        return errorBox(message, err.message);
      }
    }

    if ((sub === 'use' || sub === 'show') && name) {
      let cfg;
      try {
        cfg = profiles.load(name);
      } catch (err) {
        return errorBox(message, `Profil illisible : ${err.message}`);
      }
      if (!cfg) return errorBox(message, 'Profil introuvable (rpcprofile list).');

      if (sub === 'show') {
        return respond(message, ansiBlock([title(`PROFIL ${name}`), kv('Type', cfg.type), kv('Titre', cfg.name), kv('Détails', cfg.details || '-'), kv('État', cfg.state || '-'), kv('Boutons', (cfg.buttons || []).map((b) => b.label).join(', ') || '-')]), { deleteAfter: 30000 });
      }
      try {
        await applyRpc(client, cfg);
        return respond(message, ansiBlock([`${A.green}✔ Profil ${name} appliqué (temporaire : config.json inchangé).${A.reset}`]), { deleteAfter: 5000 });
      } catch (err) {
        return errorBox(message, err.message);
      }
    }

    return usageError(client, message, this);
  }
};
