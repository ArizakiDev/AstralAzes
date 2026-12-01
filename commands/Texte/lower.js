'use strict';
const { makeTextCommand } = require('../../utils/cmdutil');

module.exports = makeTextCommand({ name: 'lower', aliases: ['min'], description: 'Met en minuscules.', transform: (t) => t.toLowerCase() });
