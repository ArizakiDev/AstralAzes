'use strict';
const { makeGifCommand } = require('../../utils/gifs');

module.exports = makeGifCommand({ name: "wave", aliases: ["salut"], verbe: "fait coucou à", emoji: "👋", solo: false });
