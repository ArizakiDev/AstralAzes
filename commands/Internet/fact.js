'use strict';

const { respond } = require('../../utils/helpers');
const { errorBox } = require('../../utils/cmdutil');
const { getJson } = require('../../utils/web');

module.exports = {
  name: 'fact',
  aliases: ['anecdote', 'savaistu'],
  description: 'Un fait inutile mais vrai (en anglais, uselessfacts).',
  usage: 'fact',

  async execute(client, message) {
    try {
      const d = await getJson('https://uselessfacts.jsph.pl/api/v2/facts/random?language=en');
      if (!d.text) throw new Error('réponse vide');
      return respond(message, `💡 ${d.text}`);
    } catch (err) {
      return errorBox(message, `Service indisponible : ${err.message}`);
    }
  }
};
