'use strict';

const { respond, ansiBlock, kv } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');

const CHIFFRES = '0123456789abcdefghijklmnopqrstuvwxyz';

// Texte -> BigInt dans la base donnée (précis même au-delà de 2^53) ; null si invalide
function lire(texte, base) {
  let n = 0n;
  for (const c of texte.toLowerCase().replace(/^0[xbo]/, '')) {
    const v = CHIFFRES.indexOf(c);
    if (v < 0 || v >= base) return null;
    n = n * BigInt(base) + BigInt(v);
  }
  return texte ? n : null;
}

module.exports = {
  name: 'base',
  aliases: ['radix', 'binhex'],
  description: 'Convertit un nombre entre bases (2 à 36). Sans bases : affiche binaire, octal, décimal et hexadécimal.',
  usage: 'base <nombre> [de=10] [vers]   ex : base ff 16 2',

  async execute(client, message, args) {
    if (!args[0]) return usageError(client, message, this);
    const de = args[1] ? parseInt(args[1], 10) : args[0].toLowerCase().startsWith('0x') ? 16 : args[0].toLowerCase().startsWith('0b') ? 2 : 10;
    const vers = args[2] ? parseInt(args[2], 10) : null;
    if (!(de >= 2 && de <= 36) || (vers !== null && !(vers >= 2 && vers <= 36))) return errorBox(message, 'Les bases vont de 2 à 36.');

    const n = lire(args[0], de);
    if (n === null) return errorBox(message, `« ${args[0]} » n'est pas un nombre valide en base ${de}.`);

    if (vers) return respond(message, ansiBlock([kv(`base ${de}`, args[0], 10), kv(`base ${vers}`, n.toString(vers), 10)]));
    return respond(message, ansiBlock([kv('Binaire', n.toString(2), 10), kv('Octal', n.toString(8), 10), kv('Décimal', n.toString(10), 10), kv('Hexa', n.toString(16), 10)]));
  }
};
