'use strict';

const { respond, ansiBlock, A, kv, title } = require('../../utils/helpers');
const { errorBox } = require('../../utils/cmdutil');

const PAR_PAGE = 18;

module.exports = {
  name: 'help',
  aliases: ['h', 'aide'],
  description: 'Aide : catégories, commandes d\'une catégorie (paginé) ou détail d\'une commande.',
  usage: 'help [catégorie [page] | commande]',

  async execute(client, message, args) {
    const categories = new Map();
    for (const cmd of client.commands.values()) {
      if (!categories.has(cmd.category)) categories.set(cmd.category, []);
      categories.get(cmd.category).push(cmd);
    }
    const arg = (args[0] || '').toLowerCase();

    // Vue d'ensemble : une ligne par catégorie
    if (!arg) {
      const lignes = [title(`AIDE - ${client.commands.size} commandes`), `${A.gray}Préfixe : ${A.white}${client.prefix}${A.gray} | ${client.prefix}help <catégorie> | ${client.prefix}help <commande>${A.reset}`, ''];
      for (const [cat, cmds] of [...categories.entries()].sort()) lignes.push(kv(cat, `${cmds.length} commande(s)`, 16));
      return respond(message, ansiBlock(lignes));
    }

    // Une catégorie, paginée
    const cat = [...categories.keys()].find((c) => c.toLowerCase() === arg);
    if (cat) {
      const cmds = categories.get(cat).sort((a, b) => a.name.localeCompare(b.name));
      const pages = Math.ceil(cmds.length / PAR_PAGE);
      const page = Math.min(Math.max(parseInt(args[1], 10) || 1, 1), pages);
      const lignes = [title(`${cat.toUpperCase()} - page ${page}/${pages}`), ...cmds.slice((page - 1) * PAR_PAGE, page * PAR_PAGE).map((c) => `${A.cyan}${c.name.padEnd(14)}${A.gray}${(c.description || '').slice(0, 60)}${A.reset}`)];
      if (pages > 1) lignes.push(`${A.gray}${client.prefix}help ${cat.toLowerCase()} ${page < pages ? page + 1 : 1} pour la suite${A.reset}`);
      return respond(message, ansiBlock(lignes));
    }

    // Détail d'une commande
    const cmd = client.commands.get(arg) || client.commands.get(client.aliases.get(arg));
    if (!cmd) return errorBox(message, `Commande ou catégorie inconnue : ${arg}`);
    return respond(
      message,
      ansiBlock([
        title(cmd.name.toUpperCase()),
        kv('Catégorie', cmd.category),
        kv('Description', cmd.description),
        kv('Syntaxe', client.prefix + cmd.usage),
        kv('Alias', (cmd.aliases || []).join(', ') || 'aucun'),
        ...(cmd.sensitive ? [kv('Journalisée', 'oui (audit)')] : []),
        ...(cmd.cooldown ? [kv('Cooldown', `${cmd.cooldown} s`)] : [])
      ])
    );
  }
};
