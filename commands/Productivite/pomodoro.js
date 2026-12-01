'use strict';

const { respond, ansiBlock, A, kv, title } = require('../../utils/helpers');
const { errorBox } = require('../../utils/cmdutil');

module.exports = {
  name: 'pomodoro',
  aliases: ['pomo'],
  description: 'Cycles travail/pause : tu es notifié dans ce salon (en privé) à chaque changement de phase.',
  usage: 'pomodoro [travail=25] [pause=5] [cycles=4] | pomodoro stop',

  async execute(client, message, args) {
    const etat = client.state;
    if ((args[0] || '').toLowerCase() === 'stop') {
      if (!etat.pomodoro) return errorBox(message, 'Aucun pomodoro en cours.');
      clearTimeout(etat.pomodoro.timer);
      etat.pomodoro = null;
      return respond(message, ansiBlock([`${A.green}✔ Pomodoro arrêté.${A.reset}`]), { deleteAfter: 4000 });
    }
    if (etat.pomodoro) return errorBox(message, 'Un pomodoro est déjà en cours (pomodoro stop).');

    const travail = Math.min(Math.max(parseInt(args[0], 10) || 25, 1), 180);
    const pause = Math.min(Math.max(parseInt(args[1], 10) || 5, 1), 60);
    const cycles = Math.min(Math.max(parseInt(args[2], 10) || 4, 1), 12);
    const canal = message.channel;

    const phases = [];
    for (let i = 1; i <= cycles; i++) {
      phases.push({ txt: `🍅 Cycle ${i}/${cycles} : au travail (${travail} min)`, min: travail });
      phases.push({ txt: i === cycles ? '🎉 Terminé, bravo !' : `☕ Pause (${pause} min)`, min: i === cycles ? 0 : pause });
    }
    const prochain = (i) => {
      if (!etat.pomodoro) return;
      const p = phases[i];
      // Notification par message éphémère : envoyé puis supprimé au bout de 10 s
      client.governor.schedule('send', () => canal.send(`${p.txt}`)).then((m) => setTimeout(() => client.governor.schedule('delete', () => m.delete()).catch(() => {}), 10000)).catch(() => {});
      if (i + 1 >= phases.length || !p.min) { etat.pomodoro = null; return; }
      etat.pomodoro.timer = setTimeout(() => prochain(i + 1), p.min * 60000);
    };
    etat.pomodoro = { timer: null };
    prochain(0);
    return respond(message, ansiBlock([title('POMODORO'), kv('Travail', `${travail} min`), kv('Pause', `${pause} min`), kv('Cycles', cycles)]), { deleteAfter: 8000 });
  }
};
