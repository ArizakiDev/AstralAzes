'use strict';

const { respond, ansiBlock, A, title } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');
const { isPrivateHost } = require('../../utils/web');

const MAX_SAUTS = 8;

module.exports = {
  name: 'expand',
  aliases: ['unshorten', 'suivre'],
  description: 'Suit les redirections d\'un lien raccourci pour voir où il mène, sans l\'ouvrir.',
  usage: 'expand <url>',

  async execute(client, message, args) {
    let url;
    try {
      url = new URL(args[0]);
    } catch {
      return usageError(client, message, this);
    }

    const chaine = [url.href];
    try {
      for (let i = 0; i < MAX_SAUTS; i++) {
        if (!/^https?:$/.test(url.protocol) || isPrivateHost(url.hostname)) return errorBox(message, `Adresse refusée : ${url.hostname}`);
        let res = await fetch(url.href, { method: 'HEAD', redirect: 'manual', headers: { 'User-Agent': 'Mozilla/5.0 (compatible; AstralAzes)' }, signal: AbortSignal.timeout(8000) });
        if (res.status === 405 || res.status === 403) res = await fetch(url.href, { redirect: 'manual', headers: { 'User-Agent': 'Mozilla/5.0 (compatible; AstralAzes)' }, signal: AbortSignal.timeout(8000) });
        const suite = res.headers.get('location');
        if (res.status >= 300 && res.status < 400 && suite) {
          url = new URL(suite, url);
          chaine.push(url.href);
        } else {
          break;
        }
      }
    } catch (err) {
      return errorBox(message, `Suivi impossible : ${err.message}`);
    }

    const final = new URL(chaine[chaine.length - 1]);
    return respond(message, ansiBlock([title(`${chaine.length - 1} redirection(s)`), ...chaine.map((u, i) => `${A.gray}${i === chaine.length - 1 ? '→' : '·'} ${A.white}${u.slice(0, 90)}${A.reset}`), `${A.cyan}Destination : ${final.hostname}${A.reset}`]));
  }
};
