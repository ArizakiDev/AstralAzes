'use strict';

const { respond } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');

module.exports = {
  name: 'json',
  aliases: ['jsonfmt'],
  description: 'Valide et formate (ou minifie) du JSON.',
  usage: 'json [min] <json>',

  async execute(client, message, args) {
    const minifier = (args[0] || '').toLowerCase() === 'min';
    const brut = (minifier ? args.slice(1) : args).join(' ').replace(/^```(?:json)?\s*|\s*```$/g, '');
    if (!brut) return usageError(client, message, this);
    try {
      const obj = JSON.parse(brut);
      return respond(message, '```json\n' + JSON.stringify(obj, null, minifier ? 0 : 2) + '\n```');
    } catch (err) {
      return errorBox(message, `JSON invalide : ${err.message}`);
    }
  }
};
