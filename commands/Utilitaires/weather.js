'use strict';

const { respond } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');

module.exports = {
  name: 'weather',
  aliases: ['meteo'],
  description: 'Météo d\'une ville (service public wttr.in).',
  usage: 'weather <ville>',

  async execute(client, message, args) {
    if (!args.length) return usageError(client, message, this);
    try {
      const res = await fetch(`https://wttr.in/${encodeURIComponent(args.join(' '))}?format=3&lang=fr`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return respond(message, `🌤️ ${(await res.text()).trim()}`);
    } catch (err) {
      return errorBox(message, `Météo indisponible : ${err.message}`);
    }
  }
};
