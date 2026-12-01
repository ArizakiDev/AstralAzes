'use strict';
const { makeMemeCommand } = require('../../utils/memes');

module.exports = makeMemeCommand({ name: 'dankmeme', aliases: ['dank'], subreddit: 'dankmemes', description: 'Un mème de r/dankmemes.' });
