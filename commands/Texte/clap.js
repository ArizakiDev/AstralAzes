'use strict';
const { makeTextCommand } = require('../../utils/cmdutil');

module.exports = makeTextCommand({
  name: 'clap',
  description: 'Sépare les mots par 👏.',
  transform: (t) => t.split(/\s+/).join(' 👏 ')
});
