'use strict';

const dns = require('dns').promises;
const { respond, ansiBlock, A, kv, title } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');

module.exports = {
  name: 'dns',
  aliases: ['lookup', 'nslookup'],
  description: 'Enregistrements DNS d\'un domaine : A, AAAA, MX, NS, TXT.',
  usage: 'dns <domaine>',

  async execute(client, message, args) {
    const domaine = (args[0] || '').toLowerCase().replace(/^https?:\/\//, '').split('/')[0];
    if (!/^([a-z0-9-]+\.)+[a-z]{2,}$/.test(domaine)) return usageError(client, message, this);

    const essayer = async (fn) => {
      try {
        return await fn();
      } catch {
        return null;
      }
    };
    const [a, aaaa, mx, ns, txt] = await Promise.all([
      essayer(() => dns.resolve4(domaine)),
      essayer(() => dns.resolve6(domaine)),
      essayer(() => dns.resolveMx(domaine)),
      essayer(() => dns.resolveNs(domaine)),
      essayer(() => dns.resolveTxt(domaine))
    ]);

    // Repli : certains réseaux bloquent les requêtes DNS directes, la résolution du système passe quand même
    let adressesA = a;
    let adressesAAAA = aaaa;
    if (!a && !aaaa) {
      const toutes = await essayer(() => dns.lookup(domaine, { all: true }));
      if (toutes && toutes.length) {
        adressesA = toutes.filter((x) => x.family === 4).map((x) => x.address);
        adressesAAAA = toutes.filter((x) => x.family === 6).map((x) => x.address);
      }
    }
    if (![adressesA && adressesA.length, adressesAAAA && adressesAAAA.length, mx, ns, txt].some(Boolean)) return errorBox(message, `Aucun enregistrement pour ${domaine}.`);

    const lignes = [title(domaine)];
    if (adressesA && adressesA.length) lignes.push(kv('A', adressesA.slice(0, 4).join(', '), 6));
    if (adressesAAAA && adressesAAAA.length) lignes.push(kv('AAAA', adressesAAAA.slice(0, 2).join(', ').slice(0, 60), 6));
    if (mx) lignes.push(kv('MX', mx.sort((x, y) => x.priority - y.priority).slice(0, 3).map((m) => `${m.priority} ${m.exchange}`).join(', '), 6));
    if (ns) lignes.push(kv('NS', ns.slice(0, 3).join(', '), 6));
    if (txt) lignes.push(kv('TXT', txt.slice(0, 2).map((t) => t.join('').slice(0, 50)).join(' | '), 6));
    return respond(message, ansiBlock(lignes));
  }
};
