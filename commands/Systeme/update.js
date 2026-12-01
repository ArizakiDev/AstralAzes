'use strict';

const { respond, ansiBlock, A, kv, title, sleep } = require('../../utils/helpers');
const { errorBox } = require('../../utils/cmdutil');
const { audit } = require('../../utils/audit');
const updater = require('../../utils/updater');

module.exports = {
  name: 'update',
  aliases: ['version', 'upgrade'],
  description: 'Affiche la version et cherche une mise à jour sur GitHub. "update install" l\'installe puis redémarre ; "update notes" affiche les nouveautés.',
  usage: 'update [install | notes]',

  async execute(client, message, args) {
    const sub = (args[0] || '').toLowerCase();
    const repo = (client.config.update && client.config.update.repo) || undefined;

    let info;
    try {
      info = await updater.checkLatest(repo);
    } catch (err) {
      return respond(message, ansiBlock([title('VERSION'), kv('Installée', updater.currentVersion(), 10), `${A.red}Recherche impossible : ${err.message}${A.reset}`]), { deleteAfter: 10000 });
    }

    if (sub === 'notes') {
      const notes = info.notes.trim() || 'Pas de notes pour cette version.';
      return respond(message, `**Version ${info.latest}**\n${notes.slice(0, 1700)}\n<${info.url}>`);
    }

    if (sub !== 'install') {
      const lignes = [title('VERSION'), kv('Installée', info.current, 10), kv('Dernière', info.latest, 10)];
      lignes.push(info.newer ? `${A.yellow}Mise à jour disponible : ${client.prefix}update install  (${client.prefix}update notes pour les nouveautés)${A.reset}` : `${A.green}À jour.${A.reset}`);
      return respond(message, ansiBlock(lignes));
    }

    if (!info.newer) return respond(message, ansiBlock([`${A.green}Déjà à jour (${info.current}).${A.reset}`]), { deleteAfter: 6000 });

    audit('update install', `${info.current} -> ${info.latest}`);
    try {
      const etapes = [];
      const bilan = await updater.install(info, (e) => {
        etapes.push(e);
        respond(message, ansiBlock([title('MISE À JOUR'), ...etapes.map((x) => `${A.yellow}• ${x}${A.reset}`)])).catch(() => {});
      });
      await respond(
        message,
        ansiBlock([
          title(`VERSION ${bilan.version} INSTALLÉE`),
          kv('Fichiers remplacés', bilan.remplaces, 20),
          kv('Nouveaux fichiers', bilan.nouveaux, 20),
          kv('Clés de config ajoutées', bilan.clesDeConfigAjoutees, 20),
          kv('Dépendances', bilan.npm, 20),
          `${A.gray}Anciens fichiers : backups/pre-update-${bilan.ancienneVersion}${A.reset}`,
          `${A.yellow}Redémarrage...${A.reset}`
        ])
      );
    } catch (err) {
      return errorBox(message, `Mise à jour impossible, rien n'a été cassé : ${err.message}`);
    }

    // Redémarrage : code 3, relancé par start.bat ou le launcher
    await sleep(2500);
    const restart = client.commands.get('restart');
    if (restart) return restart.execute(client, message, []);
    client.destroy();
    process.exit(3);
  }
};
