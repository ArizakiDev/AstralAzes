'use strict';

const { sendMeme } = require('../../utils/memes');

module.exports = {
  name: 'meme',
  aliases: ['mm'],
  description: 'Un mème aléatoire (optionnellement d\'un subreddit précis).',
  usage: 'meme [subreddit]',

  async execute(client, message, args) {
    return sendMeme(message, args[0] || 'memes');
  }
};
