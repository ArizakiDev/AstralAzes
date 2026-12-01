'use strict';
const { makeTextCommand } = require('../../utils/cmdutil');

const MORSE = { a: '.-', b: '-...', c: '-.-.', d: '-..', e: '.', f: '..-.', g: '--.', h: '....', i: '..', j: '.---', k: '-.-', l: '.-..', m: '--', n: '-.', o: '---', p: '.--.', q: '--.-', r: '.-.', s: '...', t: '-', u: '..-', v: '...-', w: '.--', x: '-..-', y: '-.--', z: '--..', 0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.' };
const INVERSE = Object.fromEntries(Object.entries(MORSE).map(([k, v]) => [v, k]));

module.exports = makeTextCommand({
  name: 'morse',
  description: 'Texte <-> code Morse (détection automatique du sens, mots séparés par /).',
  transform: (t) =>
    /^[.\-/\s]+$/.test(t)
      ? t.trim().split(/\s*\/\s*/).map((mot) => mot.split(/\s+/).map((s) => INVERSE[s] || '?').join('')).join(' ')
      : [...t.toLowerCase()].map((c) => (c === ' ' ? '/' : MORSE[c] || '')).filter(Boolean).join(' ')
});
