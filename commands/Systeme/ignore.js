'use strict';

const { respond, ansiBlock, A, kv, title, parseUserId } = require('../../utils/helpers');
const { usageError } = require('../../utils/cmdutil');
const { saveConfig } = require('../../utils/configstore');

module.exports = {
  name: 'ignore',
  aliases: ['ignorer', 'mute'],
  description: 'Utilisateurs ignorés : plus de réponse AFK, d\'auto-réponse ni de mot-clé déclenchés par eux.',
  usage: 'ignore add <@user|id> | del <@user|id> | list',

  async execute(client, message, args) {
    const users = (client.config.users = client.config.users || { ignored: [], allowed: [] });
    users.ignored = users.ignored || [];
    const sub = (args[0] || 'list').toLowerCase();

    if (sub === 'add' || sub === 'del') {
      const id = parseUserId(args[1]) || (message.mentions.users.first() || {}).id;
      if (!id) return usageError(client, message, this);
      users.ignored = sub === 'add' ? [...new Set([...users.ignored, id])] : users.ignored.filter((x) => x !== id);
      saveConfig(client);
      return respond(message, ansiBlock([`${A.green}✔ ${id} ${sub === 'add' ? 'ignoré' : 'n\'est plus ignoré'}.${A.reset}`]), { deleteAfter: 5000 });
    }
    if (sub !== 'list') return usageError(client, message, this);
    const lignes = users.ignored.map((id) => {
      const u = client.users.cache.get(id);
      return kv(u ? u.tag : id, u ? id : '(hors cache)', 22);
    });
    return respond(message, ansiBlock([title('UTILISATEURS IGNORÉS'), ...(lignes.length ? lignes : [`${A.gray}Aucun.${A.reset}`])]));
  }
};
