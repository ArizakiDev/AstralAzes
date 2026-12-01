'use strict';
const { makeTextCommand } = require('../../utils/cmdutil');

module.exports = makeTextCommand({
  name: 'reverse',
  aliases: ['rev'],
  description: 'Inverse le texte.',
  transform: (t) => [...t].reverse().join('')
});
