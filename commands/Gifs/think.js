'use strict';
const { makeGifCommand } = require('../../utils/gifs');

module.exports = makeGifCommand({ name: "think", aliases: ["penser"], verbe: "réfléchit", emoji: "🤔", solo: true });
