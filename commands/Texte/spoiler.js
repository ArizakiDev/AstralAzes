'use strict';
const { makeTextCommand } = require('../../utils/cmdutil');

module.exports = makeTextCommand({
  name: 'spoiler',
  description: 'Masque chaque caractère en spoiler.',
  transform: (t) => [...t].map((c) => (c === ' ' ? ' ' : `||${c}||`)).join('')
});
