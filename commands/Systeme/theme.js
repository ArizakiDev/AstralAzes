'use strict';

const { respond, ansiBlock, A, title, setTheme, THEMES } = require('../../utils/helpers');
const { errorBox } = require('../../utils/cmdutil');
const { saveConfig } = require('../../utils/configstore');

module.exports = {
  name: 'theme',
  aliases: ['couleur-titres', 'accentcolor2'],
  description: 'Change la couleur des titres des réponses du bot (rose, cyan, vert, jaune, rouge, bleu, blanc).',
  usage: 'theme [couleur]',

  async execute(client, message, args) {
    const choix = (args[0] || '').toLowerCase();
    if (!choix) {
      const dispo = ['rose', 'cyan', 'vert', 'jaune', 'rouge', 'bleu', 'blanc'];
      return respond(message, ansiBlock([title(`THÈME : ${client.config.theme || 'rose'}`), `${A.gray}Disponibles : ${dispo.join(', ')}${A.reset}`]));
    }
    if (!THEMES[choix] || !setTheme(choix)) return errorBox(message, 'Couleur inconnue (rose, cyan, vert, jaune, rouge, bleu, blanc).');
    client.config.theme = choix;
    saveConfig(client);
    return respond(message, ansiBlock([title(`THÈME : ${choix}`)]), { deleteAfter: 6000 });
  }
};
