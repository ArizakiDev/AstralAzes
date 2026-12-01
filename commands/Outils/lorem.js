'use strict';

const { respond } = require('../../utils/helpers');

const WORDS = 'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure in reprehenderit voluptate velit esse cillum fugiat nulla pariatur'.split(' ');

module.exports = {
  name: 'lorem',
  description: 'Génère du texte Lorem Ipsum (1 à 100 mots).',
  usage: 'lorem [mots=30]',

  async execute(client, message, args) {
    const n = Math.min(Math.max(parseInt(args[0], 10) || 30, 1), 100);
    const words = Array.from({ length: n }, () => WORDS[Math.floor(Math.random() * WORDS.length)]);
    const text = words.join(' ');
    return respond(message, text.charAt(0).toUpperCase() + text.slice(1) + '.');
  }
};
