'use strict';
const { makeGifCommand } = require('../../utils/gifs');

module.exports = makeGifCommand({ name: "bite", aliases: ["mordre"], verbe: "mord", emoji: "😬", solo: false });
