'use strict';

const { respond, ansiBlock, A, kv, title, moment } = require('../../utils/helpers');
const { usageError } = require('../../utils/cmdutil');

const TYPES = { friends: [1, 'FRIEND'], blocked: [2, 'BLOCKED'], incoming: [3, 'PENDING_INCOMING'], outgoing: [4, 'PENDING_OUTGOING'] };

module.exports = {
  name: 'friends',
  aliases: ['amis'],
  description: 'Liste tes amis, utilisateurs bloqués et demandes en attente (lecture du cache local).',
  usage: 'friends [friends|blocked|incoming|outgoing] [page]',

  async execute(client, message, args) {
    const kind = (args[0] || '').toLowerCase();
    const cache = client.relationships.cache;

    if (!kind) {
      const count = (k) => cache.filter((t) => TYPES[k].includes(t)).size;
      return respond(message, ansiBlock([title('RELATIONS'), kv('Amis', count('friends'), 14), kv('Bloqués', count('blocked'), 14), kv('Demandes reçues', count('incoming'), 14), kv('Demandes envoyées', count('outgoing'), 14)]));
    }
    if (!TYPES[kind]) return usageError(client, message, this);

    const page = Math.max(parseInt(args[1], 10) || 1, 1);
    const ids = [...cache.filter((t) => TYPES[kind].includes(t)).keys()];
    const per = 15;
    const slice = ids.slice((page - 1) * per, page * per);
    const lines = slice.map((id) => {
      const u = client.users.cache.get(id);
      const since = client.relationships.sinceCache && client.relationships.sinceCache.get(id);
      const sinceTxt = since && since.getTime() > 0 ? ` ${A.gray}depuis ${moment(since).format('DD/MM/YYYY')}` : '';
      return `${A.white}${u ? u.tag : id}${sinceTxt}${A.reset}`;
    });
    return respond(message, ansiBlock([title(`${kind} (${ids.length}) - page ${page}/${Math.max(Math.ceil(ids.length / per), 1)}`), ...(lines.length ? lines : [`${A.gray}Aucune entrée.${A.reset}`])]), { deleteAfter: 60000 });
  }
};
