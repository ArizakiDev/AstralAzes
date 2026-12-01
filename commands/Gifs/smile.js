'use strict';
const { makeGifCommand } = require('../../utils/gifs');

module.exports = makeGifCommand({ name: "smile", aliases: ["sourire"], verbe: "sourit", emoji: "😄", solo: true });
