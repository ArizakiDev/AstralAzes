'use strict';

const fs = require('fs');
const path = require('path');
const { respond, ansiBlock, A, log } = require('../../utils/helpers');

module.exports = {
  name: 'devmode',
  aliases: ['dev', 'hotreload'],
  description: 'Mode développeur : recharge automatiquement les commandes dès qu\'un fichier de commands/ change.',
  usage: 'devmode [on|off]',

  async execute(client, message, args) {
    const etat = (client.state.devmode = client.state.devmode || { watcher: null });
    const v = (args[0] || '').toLowerCase();

    if (v === 'on' && !etat.watcher) {
      let minuteur = null;
      etat.watcher = fs.watch(path.join(__dirname, '..'), { recursive: true }, (_evt, fichier) => {
        if (!fichier || !fichier.endsWith('.js')) return;
        clearTimeout(minuteur);
        minuteur = setTimeout(() => {
          try {
            const n = client.reloadCommands();
            log.success(`devmode : ${n} commandes rechargées (${fichier})`);
          } catch (err) {
            log.warn(`devmode : rechargement impossible : ${err.message}`);
          }
        }, 400);
      });
    } else if (v === 'off' && etat.watcher) {
      etat.watcher.close();
      etat.watcher = null;
    }
    return respond(message, ansiBlock([`${etat.watcher ? A.green + '● devmode actif : commands/ est surveillé' : A.gray + '○ devmode inactif'}${A.reset}`]), { deleteAfter: 6000 });
  }
};
