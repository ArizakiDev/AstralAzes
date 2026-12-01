'use strict';

const fs = require('fs');
const path = require('path');
const { respond, ansiBlock, A, kv, title, moment } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');
const logger = require('../../utils/logger');

const CONFIG_PATH = path.join(__dirname, '..', '..', 'config.json');

// Persiste config.logging dans config.json (l'objet en mémoire est partagé : effet immédiat).
function persist(client) {
  const disk = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
  disk.logging = client.config.logging;
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(disk, null, 2) + '\n');
}

const fmtSize = (b) => (b > 1048576 ? `${(b / 1048576).toFixed(1)} Mo` : `${Math.ceil(b / 1024)} Ko`);

function fmtEntry(e) {
  const extra = e.before !== undefined ? ` | avant: ${e.before} | après: ${e.after}` : e.content ? ` | ${e.content}` : '';
  return `${A.gray}${moment(e.t).format('DD/MM HH:mm:ss')} ${A.white}${e.summary}${A.gray}${extra.slice(0, 160)}${A.reset}`;
}

module.exports = {
  name: 'logs',
  aliases: ['log'],
  description: 'Gère les logs persistants : état, activation par catégorie, lecture, recherche, purge.',
  usage: 'logs [status | on | off | scope <dm|mentions|all> | <catégorie> <on|off> | tail <catégorie> [n] | search <texte> | stats | purge <jours> | ignore <guild|channel|user> <id>]',

  async execute(client, message, args) {
    const cfg = (client.config.logging = client.config.logging || {});
    const sub = (args[0] || 'status').toLowerCase();
    const cats = Object.keys(logger.CATEGORIES);

    if (sub === 'status') {
      const s = logger.settings();
      const lines = [
        title('LOGS'),
        kv('État', s.enabled ? 'activés' : 'désactivés'),
        kv('Portée messages', s.messageScope),
        kv('Rétention', s.retentionDays ? `${s.retentionDays} jours` : 'illimitée'),
        kv('Dossier', 'logs/'),
        '',
        ...cats.map((c) => `${logger.isEnabled(c) ? A.green + '✔' : A.red + '✖'} ${A.white}${c}${A.reset}`)
      ];
      return respond(message, ansiBlock(lines));
    }

    if (sub === 'on' || sub === 'off') {
      cfg.enabled = sub === 'on';
      persist(client);
      return respond(message, ansiBlock([`${A.green}✔ Logs ${cfg.enabled ? 'activés' : 'désactivés'}.${A.reset}`]), { deleteAfter: 4000 });
    }

    if (sub === 'scope') {
      const v = (args[1] || '').toLowerCase();
      if (!['dm', 'mentions', 'all'].includes(v)) return usageError(client, message, this);
      cfg.messageScope = v;
      persist(client);
      return respond(message, ansiBlock([`${A.green}✔ Messages journalisés : ${v}${A.reset}`, `${A.gray}dm = MP seulement | mentions = MP + mentions | all = tous les serveurs${A.reset}`]), { deleteAfter: 6000 });
    }

    if (cats.includes(sub)) {
      const v = (args[1] || '').toLowerCase();
      if (!['on', 'off'].includes(v)) return usageError(client, message, this);
      cfg.categories = cfg.categories || {};
      cfg.categories[sub] = v === 'on';
      persist(client);
      return respond(message, ansiBlock([`${A.green}✔ Catégorie ${sub} : ${v}${A.reset}`]), { deleteAfter: 4000 });
    }

    if (sub === 'tail') {
      const cat = (args[1] || '').toLowerCase();
      if (!cats.includes(cat)) return errorBox(message, `Catégorie inconnue. Valides : ${cats.join(', ')}`);
      const entries = logger.tail(cat, Math.min(Math.max(parseInt(args[2], 10) || 8, 1), 20));
      if (!entries.length) return errorBox(message, 'Aucune entrée pour cette catégorie.');
      return respond(message, ansiBlock([title(`${cat} - dernières entrées`), ...entries.map(fmtEntry)]), { deleteAfter: 60000 });
    }

    if (sub === 'search') {
      const term = args.slice(1).join(' ');
      if (term.length < 2) return usageError(client, message, this);
      const hits = logger.search(term, null, 10);
      if (!hits.length) return errorBox(message, 'Aucun résultat.');
      return respond(message, ansiBlock([title(`Recherche : ${term}`), ...hits.map((e) => `${A.cyan}${e.cat.padEnd(8)}${fmtEntry(e)}`)]), { deleteAfter: 60000 });
    }

    if (sub === 'stats') {
      const rows = logger.stats();
      const total = rows.reduce((a, r) => a + r.size, 0);
      return respond(
        message,
        ansiBlock([title('STATISTIQUES DES LOGS'), ...rows.filter((r) => r.entries).map((r) => kv(r.cat, `${r.entries} entrées (${fmtSize(r.size)})`, 12)), kv('Total', fmtSize(total), 12)]),
        { deleteAfter: 60000 }
      );
    }

    if (sub === 'purge') {
      const days = parseInt(args[1], 10);
      if (!(days >= 0)) return usageError(client, message, this);
      const n = logger.purge(days || 0.0001); // 0 = tout ce qui est antérieur à aujourd'hui
      return respond(message, ansiBlock([`${A.green}✔ ${n} fichier(s) de log supprimé(s).${A.reset}`]), { deleteAfter: 5000 });
    }

    if (sub === 'ignore') {
      const kind = (args[1] || '').toLowerCase();
      const id = args[2];
      const key = { guild: 'ignoredGuilds', channel: 'ignoredChannels', user: 'ignoredUsers' }[kind];
      if (!key || !/^\d{15,25}$/.test(id || '')) return usageError(client, message, this);
      const list = (cfg[key] = cfg[key] || []);
      const i = list.indexOf(id);
      if (i >= 0) list.splice(i, 1);
      else list.push(id);
      persist(client);
      return respond(message, ansiBlock([`${A.green}✔ ${kind} ${id} : ${i >= 0 ? 'de nouveau journalisé' : 'ignoré'}${A.reset}`]), { deleteAfter: 5000 });
    }

    return usageError(client, message, this);
  }
};
