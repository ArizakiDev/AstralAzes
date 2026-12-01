'use strict';

const { respond, ansiBlock, A, kv, title, moment } = require('../../utils/helpers');
const { errorBox } = require('../../utils/cmdutil');

module.exports = {
  name: 'snipe',
  aliases: ['s'],
  description: 'Affiche un message supprimé du salon (1 = le plus récent).',
  usage: 'snipe [index]',

  async execute(client, message, args) {
    const liste = client.state.snipes.get(message.channel.id) || [];
    const index = Math.max(1, parseInt(args[0], 10) || 1);
    const s = liste[index - 1];
    if (!s) return errorBox(message, `Aucun message supprimé à l'index ${index} (${liste.length} en mémoire).`);

    const lignes = [
      title(`SNIPE ${index}/${liste.length}`),
      kv('Auteur', `${s.authorTag} (${s.authorId})`),
      kv('Envoyé', moment(s.createdAt).format('DD/MM/YYYY HH:mm:ss')),
      kv('Supprimé', moment(s.deletedAt).format('DD/MM/YYYY HH:mm:ss')),
      kv('Contenu', s.content ? s.content.replace(/```/g, "'''").slice(0, 900) : '(vide)')
    ];
    if (s.attachments.length) lignes.push(kv('Pièces jointes', s.attachments.length));
    let texte = ansiBlock(lignes);
    if (s.attachments.length) texte += '\n' + s.attachments.join('\n');
    return respond(message, texte);
  }
};
