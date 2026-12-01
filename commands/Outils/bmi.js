'use strict';

const { respond, ansiBlock, kv } = require('../../utils/helpers');
const { usageError } = require('../../utils/cmdutil');

module.exports = {
  name: 'bmi',
  aliases: ['imc'],
  description: 'Calcule ton IMC (poids en kg, taille en cm).',
  usage: 'bmi <poids kg> <taille cm>',

  async execute(client, message, args) {
    const kg = parseFloat((args[0] || '').replace(',', '.'));
    const cm = parseFloat((args[1] || '').replace(',', '.'));
    if (!(kg > 0 && cm > 0)) return usageError(client, message, this);
    const imc = kg / (cm / 100) ** 2;
    const cat = imc < 18.5 ? 'insuffisance pondérale' : imc < 25 ? 'corpulence normale' : imc < 30 ? 'surpoids' : 'obésité';
    return respond(message, ansiBlock([kv('IMC', imc.toFixed(1), 10), kv('Catégorie', cat, 10)]));
  }
};
