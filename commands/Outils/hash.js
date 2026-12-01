'use strict';

const crypto = require('crypto');
const { respond, ansiBlock, kv } = require('../../utils/helpers');
const { usageError } = require('../../utils/cmdutil');

const ALGOS = ['md5', 'sha1', 'sha256', 'sha512'];

module.exports = {
  name: 'hash',
  description: 'Calcule l\'empreinte d\'un texte (md5, sha1, sha256, sha512).',
  usage: 'hash <algo> <texte>',

  async execute(client, message, args) {
    const algo = (args[0] || '').toLowerCase();
    const texte = args.slice(1).join(' ');
    if (!ALGOS.includes(algo) || !texte) return usageError(client, message, this);
    return respond(message, ansiBlock([kv('Algorithme', algo, 12), kv('Empreinte', crypto.createHash(algo).update(texte).digest('hex'), 12)]));
  }
};
