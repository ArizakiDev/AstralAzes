'use strict';

const { respond } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');
const { getText } = require('../../utils/web');

const PRIVE = /^(localhost|0\.0\.0\.0|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|\[?::1\]?$|.*\.local$)/i;

const decode = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, '\'').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();

// Valeur d'une balise <meta> (property ou name), quel que soit l'ordre des attributs.
function meta(html, cle) {
  const k = cle.replace(/[:.]/g, '\\$&');
  const a = html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${k}["'][^>]*content=["']([^"']*)["']`, 'i'));
  const b = html.match(new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${k}["']`, 'i'));
  const v = (a && a[1]) || (b && b[1]);
  return v ? decode(v) : null;
}

module.exports = {
  name: 'embedlink',
  aliases: ['preview', 'apercu'],
  description: 'Aperçu d\'un lien (titre, description, image), utile car un selfbot ne peut pas envoyer d\'embeds.',
  usage: 'embedlink <url>',

  async execute(client, message, args) {
    let url;
    try {
      url = new URL(args[0]);
    } catch {
      return usageError(client, message, this);
    }
    if (!/^https?:$/.test(url.protocol) || PRIVE.test(url.hostname)) return errorBox(message, 'URL non autorisée (http/https public uniquement).');

    try {
      const html = (await getText(url.href, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Discordbot/2.0)' } })).slice(0, 400000);
      const titre = meta(html, 'og:title') || meta(html, 'twitter:title') || ((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '').trim();
      const desc = meta(html, 'og:description') || meta(html, 'description') || '';
      const site = meta(html, 'og:site_name') || url.hostname;
      let image = meta(html, 'og:image') || meta(html, 'twitter:image');
      if (image) {
        try {
          image = new URL(image, url).href;
        } catch {
          image = null;
        }
      }
      if (!titre && !desc) return errorBox(message, 'Aucune métadonnée trouvée sur cette page.');
      return respond(message, `🔗 **${decode(titre).slice(0, 200)}** · *${site}*\n${desc.slice(0, 300)}${desc.length > 300 ? '…' : ''}\n<${url.href}>${image ? `\n${image}` : ''}`);
    } catch (err) {
      return errorBox(message, `Lecture impossible : ${err.message}`);
    }
  }
};
