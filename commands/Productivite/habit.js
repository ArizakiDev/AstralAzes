'use strict';

const { respond, ansiBlock, A, title, moment } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');
const { dataStore } = require('../../utils/configstore');

const store = dataStore('habits.json', {});
const jour = (m = moment()) => m.format('YYYY-MM-DD');

// Série en cours : jours consécutifs finissant aujourd'hui (ou hier si pas encore fait aujourd'hui).
function serie(days) {
  const set = new Set(days);
  let d = moment();
  if (!set.has(jour(d))) d = d.subtract(1, 'day');
  let n = 0;
  while (set.has(jour(d))) {
    n++;
    d = d.subtract(1, 'day');
  }
  return n;
}

module.exports = {
  name: 'habit',
  aliases: ['habitude', 'streak'],
  description: 'Suivi d\'habitudes quotidiennes avec séries (data/habits.json).',
  usage: 'habit add <nom> | done <nom> | list | del <nom>',

  async execute(client, message, args) {
    const data = store.read();
    const sub = (args[0] || 'list').toLowerCase();
    const nom = args.slice(1).join(' ').trim().toLowerCase();
    const ok = (t) => respond(message, ansiBlock([`${A.green}✔ ${t}${A.reset}`]), { deleteAfter: 5000 });

    if (sub === 'add') {
      if (!nom) return usageError(client, message, this);
      data[nom] = data[nom] || { days: [], createdAt: Date.now() };
      store.write(data);
      return ok(`Habitude « ${nom} » créée.`);
    }
    if (sub === 'del') {
      if (!data[nom]) return errorBox(message, 'Habitude introuvable.');
      delete data[nom];
      store.write(data);
      return ok('Habitude supprimée.');
    }
    if (sub === 'done') {
      if (!data[nom]) return errorBox(message, 'Habitude introuvable (habit add <nom>).');
      const j = jour();
      if (data[nom].days.includes(j)) return errorBox(message, 'Déjà validée aujourd\'hui.');
      data[nom].days.push(j);
      store.write(data);
      return ok(`« ${nom} » validée : série de ${serie(data[nom].days)} jour(s) 🔥`);
    }
    if (sub !== 'list') return usageError(client, message, this);

    const noms = Object.keys(data);
    if (!noms.length) return errorBox(message, 'Aucune habitude (habit add <nom>).');
    return respond(message, ansiBlock([title('HABITUDES'), ...noms.map((n) => `${data[n].days.includes(jour()) ? A.green + '☑' : A.gray + '☐'} ${A.white}${n.padEnd(20)} ${A.yellow}${serie(data[n].days)}🔥 ${A.gray}(${data[n].days.length} jours au total)${A.reset}`)]));
  }
};
