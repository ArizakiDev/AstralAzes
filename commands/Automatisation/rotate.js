'use strict';

const { CustomStatus } = require('discord.js-selfbot-v13');
const { respond, ansiBlock, A, kv, title } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');
const { dataStore } = require('../../utils/configstore');

const store = dataStore('rotate.json', () => ({ items: [] }));

function appliquer(client, texte) {
  client.user.setPresence({ activities: [new CustomStatus(client).setState(texte.slice(0, 128))] });
}

module.exports = {
  name: 'rotate',
  aliases: ['statuses', 'rotatif'],
  description: 'Statuts personnalisés rotatifs (toutes les N minutes, 2 minimum). Remplace la RPC active.',
  usage: 'rotate add <texte> | list | del <n> | start [minutes=5] | stop',

  async execute(client, message, args) {
    const data = store.read();
    const sub = (args[0] || 'list').toLowerCase();
    const ok = (t) => respond(message, ansiBlock([`${A.green}✔ ${t}${A.reset}`]), { deleteAfter: 5000 });

    if (sub === 'add') {
      const texte = args.slice(1).join(' ').trim();
      if (!texte) return usageError(client, message, this);
      data.items.push(texte.slice(0, 128));
      store.write(data);
      return ok(`Statut #${data.items.length} ajouté.`);
    }
    if (sub === 'del') {
      const i = parseInt(args[1], 10) - 1;
      if (!(i >= 0 && i < data.items.length)) return errorBox(message, 'Numéro invalide.');
      data.items.splice(i, 1);
      store.write(data);
      return ok('Statut supprimé.');
    }
    if (sub === 'stop') {
      if (!client.state.rotate) return errorBox(message, 'Aucune rotation en cours.');
      clearInterval(client.state.rotate.timer);
      client.state.rotate = null;
      return ok('Rotation arrêtée (statut actuel conservé).');
    }
    if (sub === 'start') {
      if (data.items.length < 2) return errorBox(message, 'Ajoute au moins 2 statuts (rotate add <texte>).');
      const min = Math.max(parseInt(args[1], 10) || 5, 2);
      if (client.state.rotate) clearInterval(client.state.rotate.timer);
      let i = 0;
      const tick = () => {
        const liste = store.read().items;
        if (!liste.length) return;
        try {
          appliquer(client, liste[i++ % liste.length]);
        } catch {
          /* présence momentanément indisponible */
        }
      };
      tick();
      client.state.rotate = { timer: setInterval(tick, min * 60000), every: min };
      return ok(`Rotation lancée : ${data.items.length} statuts, toutes les ${min} min.`);
    }
    if (sub !== 'list') return usageError(client, message, this);
    const r = client.state.rotate;
    return respond(message, ansiBlock([title(`STATUTS ROTATIFS (${r ? `actif, ${r.every} min` : 'arrêté'})`), ...(data.items.length ? data.items.map((t, i) => kv(`#${i + 1}`, t, 4)) : [`${A.gray}Aucun statut.${A.reset}`])]));
  }
};
