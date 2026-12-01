'use strict';
const { makeGifCommand } = require('../../utils/gifs');

module.exports = makeGifCommand({ name: "punch", aliases: ["coup"], verbe: "met un coup de poing à", emoji: "👊", solo: false });
