'use strict';

const { respond, ansiBlock, kv, title, moment } = require('../../utils/helpers');
const { errorBox } = require('../../utils/cmdutil');

module.exports = {
  name: 'editsnipe',
  aliases: ['es'],
  description: 'Affiche l\'ancien et le nouveau contenu d\'un message modifié (1 = le plus récent).',
  usage: 'editsnipe [index]',

  async execute(client, message, args) {
    const liste = client.state.editSnipes.get(message.channel.id) || [];
    const index = Math.max(1, parseInt(args[0], 10) || 1);
    const e = liste[index - 1];
    if (!e) return errorBox(message, `Aucune modification à l'index ${index} (${liste.length} en mémoire).`);

    const nettoie = (t) => (t ? t.replace(/```/g, "'''").slice(0, 600) : '(vide)');
    return respond(
      message,
      ansiBlock([
        title(`EDITSNIPE ${index}/${liste.length}`),
        kv('Auteur', `${e.authorTag} (${e.authorId})`),
        kv('Modifié', moment(e.editedAt).format('DD/MM/YYYY HH:mm:ss')),
        kv('Avant', nettoie(e.before)),
        kv('Après', nettoie(e.after))
      ])
    );
  }
};
