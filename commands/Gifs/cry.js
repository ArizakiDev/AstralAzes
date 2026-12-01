'use strict';
const { makeGifCommand } = require('../../utils/gifs');

module.exports = makeGifCommand({ name: "cry", aliases: ["pleurer"], verbe: "pleure", emoji: "😭", solo: true });
