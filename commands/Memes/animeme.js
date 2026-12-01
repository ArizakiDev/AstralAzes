'use strict';
const { makeMemeCommand } = require('../../utils/memes');

module.exports = makeMemeCommand({ name: 'animeme', aliases: ['animememe'], subreddit: 'animememes', description: 'Un mème d\'anime (r/animememes).' });
