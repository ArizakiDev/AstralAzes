'use strict';

const { respond } = require('../../utils/helpers');
const { errorBox } = require('../../utils/cmdutil');

module.exports = {
  name: 'dog',
  aliases: ['chien'],
  description: 'Une photo de chien aléatoire.',
  usage: 'dog',

  async execute(client, message) {
    try {
      const res = await fetch('https://dog.ceo/api/breeds/image/random');
      const d = await res.json();
      return respond(message, `🐶 ${d.message}`);
    } catch (err) {
      return errorBox(message, `Service indisponible : ${err.message}`);
    }
  }
};
