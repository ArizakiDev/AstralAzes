'use strict';
const { makeMemeCommand } = require('../../utils/memes');

module.exports = makeMemeCommand({ name: 'devmeme', aliases: ['progmeme'], subreddit: 'ProgrammerHumor', description: 'Un mème de développeur (r/ProgrammerHumor).' });
