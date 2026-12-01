'use strict';
const { makeGifCommand } = require('../../utils/gifs');

module.exports = makeGifCommand({ name: "feed", aliases: ["nourrir"], verbe: "donne à manger à", emoji: "🍙", solo: false });
