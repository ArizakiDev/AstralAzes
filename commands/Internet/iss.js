'use strict';

const { respond, ansiBlock, kv, title } = require('../../utils/helpers');
const { errorBox } = require('../../utils/cmdutil');
const { getJson } = require('../../utils/web');

module.exports = {
  name: 'iss',
  aliases: ['station'],
  description: 'Position actuelle de la Station spatiale internationale.',
  usage: 'iss',

  async execute(client, message) {
    try {
      const d = await getJson('http://api.open-notify.org/iss-now.json');
      const { latitude, longitude } = d.iss_position;
      return respond(message, `${ansiBlock([title('ISS'), kv('Latitude', latitude, 10), kv('Longitude', longitude, 10)])}<https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=4/${latitude}/${longitude}>`);
    } catch (err) {
      return errorBox(message, `Position indisponible : ${err.message}`);
    }
  }
};
