'use strict';
const { makeTextCommand } = require('../../utils/cmdutil');

module.exports = makeTextCommand({
  name: 'vaporwave',
  aliases: ['vapor', 'wide'],
  description: 'Texte en caractères pleine largeur (ｖａｐｏｒ).',
  transform: (t) => [...t].map((c) => (c === ' ' ? '　' : c.charCodeAt(0) >= 33 && c.charCodeAt(0) <= 126 ? String.fromCharCode(c.charCodeAt(0) + 0xfee0) : c)).join('')
});
