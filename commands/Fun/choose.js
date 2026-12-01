'use strict';

const { respond } = require('../../utils/helpers');
const { usageError } = require('../../utils/cmdutil');

module.exports = {
  name: 'choose',
  aliases: ['choisir'],
  description: 'Choisit au hasard parmi des options séparées par |.',
  usage: 'choose <option1 | option2 | ...>',

  async execute(client, message, args) {
    const options = args.join(' ').split('|').map((o) => o.trim()).filter(Boolean);
    if (options.length < 2) return usageError(client, message, this);
    return respond(message, `🤔 Je choisis : **${options[Math.floor(Math.random() * options.length)]}**`);
  }
};
