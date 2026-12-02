'use strict';

const vm = require('vm');
const { respond, ansiBlock, A, kv, title } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');

module.exports = {
  name: 'regex',
  aliases: ['re', 'regexp'],
  description: 'Teste une expression régulière sur un texte (exécutée avec un délai limite).',
  usage: 'regex /motif/drapeaux | texte',

  async execute(client, message, args) {
    const [brut, ...reste] = args.join(' ').split('|');
    const texte = reste.join('|').trim();
    const m = (brut || '').trim().match(/^\/(.+)\/([a-z]*)$/s);
    if (!m || !texte) return usageError(client, message, this);
    if (texte.length > 1000) return errorBox(message, 'Texte limité à 1000 caractères.');

    try {
      new RegExp(m[1], m[2]); // validation de la syntaxe
    } catch (err) {
      return errorBox(message, `Expression invalide : ${err.message}`);
    }

    let resultats;
    try {
      // Exécution isolée avec délai : un motif catastrophique ne fige pas le bot
      resultats = vm.runInNewContext(
        '[...text.matchAll(new RegExp(pattern, flags.includes("g") ? flags : flags + "g"))].slice(0, 10).map((r) => ({ i: r.index, t: r[0], g: [...r].slice(1) }))',
        { text: texte, pattern: m[1], flags: m[2] },
        { timeout: 300 }
      );
    } catch (err) {
      return errorBox(message, /timed out/i.test(err.message) ? 'Expression trop lente (abandon après 300 ms).' : `Erreur : ${err.message}`);
    }

    if (!resultats.length) return respond(message, ansiBlock([title(`/${m[1]}/${m[2]}`), `${A.red}Aucune correspondance.${A.reset}`]));
    return respond(message, ansiBlock([title(`${resultats.length} correspondance(s)`), ...resultats.map((r, i) => kv(`#${i + 1} @${r.i}`, `« ${r.t.slice(0, 40)} »${r.g.length ? ' groupes : ' + r.g.map((x) => (x === undefined ? '∅' : `« ${String(x).slice(0, 15)} »`)).join(', ') : ''}`, 10))]));
  }
};
