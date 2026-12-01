'use strict';

const fs = require('fs');
const path = require('path');
const { respond, ansiBlock, A, title, moment } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');

const FICHIER = path.join(__dirname, '..', '..', 'data', 'notes.json');

const lire = () => {
  try {
    return JSON.parse(fs.readFileSync(FICHIER, 'utf8'));
  } catch {
    return [];
  }
};
const ecrire = (notes) => {
  fs.mkdirSync(path.dirname(FICHIER), { recursive: true });
  fs.writeFileSync(FICHIER, JSON.stringify(notes, null, 2), 'utf8');
};

module.exports = {
  name: 'notes',
  aliases: ['note'],
  description: 'Bloc-notes personnel persistant (data/notes.json).',
  usage: 'notes add <texte> | notes list | notes del <id> | notes clear',

  async execute(client, message, args) {
    const sub = (args[0] || '').toLowerCase();
    const notes = lire();

    if (sub === 'add') {
      const texte = args.slice(1).join(' ');
      if (!texte) return usageError(client, message, this);
      const id = notes.length ? Math.max(...notes.map((n) => n.id)) + 1 : 1;
      notes.push({ id, text: texte, createdAt: Date.now() });
      ecrire(notes);
      return respond(message, ansiBlock([`${A.green}✔ Note #${id} enregistrée.${A.reset}`]), { deleteAfter: 4000 });
    }

    if (sub === 'list' || !sub) {
      if (!notes.length) return errorBox(message, 'Aucune note enregistrée.');
      const lignes = [title(`${notes.length} NOTE(S)`)];
      for (const n of notes.slice(-15)) lignes.push(`${A.cyan}#${n.id}${A.gray} ${moment(n.createdAt).format('DD/MM HH:mm')}${A.white} ${n.text.replace(/```/g, "'''").slice(0, 90)}${A.reset}`);
      return respond(message, ansiBlock(lignes));
    }

    if (sub === 'del') {
      const id = parseInt(args[1], 10);
      if (!notes.some((n) => n.id === id)) return errorBox(message, 'Note introuvable.');
      ecrire(notes.filter((n) => n.id !== id));
      return respond(message, ansiBlock([`${A.green}✔ Note #${id} supprimée.${A.reset}`]), { deleteAfter: 4000 });
    }

    if (sub === 'clear') {
      ecrire([]);
      return respond(message, ansiBlock([`${A.green}✔ Toutes les notes ont été supprimées.${A.reset}`]), { deleteAfter: 4000 });
    }

    return usageError(client, message, this);
  }
};
