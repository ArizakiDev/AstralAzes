'use strict';

const net = require('net');
const { respond, ansiBlock, kv, title } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');

module.exports = {
  name: 'ipinfo',
  aliases: ['ip'],
  description: 'Géolocalisation approximative d\'une adresse IP publique (ip-api.com).',
  usage: 'ipinfo <adresse IP>',

  async execute(client, message, args) {
    const ip = args[0];
    if (!ip || !net.isIP(ip)) return usageError(client, message, this);
    try {
      const res = await fetch(`http://ip-api.com/json/${ip}?fields=status,message,country,regionName,city,isp,org,as,timezone`);
      const d = await res.json();
      if (d.status !== 'success') return errorBox(message, d.message || 'Adresse non résolue.');
      return respond(message, ansiBlock([title(ip), kv('Pays', d.country, 10), kv('Région', d.regionName, 10), kv('Ville', d.city, 10), kv('FAI', d.isp, 10), kv('Organisation', d.org || '-', 10), kv('Fuseau', d.timezone, 10)]));
    } catch (err) {
      return errorBox(message, `Service indisponible : ${err.message}`);
    }
  }
};
