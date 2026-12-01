'use strict';

const { respond, ansiBlock, A, title } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');
const { dataStore } = require('../../utils/configstore');

const store = dataStore('todo.json', []);

module.exports = {
  name: 'todo',
  aliases: ['taches'],
  description: 'Liste de tâches persistante (data/todo.json).',
  usage: 'todo add <texte> | todo list | todo done <id> | todo del <id> | todo clear',

  async execute(client, message, args) {
    const sub = (args[0] || 'list').toLowerCase();
    const liste = store.read();

    if (sub === 'add') {
      const texte = args.slice(1).join(' ').trim();
      if (!texte) return usageError(client, message, this);
      const id = liste.length ? Math.max(...liste.map((t) => t.id)) + 1 : 1;
      liste.push({ id, text: texte, done: false });
      store.write(liste);
      return respond(message, ansiBlock([`${A.green}✔ Tâche #${id} ajoutée.${A.reset}`]), { deleteAfter: 4000 });
    }
    if (sub === 'done' || sub === 'del') {
      const t = liste.find((x) => x.id === parseInt(args[1], 10));
      if (!t) return errorBox(message, 'Tâche introuvable.');
      if (sub === 'done') t.done = !t.done;
      store.write(sub === 'del' ? liste.filter((x) => x !== t) : liste);
      return respond(message, ansiBlock([`${A.green}✔ Tâche #${t.id} ${sub === 'del' ? 'supprimée' : t.done ? 'terminée' : 'rouverte'}.${A.reset}`]), { deleteAfter: 4000 });
    }
    if (sub === 'clear') {
      store.write(liste.filter((t) => !t.done));
      return respond(message, ansiBlock([`${A.green}✔ Tâches terminées supprimées.${A.reset}`]), { deleteAfter: 4000 });
    }
    if (sub !== 'list') return usageError(client, message, this);
    if (!liste.length) return respond(message, ansiBlock([`${A.gray}Aucune tâche.${A.reset}`]), { deleteAfter: 6000 });
    return respond(message, ansiBlock([title('TODO'), ...liste.map((t) => `${t.done ? A.gray : A.white}${t.done ? '☑' : '☐'} #${t.id} ${t.text}${A.reset}`)]));
  }
};
