'use strict';

const { respond, ansiBlock, A, kv, title } = require('../../utils/helpers');
const { usageError } = require('../../utils/cmdutil');
const { saveConfig } = require('../../utils/configstore');
const { apply } = require('../../utils/safemode');

module.exports = {
  sensitive: true,
  name: 'safemode',
  aliases: ['prudent'],
  description: 'Mode prudent : intervalles x2 et plafonds d\'actions divisés par 2 (appliqué immédiatement, conservé au redémarrage).',
  usage: 'safemode [on|off]',

  async execute(client, message, args) {
    const v = (args[0] || '').toLowerCase();
    if (v && !['on', 'off'].includes(v)) return usageError(client, message, this);
    if (v) {
      client.config.safeMode = v === 'on';
      saveConfig(client);
      apply(client);
    }
    const g = client.governor.cfg;
    return respond(
      message,
      ansiBlock([title('MODE PRUDENT'), kv('État', client.config.safeMode ? `${A.green}activé` : 'désactivé', 16), kv('Intervalle global', `${g.globalMinIntervalMs} ms`, 16), kv('Écritures / min', g.maxWritesPerMinute, 16), kv('Lectures / min', g.maxReadsPerMinute, 16)])
    );
  }
};
