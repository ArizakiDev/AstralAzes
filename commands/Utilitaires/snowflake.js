'use strict';

const { respond, ansiBlock, kv, title, moment } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');

module.exports = {
  name: 'snowflake',
  aliases: ['sf', 'idinfo'],
  description: 'Décode la date de création contenue dans un ID Discord.',
  usage: 'snowflake <ID>',

  async execute(client, message, args) {
    if (!args[0]) return usageError(client, message, this);
    if (!/^\d{15,25}$/.test(args[0])) return errorBox(message, 'ID invalide.');
    const ts = Number((BigInt(args[0]) >> 22n) + 1420070400000n); // époque Discord
    return respond(
      message,
      ansiBlock([title('SNOWFLAKE'), kv('ID', args[0]), kv('Date', moment(ts).format('DD/MM/YYYY HH:mm:ss')), kv('Relatif', moment(ts).fromNow()), kv('Timestamp', ts)])
    );
  }
};
