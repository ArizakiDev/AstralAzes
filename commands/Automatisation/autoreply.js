'use strict';

const { respond, ansiBlock, A, kv, title } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');
const triggers = require('../../utils/triggers');

module.exports = {
  name: 'autoreply',
  aliases: ['ar', 'autoresponder'],
  description: 'Auto-réponses sur mot-clé. Une règle ne répond que dans les salons autorisés (ou en DM si activé), avec un cooldown.',
  usage: 'autoreply add <mot> => <réponse> | list | del <id> | here <id> | dm <id> | cd <id> <sec> | on | off',

  async execute(client, message, args) {
    const data = triggers.lire('autoreply');
    const sub = (args[0] || 'list').toLowerCase();
    const trouver = (v) => data.rules.find((r) => r.id === parseInt(v, 10));
    const ok = (t) => respond(message, ansiBlock([`${A.green}✔ ${t}${A.reset}`]), { deleteAfter: 5000 });

    if (sub === 'on' || sub === 'off') {
      data.enabled = sub === 'on';
      triggers.ecrire('autoreply', data);
      return ok(`Auto-réponses ${data.enabled ? 'activées' : 'désactivées'}.`);
    }
    if (sub === 'add') {
      const [trigger, ...reste] = args.slice(1).join(' ').split('=>');
      const reply = reste.join('=>').trim();
      if (!trigger.trim() || !reply) return usageError(client, message, this);
      const id = data.rules.length ? Math.max(...data.rules.map((r) => r.id)) + 1 : 1;
      const estDM = message.channel.type === 'DM';
      data.rules.push({ id, trigger: trigger.trim().toLowerCase(), reply, channels: estDM ? [] : [message.channelId], dm: estDM, cooldown: 60 });
      triggers.ecrire('autoreply', data);
      return ok(`Règle #${id} créée pour ${estDM ? 'ce DM' : 'ce salon'} (cooldown 60 s).`);
    }
    if (['del', 'here', 'dm', 'cd'].includes(sub)) {
      const r = trouver(args[1]);
      if (!r) return errorBox(message, 'Règle introuvable.');
      if (sub === 'del') data.rules = data.rules.filter((x) => x !== r);
      else if (sub === 'dm') r.dm = !r.dm;
      else if (sub === 'cd') {
        const s = parseInt(args[2], 10);
        if (!(s >= 5 && s <= 86400)) return usageError(client, message, this);
        r.cooldown = s;
      } else {
        r.channels = r.channels || [];
        r.channels = r.channels.includes(message.channelId) ? r.channels.filter((c) => c !== message.channelId) : [...r.channels, message.channelId];
      }
      triggers.ecrire('autoreply', data);
      return ok('Règle mise à jour.');
    }
    if (sub !== 'list') return usageError(client, message, this);

    const lignes = data.rules.map((r) => kv(`#${r.id} « ${r.trigger} »`, `${r.reply.slice(0, 30)} · ${(r.channels || []).length} salon(s)${r.dm ? ' · DM' : ''} · ${r.cooldown}s`, 18));
    return respond(message, ansiBlock([title(`AUTO-RÉPONSES (${data.enabled ? 'ON' : 'OFF'})`), ...(lignes.length ? lignes : [`${A.gray}Aucune règle.${A.reset}`])]));
  }
};
