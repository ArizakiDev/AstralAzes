'use strict';

const { respond, ansiBlock, kv, title, formatDuration, moment } = require('../../utils/helpers');

module.exports = {
  name: 'uptime',
  description: 'Durée de fonctionnement du script et de la connexion.',
  usage: 'uptime',

  async execute(client, message) {
    return respond(
      message,
      ansiBlock([
        title('UPTIME'),
        kv('Script', formatDuration(Date.now() - client.state.startedAt)),
        kv('Connexion', formatDuration(client.uptime || 0)),
        kv('Démarré le', moment(client.state.startedAt).format('DD/MM/YYYY HH:mm:ss'))
      ])
    );
  }
};
