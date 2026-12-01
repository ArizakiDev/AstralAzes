'use strict';
const { makeTextCommand } = require('../../utils/cmdutil');

const TABLE = { a: '4', e: '3', i: '1', o: '0', s: '5', t: '7', b: '8', g: '9' };

module.exports = makeTextCommand({
  name: 'leet',
  aliases: ['1337'],
  description: 'Convertit en leet speak.',
  transform: (t) => [...t.toLowerCase()].map((c) => TABLE[c] || c).join('')
});
