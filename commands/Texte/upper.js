'use strict';
const { makeTextCommand } = require('../../utils/cmdutil');

module.exports = makeTextCommand({ name: 'upper', aliases: ['maj'], description: 'Met en MAJUSCULES.', transform: (t) => t.toUpperCase() });
