'use strict';
const { makeGifCommand } = require('../../utils/gifs');

module.exports = makeGifCommand({ name: "bonk", aliases: ["bonkh"], verbe: "donne un coup de batte (bonk) à", emoji: "🔨", solo: false, source: "waifu" });
