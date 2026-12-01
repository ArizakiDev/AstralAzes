'use strict';

const { respond, ansiBlock, A, log } = require('../../utils/helpers');
const { errorBox } = require('../../utils/cmdutil');

module.exports = {
  name: 'guildleave',
  aliases: ['leave', 'quitter'],
  description: 'Quitte un serveur (celui-ci par défaut). Impossible sur tes propres serveurs : utilise guilddelete.',
  usage: 'guildleave [id]',

  async execute(client, message, args) {
    const g = args[0] ? client.guilds.cache.get(args[0]) : message.guild;
    if (!g) return errorBox(message, 'Serveur introuvable (précise un ID ou lance la commande dans un serveur).');
    if (g.ownerId === client.user.id) return errorBox(message, `Tu possèdes « ${g.name} » : utilise guilddelete.`);
    try {
      await client.governor.schedule('close', () => g.leave());
      log.success(`guildleave : ${g.name} quitté.`);
      return message.channel && message.channel.guildId === g.id
        ? undefined
        : respond(message, ansiBlock([`${A.green}✔ Serveur « ${g.name} » quitté.${A.reset}`]), { deleteAfter: 6000 });
    } catch (err) {
      return errorBox(message, `Impossible : ${err.message}`);
    }
  }
};
