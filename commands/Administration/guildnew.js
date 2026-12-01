'use strict';

const { respond, ansiBlock, A, kv, title } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');

module.exports = {
  sensitive: true,
  name: 'guildnew',
  aliases: ['newguild', 'creerserveur'],
  description: 'Crée un nouveau serveur vide (tu en deviens propriétaire).',
  usage: 'guildnew <nom>',

  async execute(client, message, args) {
    const nom = args.join(' ').trim().slice(0, 100);
    if (nom.length < 2) return usageError(client, message, this);
    try {
      const g = await client.governor.schedule('create', () => client.guilds.create(nom));
      return respond(message, ansiBlock([title('SERVEUR CRÉÉ'), kv('Nom', g.name), kv('ID', g.id)]));
    } catch (err) {
      return errorBox(message, `Création impossible : ${err.message}`);
    }
  }
};
