'use strict';

const { respond } = require('../../utils/helpers');

const FORTUNES = [
  'Une belle surprise t\'attend dans les prochaines 24 heures.',
  'Ne remets pas à demain ce que tu peux faire aujourd\'hui... ou après-demain.',
  'Quelqu\'un pense à toi en ce moment.',
  'Un petit pas aujourd\'hui, un grand pas demain.',
  'Méfie-toi des mises à jour du vendredi soir.',
  'La réponse que tu cherches est dans la documentation.',
  'Une opportunité se cache derrière une tâche ennuyeuse.',
  'Prends une pause : ton futur toi te remerciera.',
  'Ce bug que tu cherches depuis une heure est une faute de frappe.',
  'La chance sourit à ceux qui sauvegardent.'
];

module.exports = {
  name: 'fortune',
  aliases: ['cookie'],
  description: 'Un biscuit chinois : ta bonne aventure du jour.',
  usage: 'fortune',

  async execute(client, message) {
    return respond(message, `🥠 *${FORTUNES[Math.floor(Math.random() * FORTUNES.length)]}*`);
  }
};
