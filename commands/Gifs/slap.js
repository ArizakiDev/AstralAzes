'use strict';
const { makeGifCommand } = require('../../utils/gifs');

module.exports = makeGifCommand({ name: "slap", aliases: ["gifle"], verbe: "gifle", emoji: "👋", solo: false });
