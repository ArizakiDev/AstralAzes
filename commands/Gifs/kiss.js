'use strict';
const { makeGifCommand } = require('../../utils/gifs');

module.exports = makeGifCommand({ name: "kiss", aliases: ["bisou"], verbe: "embrasse", emoji: "💋", solo: false });
