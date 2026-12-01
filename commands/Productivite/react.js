'use strict';

const { respond } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');

module.exports = {
  name: 'react',
  description: 'Réagit avec un ou plusieurs emojis au message précédent du salon.',
  usage: 'react <emoji> [emoji2 ...]',

  async execute(client, message, args) {
    if (!args.length) return usageError(client, message, this);
    const lot = await client.governor.schedule('read', () => message.channel.messages.fetch({ limit: 1, before: message.id })).catch(() => null);
    const cible = lot && lot.first();
    await message.delete().catch(() => {});
    if (!cible) return;

    for (const e of args.slice(0, 5)) {
      await client.governor.schedule('react', () => cible.react(e)).catch(() => {});
    }
  }
};
