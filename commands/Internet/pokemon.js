'use strict';

const { respond, ansiBlock, kv, title } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');

module.exports = {
  name: 'pokemon',
  aliases: ['pokedex'],
  description: 'Fiche d\'un Pokémon (PokéAPI).',
  usage: 'pokemon <nom|numéro>',

  async execute(client, message, args) {
    const q = (args[0] || '').toLowerCase();
    if (!/^[a-z0-9-]{1,30}$/.test(q)) return usageError(client, message, this);
    try {
      const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${q}`);
      if (res.status === 404) return errorBox(message, 'Pokémon introuvable.');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const d = await res.json();
      const stat = (n) => (d.stats.find((s) => s.stat.name === n) || {}).base_stat;
      return respond(
        message,
        ansiBlock([
          title(`#${d.id} ${d.name}`),
          kv('Types', d.types.map((t) => t.type.name).join(', ')),
          kv('Taille', `${d.height / 10} m`),
          kv('Poids', `${d.weight / 10} kg`),
          kv('PV / Att / Déf', `${stat('hp')} / ${stat('attack')} / ${stat('defense')}`),
          kv('Vitesse', stat('speed'))
        ]) + (d.sprites && d.sprites.front_default ? `\n${d.sprites.front_default}` : '')
      );
    } catch (err) {
      return errorBox(message, `PokéAPI indisponible : ${err.message}`);
    }
  }
};
