'use strict';
const { makeGifCommand } = require('../../utils/gifs');

module.exports = makeGifCommand({ name: "facepalm", aliases: ["fp"], verbe: "fait un facepalm", emoji: "🤦", solo: true });
