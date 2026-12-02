'use strict';

const { respond, ansiBlock, A, kv, title } = require('../../utils/helpers');
const { errorBox } = require('../../utils/cmdutil');

// 1:02.350
function formater(ms) {
  const m = Math.floor(ms / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  return `${m}:${String(s).padStart(2, '0')}.${String(ms % 1000).padStart(3, '0')}`;
}

module.exports = {
  name: 'stopwatch',
  aliases: ['chrono', 'sw'],
  description: 'Chronomètre avec temps intermédiaires (en mémoire).',
  usage: 'stopwatch start | lap | status | stop',

  async execute(client, message, args) {
    const sub = (args[0] || 'status').toLowerCase();
    const sw = client.state.stopwatch;

    if (sub === 'start') {
      client.state.stopwatch = { debut: Date.now(), tours: [] };
      return respond(message, ansiBlock([`${A.green}⏱ Chronomètre lancé.${A.reset}`]), { deleteAfter: 4000 });
    }
    if (!sw) return errorBox(message, `Aucun chronomètre : ${client.prefix}stopwatch start`);

    const total = Date.now() - sw.debut;
    if (sub === 'lap') {
      const dernier = sw.tours.length ? sw.tours[sw.tours.length - 1] : 0;
      sw.tours.push(total);
      return respond(message, ansiBlock([kv(`Tour ${sw.tours.length}`, `${formater(total - dernier)}  (total ${formater(total)})`, 8)]), { deleteAfter: 15000 });
    }
    if (sub === 'status' || sub === 'stop') {
      const lignes = [title('CHRONOMÈTRE'), kv('Écoulé', formater(total), 8), ...sw.tours.slice(-8).map((t, i, arr) => kv(`Tour ${sw.tours.length - arr.length + i + 1}`, formater(t - (sw.tours[sw.tours.length - arr.length + i - 1] || 0)), 8))];
      if (sub === 'stop') client.state.stopwatch = null;
      return respond(message, ansiBlock(lignes));
    }
    return errorBox(message, 'start, lap, status ou stop.');
  }
};
