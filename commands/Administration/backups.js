'use strict';

const fs = require('fs');
const path = require('path');
const { respond, ansiBlock, A, title } = require('../../utils/helpers');
const { errorBox } = require('../../utils/cmdutil');

module.exports = {
  name: 'backups',
  aliases: ['listbackups'],
  description: 'Liste les sauvegardes JSON disponibles dans backups/.',
  usage: 'backups',

  async execute(client, message) {
    const dossier = path.join(__dirname, '..', '..', 'backups');
    const fichiers = fs.existsSync(dossier) ? fs.readdirSync(dossier).filter((f) => f.endsWith('.json')) : [];
    if (!fichiers.length) return errorBox(message, 'Aucune sauvegarde trouvée.');
    return respond(message, ansiBlock([title(`${fichiers.length} SAUVEGARDE(S)`), ...fichiers.slice(-20).map((f) => `${A.white}${f}${A.reset}`)]));
  }
};
