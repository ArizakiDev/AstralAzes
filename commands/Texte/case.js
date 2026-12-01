'use strict';

const { respond } = require('../../utils/helpers');
const { usageError } = require('../../utils/cmdutil');

const mots = (t) => t.replace(/([a-z])([A-Z])/g, '$1 $2').split(/[\s_\-]+/).filter(Boolean);
const cap = (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();

const STYLES = {
  camel: (t) => mots(t).map((w, i) => (i ? cap(w) : w.toLowerCase())).join(''),
  pascal: (t) => mots(t).map(cap).join(''),
  snake: (t) => mots(t).map((w) => w.toLowerCase()).join('_'),
  kebab: (t) => mots(t).map((w) => w.toLowerCase()).join('-'),
  constant: (t) => mots(t).map((w) => w.toUpperCase()).join('_'),
  title: (t) => mots(t).map(cap).join(' ')
};

module.exports = {
  name: 'case',
  aliases: ['casing'],
  description: `Change la casse d'un texte (${Object.keys(STYLES).join(', ')}).`,
  usage: 'case <style> <texte>',

  async execute(client, message, args) {
    const style = (args[0] || '').toLowerCase();
    const texte = args.slice(1).join(' ');
    if (!STYLES[style] || !texte) return usageError(client, message, this);
    return respond(message, STYLES[style](texte));
  }
};
