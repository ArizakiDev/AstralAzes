'use strict';

const fs = require('fs');
const path = require('path');
const { sleep, respond, ansiBlock, A, kv, title, moment, log } = require('../../utils/helpers');
const { errorBox } = require('../../utils/cmdutil');

module.exports = {
  name: 'exportchat',
  aliases: ['export', 'archive'],
  description: 'Exporte les N derniers messages du salon en fichier texte (dossier exports/).',
  usage: 'exportchat [nombre=100, max 2000]',

  async execute(client, message, args) {
    const n = Math.min(Math.max(parseInt(args[0], 10) || 100, 1), 2000);
    const rl = client.config.rateLimit;
    await respond(message, ansiBlock([`${A.yellow}Export de ${n} message(s)...${A.reset}`]));

    const recoltes = [];
    let before = message.id;
    while (recoltes.length < n) {
      const lot = await client.governor.schedule('read', () => message.channel.messages.fetch({ limit: Math.min(100, n - recoltes.length), before })).catch(() => null);
      if (!lot || !lot.size) break;
      before = lot.last().id;
      recoltes.push(...lot.values());
    }
    if (!recoltes.length) return errorBox(message, 'Aucun message à exporter.');

    // Ordre chronologique
    recoltes.sort((a, b) => a.createdTimestamp - b.createdTimestamp);
    const lignes = recoltes.map((m) => {
      const pj = m.attachments.size ? ` [PJ: ${[...m.attachments.values()].map((a) => a.url).join(' ')}]` : '';
      return `[${moment(m.createdTimestamp).format('DD/MM/YYYY HH:mm:ss')}] ${m.author.tag}: ${m.content}${pj}`;
    });

    const dossier = path.join(__dirname, '..', '..', 'exports');
    fs.mkdirSync(dossier, { recursive: true });
    const nomCanal = (message.channel.name || 'dm').replace(/[^a-z0-9]+/gi, '_').slice(0, 30);
    const fichier = `chat_${nomCanal}_${moment().format('YYYYMMDD_HHmmss')}.txt`;
    fs.writeFileSync(path.join(dossier, fichier), lignes.join('\n'), 'utf8');

    log.success(`exportchat : ${fichier} (${recoltes.length} messages)`);
    return respond(message, ansiBlock([title('EXPORT TERMINÉ'), kv('Fichier', fichier), kv('Messages', recoltes.length), kv('Dossier', 'exports/')]));
  }
};
