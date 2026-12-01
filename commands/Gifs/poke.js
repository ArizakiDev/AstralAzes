'use strict';
const { makeGifCommand } = require('../../utils/gifs');

module.exports = makeGifCommand({ name: "poke", aliases: ["piquer"], verbe: "tapote", emoji: "👉", solo: false });
