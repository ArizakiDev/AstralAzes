'use strict';

const { respond, ansiBlock, kv } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');
const { getJson } = require('../../utils/web');

module.exports = {
  name: 'exchange',
  aliases: ['change', 'devise'],
  description: 'Convertit un montant entre deux devises (taux de la BCE via frankfurter.app).',
  usage: 'exchange <montant> <DEVISE> <DEVISE>   ex : exchange 50 EUR USD',

  async execute(client, message, args) {
    const montant = parseFloat((args[0] || '').replace(',', '.'));
    const de = (args[1] || '').toUpperCase();
    const vers = (args[2] || '').toUpperCase();
    if (!(montant > 0) || !/^[A-Z]{3}$/.test(de) || !/^[A-Z]{3}$/.test(vers)) return usageError(client, message, this);
    if (de === vers) return errorBox(message, 'Choisis deux devises différentes.');
    try {
      const d = await getJson(`https://api.frankfurter.app/latest?amount=${montant}&from=${de}&to=${vers}`);
      const resultat = d.rates && d.rates[vers];
      if (resultat === undefined) throw new Error('devise non prise en charge');
      return respond(message, ansiBlock([kv(`${montant.toLocaleString('fr-FR')} ${de}`, `${resultat.toLocaleString('fr-FR', { maximumFractionDigits: 4 })} ${vers}`, 14), kv('Taux', `1 ${de} = ${(resultat / montant).toLocaleString('fr-FR', { maximumFractionDigits: 6 })} ${vers}`, 14), kv('Date', d.date, 14)]));
    } catch (err) {
      return errorBox(message, `Conversion impossible : ${err.message}`);
    }
  }
};
