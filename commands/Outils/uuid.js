'use strict';

const crypto = require('crypto');
const { respond, ansiBlock, kv } = require('../../utils/helpers');

module.exports = {
  name: 'uuid',
  description: 'Génère un UUID v4.',
  usage: 'uuid',

  async execute(client, message) {
    return respond(message, ansiBlock([kv('UUID v4', crypto.randomUUID(), 8)]));
  }
};
