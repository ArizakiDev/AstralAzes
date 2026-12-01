'use strict';
const { makeTextCommand } = require('../../utils/cmdutil');

const DE = 'abcdefghijklmnopqrstuvwxyz.,!?\'()';
const VERS = 'ɐqɔpǝɟƃɥᴉɾʞlɯuodbɹsʇnʌʍxʎz˙\'¡¿,)(';

module.exports = makeTextCommand({
  name: 'flip',
  aliases: ['upside'],
  description: 'Retourne le texte à l\'envers (ʇǝxʇǝ).',
  transform: (t) => [...t.toLowerCase()].map((c) => { const i = DE.indexOf(c); return i >= 0 ? VERS[i] : c; }).reverse().join('')
});
