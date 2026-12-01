'use strict';
const { makeMemeCommand } = require('../../utils/memes');

module.exports = makeMemeCommand({ name: 'wholesome', aliases: ['gentil'], subreddit: 'wholesomememes', description: 'Un mème wholesome (r/wholesomememes).' });
