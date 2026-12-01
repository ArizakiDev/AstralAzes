'use strict';

const { respond } = require('../../utils/helpers');
const { errorBox } = require('../../utils/cmdutil');

module.exports = {
  name: 'cat',
  aliases: ['chat'],
  description: 'Une photo de chat aléatoire.',
  usage: 'cat',

  async execute(client, message) {
    try {
      const res = await fetch('https://api.thecatapi.com/v1/images/search');
      const [img] = await res.json();
      return respond(message, `🐱 ${img.url}`);
    } catch (err) {
      return errorBox(message, `Service indisponible : ${err.message}`);
    }
  }
};
