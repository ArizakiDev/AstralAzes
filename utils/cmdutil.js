'use strict';

// Aides pour les commandes : message d'usage, erreurs, commandes texte.

const { respond, ansiBlock, A } = require('./helpers');
const { TTLCache } = require('./cache');

// Cache des profils utilisateurs (10 min) : évite de répéter les requêtes de profil.
const profils = new TTLCache(10 * 60 * 1000, 200);

// Récupère un utilisateur (profil complet, bannière incluse) via le cache puis le régulateur.
async function getUser(client, id) {
  const connu = profils.get(id);
  if (connu) return connu;
  const requete = () => client.users.fetch(id, { force: true });
  const user = await (client.governor ? client.governor.schedule('read', requete) : requete());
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
