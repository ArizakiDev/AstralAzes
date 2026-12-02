'use strict';

const { respond, ansiBlock, kv, title } = require('../../utils/helpers');
const { usageError } = require('../../utils/cmdutil');

function hexVersHsl(hex) {
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, s, l];
}

function hslVersHex(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return '#' + [r, g, b].map((v) => Math.round((v + m) * 255).toString(16).padStart(2, '0')).join('');
}

module.exports = {
  name: 'palette',
  aliases: ['harmonie', 'colors'],
  description: 'Harmonies de couleurs à partir d\'une couleur hex : complémentaire, analogues, triade.',
  usage: 'palette <#rrggbb>',

  async execute(client, message, args) {
    const hex = (args[0] || '').replace('#', '').toLowerCase();
    if (!/^[0-9a-f]{6}$/.test(hex)) return usageError(client, message, this);
    const [h, s, l] = hexVersHsl(hex);
    const rot = (d) => hslVersHex((h + d + 360) % 360, s, l);
    return respond(
      message,
      ansiBlock([title(`#${hex}`), kv('Complémentaire', rot(180), 16), kv('Analogues', `${rot(-30)}  ${rot(30)}`, 16), kv('Triade', `${rot(120)}  ${rot(240)}`, 16), kv('Teinte', `${Math.round(h)}°`, 16), kv('Saturation', `${Math.round(s * 100)} %`, 16), kv('Luminosité', `${Math.round(l * 100)} %`, 16)]) + `<https://www.colorhexa.com/${hex}>`
    );
  }
};
