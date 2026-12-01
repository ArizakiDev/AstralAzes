'use strict';

const { respond, ansiBlock, kv, title } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');

module.exports = {
  name: 'color',
  aliases: ['couleur', 'hex'],
  description: 'Aperçu et conversions (RGB, HSL) d\'une couleur hexadécimale.',
  usage: 'color <#RRGGBB ou #RGB>',

  async execute(client, message, args) {
    if (!args[0]) return usageError(client, message, this);
    let hex = args[0].replace('#', '').toLowerCase();
    if (/^[0-9a-f]{3}$/.test(hex)) hex = [...hex].map((c) => c + c).join('');
    if (!/^[0-9a-f]{6}$/.test(hex)) return errorBox(message, 'Couleur invalide (ex: #ff8800).');

    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);

    // Conversion RGB -> HSL
    const [rn, gn, bn] = [r / 255, g / 255, b / 255];
    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    const l = (max + min) / 2;
    let h = 0;
    let s = 0;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
      else if (max === gn) h = (bn - rn) / d + 2;
      else h = (rn - gn) / d + 4;
      h *= 60;
    }

    const texte = ansiBlock([title(`#${hex.toUpperCase()}`), kv('RGB', `${r}, ${g}, ${b}`, 8), kv('HSL', `${Math.round(h)}°, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%`, 8), kv('Décimal', parseInt(hex, 16), 8)]);
    return respond(message, `${texte}\nhttps://singlecolorimage.com/get/${hex}/400x200`);
  }
};
