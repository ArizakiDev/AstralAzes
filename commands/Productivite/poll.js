'use strict';

const { sleep, respond } = require('../../utils/helpers');
const { usageError } = require('../../utils/cmdutil');

const CHIFFRES = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣'];

module.exports = {
  name: 'poll',
  aliases: ['sondage'],
  description: 'Crée un sondage avec réactions numérotées (2 à 9 options). Sans options : oui/non.',
  usage: 'poll <question> | <option1> | <option2> ...',

  async execute(client, message, args) {
    const parties = args.join(' ').split('|').map((p) => p.trim()).filter(Boolean);
    if (!parties.length) return usageError(client, message, this);

    const question = parties[0];
    const options = parties.slice(1, 10);
    const emojis = options.length >= 2 ? CHIFFRES.slice(0, options.length) : ['✅', '❌'];

    let texte = `📊 **${question}**`;
    if (options.length >= 2) texte += '\n' + options.map((o, i) => `${CHIFFRES[i]} ${o}`).join('\n');

    const sent = await respond(message, texte);
    for (const e of emojis) {
      await client.governor.schedule('react', () => sent.react(e)).catch(() => {}); // cadence gérée par le régulateur
    }
  }
};
