'use strict';
const { makeTextCommand } = require('../../utils/cmdutil');

module.exports = makeTextCommand({
  name: 'mock',
  description: 'tExTe aLtErNé (style moqueur).',
  transform: (t) => [...t.toLowerCase()].map((c, i) => (i % 2 ? c.toUpperCase() : c)).join('')
});
