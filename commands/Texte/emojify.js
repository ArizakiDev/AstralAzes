'use strict';
const { makeTextCommand } = require('../../utils/cmdutil');

module.exports = makeTextCommand({
  name: 'emojify',
  description: 'Convertit les lettres en emojis indicateurs régionaux.',
  transform: (t) =>
    [...t.toLowerCase()]
      .map((c) => (c >= 'a' && c <= 'z' ? String.fromCodePoint(0x1f1e6 + c.charCodeAt(0) - 97) + '\u200b' : c === ' ' ? '   ' : c))
      .join('')
});
