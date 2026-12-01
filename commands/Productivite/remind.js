'use strict';

const { respond, ansiBlock, A, kv, title, log, moment } = require('../../utils/helpers');
const { usageError, errorBox, parseDuration } = require('../../utils/cmdutil');

const MAX_MS = 24 * 86400000; // limite des timers Node (~24,8 jours)
let compteur = 0;

module.exports = {
  name: 'remind',
  aliases: ['rappel', 'reminder'],
  description: 'Programme un rappel dans le salon courant (en mémoire : perdu si le script redémarre).',
  usage: 'remind <durée ex: 1h30m> <texte> | remind list | remind cancel <id>',

  async execute(client, message, args) {
    const rappels = client.state.reminders;
    const sub = (args[0] || '').toLowerCase();

    if (sub === 'list') {
      if (!rappels.size) return errorBox(message, 'Aucun rappel actif.');
      const lignes = [title(`${rappels.size} RAPPEL(S)`)];
      for (const r of rappels.values()) lignes.push(`${A.cyan}#${r.id}${A.gray} ${moment(r.at).format('DD/MM HH:mm:ss')}${A.white} ${r.text.slice(0, 60)}${A.reset}`);
      return respond(message, ansiBlock(lignes));
    }

    if (sub === 'cancel') {
      const id = parseInt(args[1], 10);
      const r = rappels.get(id);
      if (!r) return errorBox(message, 'Rappel introuvable.');
      clearTimeout(r.timeout);
      rappels.delete(id);
      return respond(message, ansiBlock([`${A.green}✔ Rappel #${id} annulé.${A.reset}`]), { deleteAfter: 4000 });
    }

    const duree = parseDuration(args[0] || '');
    const texte = args.slice(1).join(' ');
    if (!duree || !texte) return usageError(client, message, this);
    if (duree > MAX_MS) return errorBox(message, 'Durée maximale : 24 jours.');

    const id = ++compteur;
    const canal = message.channel;
    const at = Date.now() + duree;
    const timeout = setTimeout(async () => {
      rappels.delete(id);
      log.event(`Rappel #${id} : ${texte}`);
      await canal.send(`⏰ <@${client.user.id}> **Rappel** : ${texte}`).catch(() => {});
    }, duree);
    rappels.set(id, { id, text: texte, at, timeout });

    return respond(message, ansiBlock([`${A.green}✔ Rappel #${id} programmé${A.reset}`, kv('Quand', moment(at).format('DD/MM/YYYY HH:mm:ss')), kv('Texte', texte.slice(0, 100))]), { deleteAfter: 6000 });
  }
};
