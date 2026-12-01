'use strict';
const { makeGifCommand } = require('../../utils/gifs');

module.exports = makeGifCommand({ name: "wink", aliases: ["clin"], verbe: "fait un clin d'œil à", emoji: "😉", solo: false });
