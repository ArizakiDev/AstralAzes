'use strict';
const { makeTextCommand } = require('../../utils/cmdutil');

module.exports = makeTextCommand({
  name: 'binary',
  aliases: ['bin'],
  description: 'Texte <-> binaire (détection automatique du sens).',
  transform: (t) =>
    /^[01\s]+$/.test(t) && /[01]{8}/.test(t)
      ? t.trim().split(/\s+/).map((b) => String.fromCharCode(parseInt(b, 2))).join('')
      : [...Buffer.from(t, 'utf8')].map((o) => o.toString(2).padStart(8, '0')).join(' ')
});
