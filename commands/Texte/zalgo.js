'use strict';
const { makeTextCommand } = require('../../utils/cmdutil');

const HAUT = ['̍', '̎', '̄', '̅', '̿', '̑', '̆', '̐', '͒', '͗', '͑', '̇', '̈', '̊', '͂', '̓', '̈́', '͊', '͋', '͌', '̃', '̂', '̌', '͐', '̀', '́', '̋', '̏', '̒', '̓', '̔', '̽', '̉'];
const BAS = ['̖', '̗', '̘', '̙', '̜', '̝', '̞', '̟', '̠', '̤', '̥', '̦', '̩', '̪', '̫', '̬', '̭', '̮', '̯', '̰', '̱', '̲', '̳', '̹', '̺', '̻', '̼'];
const pick = (a) => a[Math.floor(Math.random() * a.length)];

module.exports = makeTextCommand({
  name: 'zalgo',
  aliases: ['glitch'],
  description: 'Texte « corrompu » façon zalgo.',
  transform: (t) => [...t].map((c) => (c.trim() ? c + pick(HAUT) + pick(HAUT) + pick(BAS) + pick(BAS) : c)).join('')
});
