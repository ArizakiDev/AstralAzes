'use strict';

const { respond, ansiBlock, A, kv, title } = require('../../utils/helpers');
const { errorBox } = require('../../utils/cmdutil');

const DEFAUT = ['Europe/Paris', 'Europe/London', 'America/New_York', 'America/Los_Angeles', 'Asia/Tokyo', 'Australia/Sydney', 'UTC'];

module.exports = {
  name: 'time',
  aliases: ['heure', 'worldclock'],
  description: 'Heure actuelle dans plusieurs fuseaux, ou dans un fuseau IANA précis.',
  usage: 'time [fuseau ex: Asia/Tokyo]',

  async execute(client, message, args) {
    const format = (zone) => new Intl.DateTimeFormat('fr-FR', { timeZone: zone, weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(new Date());

    try {
      if (args[0]) return respond(message, ansiBlock([title('HEURE'), kv(args[0], format(args[0]), 22)]));
      return respond(message, ansiBlock([title('HEURE MONDIALE'), ...DEFAUT.map((z) => kv(z, format(z), 22))]));
    } catch {
      return errorBox(message, 'Fuseau invalide (format IANA, ex: Europe/Paris).');
    }
  }
};
