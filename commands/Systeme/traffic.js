'use strict';

const { respond, ansiBlock, A, kv, title, formatDuration } = require('../../utils/helpers');

// Colore une valeur selon son taux de remplissage par rapport au plafond.
const jauge = (valeur, max) => {
  const ratio = max ? valeur / max : 0;
  const couleur = ratio >= 0.9 ? A.red : ratio >= 0.6 ? A.yellow : A.green;
  return `${couleur}${valeur}/${max}${A.reset}`;
};

module.exports = {
  name: 'traffic',
  aliases: ['quota', 'reseau'],
  description: 'Affiche le trafic envoyé à l\'API et l\'état du régulateur (quotas, rate limits, ralentissement).',
  usage: 'traffic',

  async execute(client, message) {
    const s = client.governor.status();
    const parCat = Object.entries(s.byCategory).map(([k, v]) => `${k}:${v}`).join(' ') || 'aucune';

    return respond(
      message,
      ansiBlock([
        title('TRAFIC API'),
        kv('Régulateur', s.enabled ? 'actif' : 'DÉSACTIVÉ', 20),
        kv('Écritures / min', jauge(s.writesMinute, s.limits.writesMinute), 20),
        kv('Écritures / heure', jauge(s.writesHour, s.limits.writesHour), 20),
        kv('Lectures / min', jauge(s.readsMinute, s.limits.readsMinute), 20),
        kv('REST observé /min', s.restMinute, 20),
        kv('REST observé /h', s.restHour, 20),
        kv('Rate limits (429)', s.rateLimited ? `${A.red}${s.rateLimited}${A.reset}` : '0', 20),
        kv('Ralentissement', s.slow > 1.05 ? `${A.yellow}x${s.slow.toFixed(2)}${A.reset}` : 'normal', 20),
        kv('Pause globale', s.pausedFor ? formatDuration(s.pausedFor) : 'non', 20),
        kv('Par catégorie', parCat, 20)
      ])
    );
  }
};
