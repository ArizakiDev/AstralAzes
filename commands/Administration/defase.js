'use strict';

const fs = require('fs');
const path = require('path');
const { ActionQueue, respond, ansiBlock, A, kv, title, log } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');
const { dataStore } = require('../../utils/configstore');

const registre = dataStore('defase.json', () => ({ guilds: [] }));
const MOTS = ['Chaos', 'Void', 'Glitch', 'Abyss', 'Static', 'Neon', 'Ghost', 'Echo', 'Fracture', 'Mirage', 'Orbit', 'Pixel'];
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const nomAleatoire = () => `${pick(MOTS)} ${pick(MOTS)} ${Math.floor(Math.random() * 9000 + 1000)}`;
const MAISONS = ['HOUSE_BRAVERY', 'HOUSE_BRILLIANCE', 'HOUSE_BALANCE'];
const PHRASE = 'DEFASE';

module.exports = {
  sensitive: true,
  name: 'defase',
  aliases: ['chaosmode'],
  description: 'Mode chaos sur TON compte : profil brouillé + création de serveurs aléatoires. "defase undo" annule (serveurs supprimés, profil restauré).',
  usage: 'defase <nb serveurs 1-20> DEFASE | defase undo',

  async execute(client, message, args) {
    const queue = new ActionQueue(client.config.rateLimit.bulkDelayMs, client.config.rateLimit.jitterMs, 'create');

    /* ---------------------------- Annulation ---------------------------- */
    if ((args[0] || '').toLowerCase() === 'undo') {
      const reg = registre.read();
      let supprimes = 0;
      for (const id of reg.guilds) {
        const g = client.guilds.cache.get(id);
        if (!g || g.ownerId !== client.user.id) continue;
        try {
          await client.governor.schedule('delete', () => g.delete());
          supprimes++;
        } catch (err) {
          log.warn(`defase undo ${id} : ${err.message}`);
        }
      }
      registre.write({ guilds: [] });
      const cmd = client.commands.get('profileload');
      const profilOk = fs.existsSync(path.join(__dirname, '..', '..', 'data', 'profiles', 'avant-defase', 'profile.json'));
      if (cmd && profilOk) await cmd.execute(client, message, ['avant-defase']);
      else await respond(message, ansiBlock([title('DEFASE UNDO'), kv('Serveurs supprimés', supprimes), kv('Profil', profilOk ? 'restauré' : 'aucune sauvegarde')]));
      return;
    }

    /* ------------------------------ Lancement --------------------------- */
    const nb = parseInt(args[0], 10);
    if (!(nb >= 1 && nb <= 20)) return usageError(client, message, this);
    if ((args[1] || '') !== PHRASE) {
      return respond(
        message,
        ansiBlock([
          title('DEFASE - CONFIRMATION'),
          `${A.red}Ce mode va, sur TON compte :${A.reset}`,
          `${A.white}• sauvegarder ton profil (profil « avant-defase »)${A.reset}`,
          `${A.white}• retirer avatar/bannière, brouiller nom, bio, pronoms, couleur, HypeSquad${A.reset}`,
          `${A.white}• créer ${nb} serveur(s) aux noms aléatoires${A.reset}`,
          `${A.yellow}Discord peut signaler ou limiter un compte qui fait ça. Annulation : ${client.prefix}defase undo${A.reset}`,
          `${A.yellow}Pour lancer : ${client.prefix}defase ${nb} ${PHRASE}${A.reset}`
        ]),
        { deleteAfter: 30000 }
      );
    }

    const progression = (t) => respond(message, ansiBlock([`${A.yellow}${t}${A.reset}`])).catch(() => {});

    // 1) Sauvegarde du profil (filet de sécurité)
    const save = client.commands.get('profilesave');
    if (save) {
      await save.execute(client, message, ['avant-defase']);
    }

    // 2) Profil brouillé
    await progression('Defase : profil...');
    const etapes = [
      () => client.user.setAvatar(null),
      () => client.user.setBanner(null),
      () => client.user.setGlobalName(nomAleatoire().slice(0, 32)),
      () => client.user.setAboutMe(`${nomAleatoire()} · ${nomAleatoire()}`),
      () => client.user.setPronouns(pick(MOTS).toLowerCase()),
      () => client.user.setAccentColor(Math.floor(Math.random() * 0xffffff)),
      () => client.user.setHypeSquad(pick(MAISONS))
    ];
    let profilOk = 0;
    for (const e of etapes) {
      try {
        await client.governor.schedule('edit', e);
        profilOk++;
      } catch (err) {
        log.warn(`defase profil : ${err.message}`);
      }
    }

    // 3) Serveurs aléatoires (chaque ID est consigné pour pouvoir annuler)
    const reg = registre.read();
    let crees = 0;
    for (let i = 0; i < nb; i++) {
      await progression(`Defase : serveur ${i + 1}/${nb}...`);
      try {
        const g = await queue.add(() => client.guilds.create(nomAleatoire()));
        reg.guilds.push(g.id);
        registre.write(reg);
        crees++;
      } catch (err) {
        log.warn(`defase serveur : ${err.message}`);
        if (/captcha|rate|429|BUDGET/i.test(`${err.code} ${err.message}`)) break; // inutile d'insister
      }
    }

    log.success(`defase : ${profilOk}/${etapes.length} étapes de profil, ${crees}/${nb} serveurs.`);
    return respond(message, ansiBlock([title('DEFASE TERMINÉ'), kv('Profil', `${profilOk}/${etapes.length} étapes`), kv('Serveurs créés', `${crees}/${nb}`), `${A.gray}Annuler : ${client.prefix}defase undo${A.reset}`]));
  }
};
