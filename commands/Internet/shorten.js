'use strict';

const { respond } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');
const { getText, isPrivateHost } = require('../../utils/web');

module.exports = {
  name: 'shorten',
  aliases: ['raccourcir', 'isgd'],
  description: 'Raccourcit un lien avec is.gd (sans compte).',
  usage: 'shorten <url>',

  async execute(client, message, args) {
    let url;
    try {
      url = new URL(args[0]);
    } catch {
      return usageError(client, message, this);
    }
    if (!/^https?:$/.test(url.protocol) || isPrivateHost(url.hostname)) return errorBox(message, 'URL non autorisée (http/https public uniquement).');
    try {
      const court = (await getText(`https://is.gd/create.php?format=simple&url=${encodeURIComponent(url.href)}`)).trim();
      if (!/^https:\/\/is\.gd\//.test(court)) throw new Error(court.slice(0, 80));
      return respond(message, court);
    } catch (err) {
      return errorBox(message, `Raccourcissement impossible : ${err.message}`);
    }
  }
};
