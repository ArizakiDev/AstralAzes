'use strict';

const { respond, ansiBlock, kv } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');

module.exports = {
  name: 'calc',
  aliases: ['math'],
  description: 'Calculatrice (+ - * / % ^ et parenthèses).',
  usage: 'calc <expression>',

  async execute(client, message, args) {
    const expr = args.join(' ').replace(/,/g, '.');
    if (!expr) return usageError(client, message, this);

    // Liste blanche stricte : uniquement chiffres, opérateurs et parenthèses
    if (!/^[0-9+\-*/%^().\s]+$/.test(expr)) return errorBox(message, 'Expression non autorisée.');

    try {
      const resultat = Function(`"use strict"; return (${expr.replace(/\^/g, '**')});`)();
      if (typeof resultat !== 'number' || !Number.isFinite(resultat)) throw new Error('Résultat invalide');
      return respond(message, ansiBlock([kv('Expression', expr), kv('Résultat', resultat)]));
    } catch {
      return errorBox(message, 'Calcul impossible.');
    }
  }
};
