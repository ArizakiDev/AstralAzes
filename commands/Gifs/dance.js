'use strict';
const { makeGifCommand } = require('../../utils/gifs');

module.exports = makeGifCommand({ name: "dance", aliases: ["danser"], verbe: "danse", emoji: "💃", solo: true });
