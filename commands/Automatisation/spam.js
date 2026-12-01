'use strict';

const { sleep, jitterDelay, respond, ansiBlock, A, log } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');

module.exports = {
  name: 'spam',
  description: 'Envoie un message N fois avec un délai (stopspam pour interrompre instantanément).',
  usage: 'spam <nombre> <délai_ms> <message>',

  async execute(client, message, args) {
    const rl = client.config.rateLimit;
    const etat = client.state.spam;
    if (etat.active) return errorBox(message, 'Un envoi est déjà en cours (stopspam).');

    let nombre = parseInt(args[0], 10);
    let delai = parseInt(args[1], 10);
    const texte = args.slice(2).join(' ');
    if (!nombre || !delai || !texte || nombre < 1 || delai < 0) return usageError(client, message, this);

    // Bornes de sécurité issues de config.json
    nombre = Math.min(nombre, rl.spamMaxCount);
    delai = Math.max(delai, rl.spamMinDelayMs);

    etat.active = true;
    etat.stop = false;
    await message.delete().catch(() => {});

    let envoyes = 0;
    try {
      for (let i = 0; i < nombre && !etat.stop; i++) {
        await client.governor.schedule('send', () => message.channel.send(texte));
        envoyes++;
        if (i < nombre - 1) {
          // Attente découpée en pas de 100 ms pour que stopspam soit instantané
          const fin = Date.now() + jitterDelay(delai, rl.jitterMs);
          while (Date.now() < fin && !etat.stop) await sleep(100);
        }
      }
    } catch (err) {
      log.error(`spam interrompu : ${err.message}`);
    } finally {
      etat.active = false;
      log.success(`spam : ${envoyes}/${nombre} message(s) envoyé(s)${etat.stop ? ' (stoppé)' : ''}.`);
      const bilan = await message.channel.send(ansiBlock([`${A.green}✔ ${envoyes}/${nombre} message(s) envoyé(s)${etat.stop ? ' (interrompu)' : ''}${A.reset}`])).catch(() => null);
      if (bilan) setTimeout(() => bilan.delete().catch(() => {}), 4000);
    }
  }
};
