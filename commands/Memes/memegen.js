'use strict';

const { respond } = require('../../utils/helpers');
const { usageError } = require('../../utils/cmdutil');
const { imageFrom } = require('../../utils/web');

const TEMPLATES = ['drake', 'doge', 'fry', 'success', 'buzz', 'rollsafe', 'spongebob', 'fine', 'ds', 'cmm', 'woman-cat', 'mordor', 'wonka', 'distracted', 'bad', 'stonks'];

// Échappe le texte selon les règles de memegen.link.
function esc(t) {
  const r = { '-': '--', _: '__', ' ': '_', '?': '~q', '&': '~a', '%': '~p', '#': '~h', '/': '~s', '\\': '~b', '<': '~l', '>': '~g', '"': "''" };
  return t.trim().split('').map((c) => r[c] || c).join('') || '_';
}

module.exports = {
  name: 'memegen',
  aliases: ['mg'],
  description: 'Génère un mème (memegen.link) : modèle connu ou image jointe/URL, texte haut | bas.',
  usage: 'memegen <modèle|url> <haut> | <bas>  (modèles : memegen list)',

  async execute(client, message, args) {
    if ((args[0] || '').toLowerCase() === 'list') return respond(message, `🖼️ Modèles : ${TEMPLATES.join(', ')}`);

    const img = imageFrom(message, args);
    const modele = img ? null : (args[0] || '').toLowerCase();
    if (!img && !TEMPLATES.includes(modele)) return usageError(client, message, this);

    // Texte = arguments sans le modèle ni l'URL d'image
    const reste = (img ? args.filter((a) => !/^https?:\/\//i.test(a)) : args.slice(1)).join(' ');
    const [haut, bas] = reste.split('|');
    if (!haut) return usageError(client, message, this);

    const base = img ? 'custom' : modele;
    const url = `https://api.memegen.link/images/${base}/${esc(haut)}/${esc(bas || '')}.png${img ? `?background=${encodeURIComponent(img)}` : ''}`;
    return respond(message, url);
  }
};
