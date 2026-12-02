'use strict';

const { respond, parseUserId } = require('../../utils/helpers');
const { errorBox, getUser } = require('../../utils/cmdutil');

module.exports = {
  name: 'avatar',
  aliases: ['av', 'pfp', 'banner'],
  description: 'Lien haute résolution (4096 px) de l\'avatar et de la bannière.',
  usage: 'avatar [@mention/ID]',

  async execute(client, message, args) {
    const id = parseUserId(args[0]) || (message.mentions.users.first() || {}).id || message.author.id;

    let user;
    try {
      user = await getUser(client, id); // force : nécessaire pour obtenir la bannière
    } catch (err) {
      return errorBox(message, `Utilisateur introuvable : ${err.message || err}`);
    }

    const avatar = user.displayAvatarURL({ dynamic: true, size: 4096, format: 'png' });
    let banniere = null;
    let banniereIndisponible = false;
    try {
      banniere = user.bannerURL({ dynamic: true, size: 4096, format: 'png' });
    } catch {
      banniereIndisponible = true; // profil non chargé en entier : la bannière est inconnue
    }

    // Liens en texte brut (hors bloc de code) pour que Discord affiche l'aperçu
    let texte = `**Avatar de ${user.tag}**\n${avatar}`;
    texte += banniere ? `\n**Bannière**\n${banniere}` : banniereIndisponible ? '\n*(bannière non disponible : aucun serveur ni ami en commun)*' : '\n*(aucune bannière)*';
    return respond(message, texte);
  }
};
