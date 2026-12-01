'use strict';

const fs = require('fs');
const path = require('path');
const { respond, ansiBlock, A, kv, title } = require('../../utils/helpers');
const { usageError, errorBox, getUser } = require('../../utils/cmdutil');
const { getBuffer } = require('../../utils/web');

const DOSSIER = path.join(__dirname, '..', '..', 'data', 'profiles');

module.exports = {
  name: 'profilesave',
  aliases: ['psave'],
  description: 'Sauvegarde ton profil actuel (avatar, bannière, bio, pronoms, nom d\'affichage) sous un nom.',
  usage: 'profilesave <nom>',

  async execute(client, message, args) {
    const nom = (args[0] || '').replace(/[^\w-]/g, '').slice(0, 30);
    if (!nom) return usageError(client, message, this);
    try {
      const user = await getUser(client, client.user.id);
      const profil = await client.governor.schedule('read', () => user.getProfile()).catch(() => ({}));
      const dir = path.join(DOSSIER, nom);
      fs.mkdirSync(dir, { recursive: true });

      const meta = {
        savedAt: new Date().toISOString(),
        globalName: user.globalName || '',
        bio: (profil.user_profile && profil.user_profile.bio) || (profil.user && profil.user.bio) || '',
        pronouns: (profil.user_profile && profil.user_profile.pronouns) || '',
        accent: user.hexAccentColor || null,
        avatar: false,
        banner: false
      };

      const avatar = user.avatarURL({ format: 'png', size: 1024, dynamic: true });
      if (avatar) {
        const ext = avatar.includes('.gif') ? 'gif' : 'png';
        fs.writeFileSync(path.join(dir, `avatar.${ext}`), await getBuffer(avatar));
        meta.avatar = ext;
      }
      if (user.banner) {
        const banner = user.bannerURL({ format: 'png', size: 1024, dynamic: true });
        const ext = banner.includes('.gif') ? 'gif' : 'png';
        fs.writeFileSync(path.join(dir, `banner.${ext}`), await getBuffer(banner));
        meta.banner = ext;
      }
      fs.writeFileSync(path.join(dir, 'profile.json'), JSON.stringify(meta, null, 2), 'utf8');

      return respond(message, ansiBlock([title('PROFIL SAUVEGARDÉ'), kv('Nom', nom), kv('Avatar', meta.avatar || 'aucun'), kv('Bannière', meta.banner || 'aucune'), kv('Bio', meta.bio ? 'oui' : 'vide'), `${A.gray}Restaure avec : ${client.prefix}profileload ${nom}${A.reset}`]));
    } catch (err) {
      return errorBox(message, `Sauvegarde impossible : ${err.message}`);
    }
  }
};
