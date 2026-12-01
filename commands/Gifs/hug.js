'use strict';
const { makeGifCommand } = require('../../utils/gifs');

module.exports = makeGifCommand({ name: "hug", aliases: ["calin"], verbe: "fait un câlin à", emoji: "🤗", solo: false });
