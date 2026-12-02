'use strict';

const { respond, ansiBlock, kv, title } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');
const { getJson } = require('../../utils/web');

module.exports = {
  name: 'minecraft',
  aliases: ['mc2', 'mcskin'],
  description: 'UUID et skin d\'un joueur Minecraft (Java).',
  usage: 'minecraft <pseudo>',

  async execute(client, message, args) {
    const pseudo = (args[0] || '').trim();
    if (!/^\w{3,16}$/.test(pseudo)) return usageError(client, message, this);
    try {
      const p = await getJson(`https://api.mojang.com/users/profiles/minecraft/${pseudo}`);
      if (!p || !p.id) return errorBox(message, 'Joueur introuvable.');
      const uuid = p.id.replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, '$1-$2-$3-$4-$5');
      return respond(message, `${ansiBlock([title(p.name), kv('UUID', uuid, 6)])}https://mc-heads.net/body/${p.id}/200`);
    } catch (err) {
      return errorBox(message, /404|204/.test(err.message) ? 'Joueur introuvable.' : `Mojang indisponible : ${err.message}`);
    }
  }
};
