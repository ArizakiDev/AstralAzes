'use strict';

const { respond, ansiBlock, kv, title, formatDuration } = require('../../utils/helpers');

module.exports = {
  name: 'ping',
  aliases: ['latence'],
  description: 'Latence WebSocket, temps de réponse API et uptime du script.',
  usage: 'ping',

  async execute(client, message) {
    const t0 = Date.now();
    await respond(message, 'Mesure en cours...');
    const api = Date.now() - t0; // aller-retour d'une édition de message

    return respond(
      message,
      ansiBlock([
        title('PING'),
        kv('WebSocket', `${Math.round(client.ws.ping)} ms`),
        kv('API (édition)', `${api} ms`),
        kv('Uptime script', formatDuration(Date.now() - client.state.startedAt))
      ])
    );
  }
};
