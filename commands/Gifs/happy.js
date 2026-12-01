'use strict';
const { makeGifCommand } = require('../../utils/gifs');

module.exports = makeGifCommand({ name: "happy", aliases: ["joie"], verbe: "est content", emoji: "😁", solo: true });
