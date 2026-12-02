'use strict';

// npm test : vérifie la santé du projet SANS se connecter à Discord.
// 1. chaque commande se charge et exporte name / description / usage / execute ;
// 2. aucun nom ni alias en double (et aucun alias qui masque une commande) ;
// 3. quelques commandes sans réseau sont exécutées avec un faux message.
// Code de sortie 1 si une vérification échoue.

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const erreurs = [];
const ko = (m) => erreurs.push(m);

/* ---------------------------- 1 + 2 : structure ---------------------------- */

const commandes = new Map();
const alias = new Map();

(function parcourir(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) parcourir(p);
    else if (e.name.endsWith('.js')) {
      const rel = path.relative(ROOT, p);
      try {
        const c = require(p);
        c.category = c.category || path.basename(path.dirname(p)); // comme le chargeur de index.js
        if (!c.name) ko(`${rel} : "name" manquant`);
        else if (typeof c.execute !== 'function') ko(`${rel} : "execute" manquant`);
        else {
          if (!c.description) ko(`${rel} : "description" manquante`);
          if (!c.usage) ko(`${rel} : "usage" manquant`);
          if (commandes.has(c.name)) ko(`${rel} : nom en double "${c.name}" (déjà dans ${commandes.get(c.name).rel})`);
          commandes.set(c.name, { c, rel });
          for (const a of c.aliases || []) {
            if (alias.has(a)) ko(`${rel} : alias en double "${a}" (déjà dans ${alias.get(a)})`);
            alias.set(a, rel);
          }
        }
      } catch (err) {
        ko(`${rel} : erreur de chargement : ${err.message}`);
      }
    }
  }
})(path.join(ROOT, 'commands'));

for (const [a, rel] of alias) if (commandes.has(a)) ko(`${rel} : l'alias "${a}" masque la commande du même nom`);

/* ------------------------------ 3 : exécution ------------------------------ */

const sortie = [];
const faux = () => ({
  attachments: { first: () => null, size: 0 },
  mentions: { users: { first: () => null } },
  channelId: 'test',
  channel: { type: 'GUILD_TEXT', send: async (t) => sortie.push(String(t)) },
  edit: async (t) => {
    sortie.push(String(t));
    return { delete: async () => {}, edit: async () => {} };
  }
});
const client = { prefix: '+', user: { username: 'Test', id: '1' }, commands: new Map([...commandes].map(([n, v]) => [n, v.c])), aliases: new Map(), config: { rateLimit: { bulkDelayMs: 0, jitterMs: 0 }, traffic: { disabledCommands: [] }, customAliases: {} }, governor: { schedule: (_c, f) => f(), cfg: {} }, state: {} };

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const JWT_TEST = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: 'u1', exp: 4102444800 })}.sig`;

// [commande, args, texte attendu dans la sortie]
const SCENARIOS = [
  ['case', ['snake', 'Hello World'], 'hello_world'],
  ['smallcaps', ['abc'], 'ᴀʙᴄ'],
  ['roman', ['1994'], 'MCMXCIV'],
  ['roman', ['MCMXCIV'], '1994'],
  ['percent', ['of', '15', '200'], '30'],
  ['bmi', ['70', '175'], '22.9'],
  ['json', ['{"a":1}'], '"a": 1'],
  ['hash', ['sha256', 'abc'], 'ba7816bf'],
  ['base64', ['enc', 'hello'], 'aGVsbG8='],
  ['help', [], 'commandes'],
  ['help', ['fun'], 'FUN'],
  ['hug', [], 'Précise une cible'],
  ['base', ['ff', '16', '2'], '11111111'],
  ['base', ['255'], 'ff'],
  ['unicode', ['é'], 'U+00E9'],
  ['regex', ['/(\\d+)/g', '|', 'a12', 'b345'], '345'],
  ['palette', ['#ff0000'], '#00ffff'],
  ['owo', ['hello', 'world'], 'hewwo'],
  ['jwt', [JWT_TEST], 'HS256'],
  ['horoscope', ['lion'], 'Lion'],
  ['help', ['search', 'gif'], 'RECHERCHE'],
  ['help', ['admin'], 'ADMINISTRATION'],
  ['help', ['productivité'], 'PRODUCTIVITE'],
  ['help', ['sur'], 'SURVEILLANCE']
];

(async () => {
  for (const [nom, args, attendu] of SCENARIOS) {
    const cmd = commandes.get(nom);
    if (!cmd) {
      ko(`scénario : commande "${nom}" introuvable`);
      continue;
    }
    sortie.length = 0;
    try {
      await cmd.c.execute(client, faux(), args);
      const txt = sortie.join('\n').replace(/\x1b\[[0-9;]*m/g, '');
      if (!txt.includes(attendu)) ko(`scénario +${nom} ${args.join(' ')} : « ${attendu} » absent de la sortie`);
    } catch (err) {
      ko(`scénario +${nom} : exception : ${err.message}`);
    }
  }

  console.log(`${commandes.size} commandes, ${alias.size} alias, ${SCENARIOS.length} scénarios.`);
  if (erreurs.length) {
    console.error(`\n✖ ${erreurs.length} problème(s) :`);
    for (const e of erreurs) console.error('  - ' + e);
    process.exit(1);
  }
  console.log('✔ Tout est OK.');
  process.exit(0);
})();
