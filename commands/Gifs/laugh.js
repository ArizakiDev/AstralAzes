'use strict';
const { makeGifCommand } = require('../../utils/gifs');

module.exports = makeGifCommand({ name: "laugh", aliases: ["rire"], verbe: "rit aux éclats", emoji: "😂", solo: true });
