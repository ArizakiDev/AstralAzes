'use strict';
const { makeGifCommand } = require('../../utils/gifs');

module.exports = makeGifCommand({ name: "pat", aliases: ["headpat"], verbe: "caresse la tête de", emoji: "🫳", solo: false });
