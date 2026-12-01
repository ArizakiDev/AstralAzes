'use strict';

const { respond } = require('../../utils/helpers');
const { usageError } = require('../../utils/cmdutil');

module.exports = {
  name: 'qr',
  aliases: ['qrcode'],
  description: 'Génère un QR code (image) pour un texte ou un lien.',
  usage: 'qr <texte ou lien>',

  async execute(client, message, args) {
    if (!args.length) return usageError(client, message, this);
    return respond(message, `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(args.join(' '))}`);
  }
};
