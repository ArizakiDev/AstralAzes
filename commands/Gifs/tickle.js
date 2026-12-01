'use strict';
const { makeGifCommand } = require('../../utils/gifs');

module.exports = makeGifCommand({ name: "tickle", aliases: ["chatouille"], verbe: "chatouille", emoji: "🤭", solo: false });
