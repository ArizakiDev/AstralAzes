'use strict';
const { makeGifCommand } = require('../../utils/gifs');

module.exports = makeGifCommand({ name: "sleep", aliases: ["dormir"], verbe: "dort", emoji: "😴", solo: true });
