'use strict';

const { respond, ansiBlock, A, title, moment } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');
const { dataStore } = require('../../utils/configstore');

const store = dataStore('journal.json', []);

module.exports = {
  name: 'journal',
  aliases: ['diary', 'carnet'],
  description: 'Petit journal daté (data/journal.json) : une ligne à la fois, relisable par jour ou par mot.',
  usage: 'journal add <texte> | today | list [n] | search <mot> | del <id>',

  async execute(client, message, args) {
    const entrees = store.read();
    const sub = (args[0] || 'today').toLowerCase();
    const format = (e) => `${A.gray}#${String(e.id).padEnd(3)}${moment(e.at).format('DD/MM HH:mm')} ${A.white}${e.text.slice(0, 80)}${A.reset}`;

    if (sub === 'add') {
      const texte = args.slice(1).join(' ').trim();
      if (!texte) return usageError(client, message, this);
      const id = entrees.length ? Math.max(...entrees.map((e) => e.id)) + 1 : 1;
      entrees.push({ id, text: texte.slice(0, 500), at: Date.now() });
      store.write(entrees);
      return respond(message, ansiBlock([`${A.green}✔ Ajouté au journal (#${id}).${A.reset}`]), { deleteAfter: 4000 });
    }
    if (sub === 'del') {
      const e = entrees.find((x) => x.id === parseInt(args[1], 10));
      if (!e) return errorBox(message, 'Entrée introuvable.');
      store.write(entrees.filter((x) => x !== e));
      return respond(message, ansiBlock([`${A.green}✔ Entrée #${e.id} supprimée.${A.reset}`]), { deleteAfter: 4000 });
    }

    let choisies;
    let libelle;
    if (sub === 'today') {
      choisies = entrees.filter((e) => moment(e.at).isSame(moment(), 'day'));
      libelle = "AUJOURD'HUI";
    } else if (sub === 'list') {
      choisies = entrees.slice(-Math.min(Math.max(parseInt(args[1], 10) || 10, 1), 20));
      libelle = 'DERNIÈRES ENTRÉES';
    } else if (sub === 'search') {
      const mot = args.slice(1).join(' ').toLowerCase();
      if (!mot) return usageError(client, message, this);
      choisies = entrees.filter((e) => e.text.toLowerCase().includes(mot)).slice(-15);
      libelle = `RECHERCHE « ${mot} »`;
    } else return usageError(client, message, this);

    if (!choisies.length) return errorBox(message, 'Rien à afficher.');
    return respond(message, ansiBlock([title(`JOURNAL - ${libelle}`), ...choisies.map(format)]));
  }
};
