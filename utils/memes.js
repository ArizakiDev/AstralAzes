'use strict';

const { respond } = require('./helpers');
const { errorBox } = require('./cmdutil');
const { getJson } = require('./web');

// Récupère un mème (hors NSFW) d'un subreddit via meme-api.com.
async function fetchMeme(subreddit) {
  const sub = encodeURIComponent(subreddit.replace(/^r\//i, ''));
  for (let i = 0; i < 3; i++) {
    const d = await getJson(`https://meme-api.com/gimme/${sub}`);
    if (d.url && !d.nsfw && !d.spoiler) return d;
  }
  throw new Error('aucun mème utilisable trouvé');
}

// Envoie un mème : titre en gras + lien direct de l'image (aperçu automatique).
async function sendMeme(message, subreddit) {
  try {
    const m = await fetchMeme(subreddit);
    return respond(message, `**${m.title}**\n👍 ${m.ups} · r/${m.subreddit}\n${m.url}`);
  } catch (err) {
    return errorBox(message, `Mèmes indisponibles : ${err.message}`);
  }
}

// Fabrique une commande de mème liée à un subreddit fixe.
function makeMemeCommand({ name, aliases = [], subreddit, description }) {
  return {
    name,
    aliases,
    category: 'Memes',
    description,
    usage: name,
    async execute(client, message) {
      return sendMeme(message, subreddit);
    }
  };
}

module.exports = { fetchMeme, sendMeme, makeMemeCommand };
