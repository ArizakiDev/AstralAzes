'use strict';

const { respond, ansiBlock, kv, title, moment } = require('../../utils/helpers');

module.exports = {
  name: 'channelinfo',
  aliases: ['ci'],
  description: 'Infos sur le salon courant ou un salon mentionné.',
  usage: 'channelinfo [#salon]',

  async execute(client, message) {
    const c = message.mentions.channels.first() || message.channel;
    const lignes = [title(`CHANNELINFO - ${c.name || 'DM'}`), kv('ID', c.id), kv('Type', c.type), kv('Création', moment(c.createdTimestamp).format('DD/MM/YYYY HH:mm'))];
    if (c.parent) lignes.push(kv('Catégorie', c.parent.name));
    if (c.topic) lignes.push(kv('Sujet', c.topic.slice(0, 150)));
    if (typeof c.nsfw === 'boolean') lignes.push(kv('NSFW', c.nsfw ? 'oui' : 'non'));
    if (c.rateLimitPerUser) lignes.push(kv('Mode lent', `${c.rateLimitPerUser}s`));
    if (c.bitrate) lignes.push(kv('Bitrate', `${c.bitrate / 1000} kbps`));
    if (c.userLimit) lignes.push(kv('Limite vocal', c.userLimit));
    return respond(message, ansiBlock(lignes));
  }
};
