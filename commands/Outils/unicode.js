'use strict';

const { respond, ansiBlock, A, title } = require('../../utils/helpers');
const { usageError } = require('../../utils/cmdutil');

function categorie(c) {
  if (/\p{L}/u.test(c)) return 'lettre';
  if (/\p{N}/u.test(c)) return 'chiffre';
  if (/\p{P}/u.test(c)) return 'ponctuation';
  if (/\p{S}/u.test(c)) return 'symbole';
  if (/\p{Z}/u.test(c)) return 'espace';
  if (/\p{M}/u.test(c)) return 'diacritique';
  return 'autre';
}

module.exports = {
  name: 'unicode',
  aliases: ['charinfo', 'codepoint'],
  description: 'Détaille les caractères d\'un texte : point de code Unicode, octets UTF-8, catégorie (12 premiers).',
  usage: 'unicode <texte>',

  async execute(client, message, args) {
    const texte = args.join(' ');
    if (!texte) return usageError(client, message, this);
    const caracteres = [...texte];
    const lignes = caracteres.slice(0, 12).map((c) => {
      const cp = c.codePointAt(0);
      const octets = [...Buffer.from(c, 'utf8')].map((b) => b.toString(16).padStart(2, '0')).join(' ');
      return `${A.white}${(c.trim() ? c : '␠').padEnd(3)}${A.cyan}U+${cp.toString(16).toUpperCase().padStart(4, '0').padEnd(7)}${A.gray}${octets.padEnd(12)}${categorie(c)}${A.reset}`;
    });
    return respond(message, ansiBlock([title(`${caracteres.length} caractère(s)`), ...lignes, ...(caracteres.length > 12 ? [`${A.gray}... ${caracteres.length - 12} de plus${A.reset}`] : [])]));
  }
};
