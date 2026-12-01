'use strict';

const { respond } = require('../../utils/helpers');
const { errorBox } = require('../../utils/cmdutil');

module.exports = {
  name: 'advice',
  aliases: ['conseil'],
  description: 'Un conseil aléatoire (adviceslip.com).',
  usage: 'advice',

  async execute(client, message) {
    try {
      const res = await fetch('https://api.adviceslip.com/advice', { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = JSON.parse(await res.text());
      return respond(message, `💡 *${data.slip.advice}*`);
    } catch (err) {
      return errorBox(message, `Service indisponible : ${err.message}`);
    }
  }
};
