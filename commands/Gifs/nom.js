'use strict';
const { makeGifCommand } = require('../../utils/gifs');

module.exports = makeGifCommand({ name: "nom", aliases: ["miam"], verbe: "mange", emoji: "😋", solo: true });
