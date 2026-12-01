'use strict';

const { respond, ansiBlock, kv } = require('../../utils/helpers');
const { usageError } = require('../../utils/cmdutil');

const REPONSES = ['Oui, sans aucun doute.', 'C\'est certain.', 'Très probablement.', 'Les signes sont favorables.', 'Réessaie plus tard.', 'Je ne peux pas prédire ça maintenant.', 'Mieux vaut ne pas te le dire.', 'N\'y compte pas.', 'Ma réponse est non.', 'Très improbable.'];

module.exports = {
  name: '8ball',
  aliases: ['boule'],
  description: 'Pose une question à la boule magique.',
  usage: '8ball <question>',

  async execute(client, message, args) {
    if (!args.length) return usageError(client, message, this);
    return respond(message, ansiBlock([kv('Question', args.join(' ').slice(0, 200), 10), kv('Réponse', REPONSES[Math.floor(Math.random() * REPONSES.length)], 10)]));
  }
};
