'use strict';
const { makeMemeCommand } = require('../../utils/memes');

module.exports = makeMemeCommand({ name: 'memefr', aliases: ['frmeme'], subreddit: 'FrenchMemes', description: 'Un mème francophone (r/FrenchMemes).' });
