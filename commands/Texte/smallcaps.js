'use strict';
const { makeTextCommand } = require('../../utils/cmdutil');

const NORMAL = 'abcdefghijklmnopqrstuvwxyz';
const SMALL = [...'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀsᴛᴜᴠᴡxʏᴢ'];
const MAP = Object.fromEntries([...NORMAL].map((c, i) => [c, SMALL[i]]));

module.exports = makeTextCommand({
  name: 'smallcaps',
  aliases: ['petitescaps'],
  description: 'Convertit en petites capitales.',
  transform: (t) => [...t.toLowerCase()].map((c) => MAP[c] || c).join('')
});
