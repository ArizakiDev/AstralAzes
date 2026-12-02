'use strict';

const { respond } = require('../../utils/helpers');
const { usageError } = require('../../utils/cmdutil');

const SIGNES = ['bélier', 'taureau', 'gémeaux', 'cancer', 'lion', 'vierge', 'balance', 'scorpion', 'sagittaire', 'capricorne', 'verseau', 'poissons'];
const AMOUR = ['Une conversation inattendue te rapproche de quelqu\'un.', 'Laisse les non-dits de côté, dis simplement ce que tu penses.', 'Une belle surprise t\'attend ce soir.', 'Prends le temps d\'écouter plutôt que de répondre.'];
const TRAVAIL = ['Un détail négligé revient te servir.', 'Une tâche qui traîne se règle plus vite que prévu.', 'Demande de l\'aide, ça fera gagner du temps.', 'Ton idée du moment mérite d\'être notée.'];
const CHANCE = ['Les chiffres 3 et 7 te portent bonheur.', 'Évite les décisions trop rapides avant midi.', 'Un petit risque calculé peut payer.', 'Garde un œil sur ton téléphone.'];

// Valeur stable pour (signe, jour) : le même signe donne le même horoscope toute la journée
function graine(texte) {
  let h = 0;
  for (const c of texte) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

module.exports = {
  name: 'horoscope',
  aliases: ['signe', 'astro'],
  description: 'Horoscope (fantaisiste) du jour pour un signe : le résultat est le même toute la journée.',
  usage: 'horoscope <signe>',

  async execute(client, message, args) {
    const signe = (args[0] || '').toLowerCase().normalize('NFC');
    if (!SIGNES.includes(signe)) return usageError(client, message, this);
    const jour = new Date().toISOString().slice(0, 10);
    const g = graine(`${signe}${jour}`);
    const note = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);
    return respond(message, `🔮 **${signe[0].toUpperCase() + signe.slice(1)}**\n❤️ ${note((g % 5) + 1)} ${AMOUR[g % AMOUR.length]}\n💼 ${note(((g >> 3) % 5) + 1)} ${TRAVAIL[(g >> 3) % TRAVAIL.length]}\n🍀 ${note(((g >> 6) % 5) + 1)} ${CHANCE[(g >> 6) % CHANCE.length]}\n*Pour le fun, rien de scientifique.*`);
  }
};
