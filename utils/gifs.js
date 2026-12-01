'use strict';

const { respond } = require('./helpers');
const { errorBox } = require('./cmdutil');
const { getJson } = require('./web');

// Commande d'action en GIF (nekos.best ou waifu.pics, sans clé). solo = pas de cible nécessaire.
function makeGifCommand({ name, aliases = [], verbe, emoji = '✨', solo = false, source = 'nekos' }) {
  return {
    name,
    aliases,
    category: 'Gifs',
    description: solo ? `GIF « ${name} ».` : `GIF « ${name} » adressé à quelqu'un.`,
    usage: solo ? `${name} [texte]` : `${name} <cible>`,

    async execute(client, message, args) {
      const cible = args.join(' ').trim();
      if (!solo && !cible) {
        return errorBox(message, `Précise une cible : ${client.prefix}${name} <@quelqu'un>`);
      }
      try {
        const gif = source === 'waifu'
          ? (await getJson(`https://api.waifu.pics/sfw/${encodeURIComponent(name)}`)).url
          : ((await getJson(`https://nekos.best/api/v2/${encodeURIComponent(name)}`)).results || [{}])[0].url;
        if (!gif) throw new Error('aucun résultat');
        const moi = client.user.username;
        const phrase = cible ? `${emoji} **${moi}** ${verbe} ${cible}` : `${emoji} **${moi}** ${verbe}`;
        return respond(message, `${phrase}\n${gif}`);
      } catch (err) {
        return errorBox(message, `Service GIF indisponible : ${err.message}`);
      }
    }
  };
}

module.exports = { makeGifCommand };
