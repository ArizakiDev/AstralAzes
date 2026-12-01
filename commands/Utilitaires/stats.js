'use strict';

const { respond, ansiBlock, kv, title, formatDuration } = require('../../utils/helpers');

module.exports = {
  name: 'stats',
  aliases: ['info'],
  description: 'Statistiques du processus (mémoire, caches, versions).',
  usage: 'stats',

  async execute(client, message) {
    const mem = process.memoryUsage();
    const mo = (n) => `${(n / 1024 / 1024).toFixed(1)} Mo`;
    const snipes = [...client.state.snipes.values()].reduce((t, l) => t + l.length, 0);
    return respond(
      message,
      ansiBlock([
        title('STATS'),
        kv('Compte', client.user.tag),
        kv('Serveurs', client.guilds.cache.size),
        kv('Utilisateurs cache', client.users.cache.size),
        kv('Commandes', client.commands.size),
        kv('Mémoire (RSS)', mo(mem.rss)),
        kv('Heap utilisé', mo(mem.heapUsed)),
        kv('Snipes en RAM', snipes),
        kv('Node.js', process.version),
        kv('Uptime', formatDuration(Date.now() - client.state.startedAt))
      ])
    );
  }
};
