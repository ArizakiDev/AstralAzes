'use strict';
const { makeTextCommand } = require('../../utils/cmdutil');

module.exports = makeTextCommand({
  name: 'owo',
  aliases: ['uwu'],
  description: 'Transforme le texte en langage owo.',
  transform: (t) => t.replace(/[rl]/g, 'w').replace(/[RL]/g, 'W').replace(/n([aeiou])/g, 'ny$1').replace(/N([aeiou])/g, 'Ny$1').replace(/!+/g, ' >w<') + ' owo'
});
