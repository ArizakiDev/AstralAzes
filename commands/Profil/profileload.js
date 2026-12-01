'use strict';

const fs = require('fs');
const path = require('path');
const { respond, ansiBlock, A, kv, title, log } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');

const DOSSIER = path.join(__dirname, '..', '..', 'data', 'profiles');

module.exports = {
  sensitive: true,
  name: 'profileload',
  aliases: ['pload'],
  description: 'Restaure un profil sauvegardé (profilesave). Sans nom : liste les profils disponibles.',
  usage: 'profileload [nom]',

  async execute(client, message, args) {
    const nom = (args[0] || '').replace(/[^\w-]/g, '');
    if (!nom) {
      const liste = fs.existsSync(DOSSIER) ? fs.readdirSync(DOSSIER, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name) : [];
      if (!liste.length) return errorBox(message, 'Aucun profil sauvegardé (profilesave <nom>).');
      return respond(message, ansiBlock([title('PROFILS SAUVEGARDÉS'), ...liste.map((n) => kv('•', n, 2))]));
    }

    const dir = path.join(DOSSIER, nom);
    const fichier = path.join(dir, 'profile.json');
    if (!fs.existsSync(fichier)) return errorBox(message, `Profil introuvable : ${nom}`);
    const meta = JSON.parse(fs.readFileSync(fichier, 'utf8'));

    const etapes = [
      ['Nom d\'affichage', () => client.user.setGlobalName(meta.globalName || '')],
      ['Bio', () => client.user.setAboutMe(meta.bio || null)],
      ['Pronoms', () => client.user.setPronouns(meta.pronouns || '')]
    ];
    if (meta.avatar) etapes.push(['Avatar', () => client.user.setAvatar(path.join(dir, `avatar.${meta.avatar}`))]);
    if (meta.banner) etapes.push(['Bannière', () => client.user.setBanner(path.join(dir, `banner.${meta.banner}`))]);
    if (meta.accent) etapes.push(['Accent', () => client.user.setAccentColor(meta.accent)]);

    const lignes = [title(`PROFIL « ${nom} »`)];
    for (const [libelle, fn] of etapes) {
      try {
        await client.governor.schedule('edit', fn);
        lignes.push(`${A.green}✔ ${libelle}${A.reset}`);
      } catch (err) {
        log.warn(`profileload ${libelle} : ${err.message}`);
        lignes.push(`${A.red}✖ ${libelle} : ${err.message}${A.reset}`);
      }
    }
    return respond(message, ansiBlock(lignes));
  }
};
