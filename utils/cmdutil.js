'use strict';

// Aides pour les commandes : message d'usage, erreurs, commandes texte.

const { respond, ansiBlock, A } = require('./helpers');
const { TTLCache } = require('./cache');

// Cache des profils utilisateurs (10 min) : évite de répéter les requêtes de profil.
const profils = new TTLCache(10 * 60 * 1000, 200);

// Récupère un utilisateur avec son profil (avatar, bannière), en essayant dans l'ordre :
//  1. le cache de 10 min ;
//  2. /users/@me pour soi-même ;
//  3. /users/{id}/profile, l'endpoint du vrai client (demande un serveur ou un ami en commun) ;
//  4. /users/{id}, réservé aux bots : tenté en dernier recours ;
//  5. le cache de la bibliothèque (sans bannière).
// GET /users/{id} est refusé aux comptes utilisateur, c'est pourquoi il ne passe plus en premier.
async function getUser(client, id) {
  const connu = profils.get(id);
  if (connu) return connu;

  const planifier = (fn) => (client.governor ? client.governor.schedule('read', fn) : fn());
  let user = null;
  let erreur = null;

  if (id === client.user.id) {
    try {
      user = client.users._add(await planifier(() => client.api.users('@me').get()), true);
    } catch (err) {
      erreur = err;
    }
  }

  if (!user) {
    try {
      const profil = await planifier(() => client.api.users(id).profile.get({ query: { with_mutual_guilds: false, with_mutual_friends_count: false } }));
      if (profil && profil.user) user = client.users._add(profil.user, true);
    } catch (err) {
      erreur = err;
    }
  }

  if (!user) {
    try {
      user = await planifier(() => client.users.fetch(id, { force: true }));
    } catch (err) {
      erreur = erreur || err;
    }
  }

  if (!user) user = client.users.cache.get(id) || null;
  if (!user) throw erreur || new Error('aucun profil accessible');

  profils.set(id, user);
  return user;
}

// Affiche l'usage d'une commande (supprimé automatiquement après 8 s).
function usageError(client, message, cmd) {
  return respond(
    message,
    ansiBlock([`${A.red}Usage incorrect${A.reset}`, `${A.cyan}Syntaxe${A.gray}: ${A.white}${client.prefix}${cmd.usage}${A.reset}`]),
    { deleteAfter: 8000 }
  );
}

// Affiche une erreur simple (supprimée automatiquement après 8 s).
function errorBox(message, text) {
  return respond(message, ansiBlock([`${A.red}✖ ${text}${A.reset}`]), { deleteAfter: 8000 });
}

// Fabrique une commande de transformation de texte :
// le message de commande est remplacé par le texte transformé.
function makeTextCommand({ name, aliases = [], description, transform }) {
  return {
    name,
    aliases,
    category: 'Texte',
    description,
    usage: `${name} <texte>`,
    async execute(client, message, args) {
      const input = args.join(' ');
      if (!input) return usageError(client, message, this);
      await respond(message, transform(input));
    }
  };
}

// Convertit une durée "1h30m", "45s", "2d"... en millisecondes (0 si invalide).
function parseDuration(texte) {
  const re = /(\d+)\s*(d|h|m|s)/gi;
  const unites = { d: 86400000, h: 3600000, m: 60000, s: 1000 };
  let total = 0;
  let m;
  while ((m = re.exec(texte)) !== null) total += parseInt(m[1], 10) * unites[m[2].toLowerCase()];
  // Refuse les restes non reconnus (ex: "10x")
  return texte.replace(re, '').trim() === '' ? total : 0;
}

module.exports = { usageError, errorBox, makeTextCommand, parseDuration, getUser };
