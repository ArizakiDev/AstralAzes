'use strict';

const { respond, ansiBlock, A, kv, title } = require('../../utils/helpers');
const { errorBox, usageError } = require('../../utils/cmdutil');
const { saveConfig } = require('../../utils/configstore');

const PAR_PAGE = 18;

// Sans accents ni majuscules : "Productivité" et "productivite" donnent la même clé
const norm = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

// Raccourcis intégrés : catégorie (normalisée) -> raccourcis
const RACCOURCIS = {
  administration: ['admin', 'adm', 'serveur', 'srv'],
  automatisation: ['auto', 'automation', 'bot'],
  economie: ['eco', 'money', 'argent', 'coins'],
  fun: ['amusement', 'delire'],
  gifs: ['gif', 'anim', 'actions'],
  gestion: ['gest', 'manage', 'clean', 'nettoyage'],
  internet: ['net', 'web', 'online'],
  jeux: ['jeu', 'game', 'games', 'play'],
  memes: ['meme', 'img'],
  musique: ['music', 'zik', 'son'],
  outils: ['outil', 'tool', 'tools', 'dev'],
  productivite: ['prod', 'todo', 'orga', 'perso'],
  profil: ['profile', 'compte', 'account'],
  surveillance: ['surv', 'spy', 'watch', 'logs'],
  systeme: ['sys', 'system', 'config', 'parametres'],
  texte: ['text', 'txt', 'str', 'ecriture'],
  utilitaires: ['util', 'utils', 'utilitaire', 'infos', 'info']
};

// Trouve la catégorie visée. Priorité : nom exact, raccourci personnel, [si c'est une commande : on s'arrête],
// raccourci intégré, puis début de nom sans ambiguïté. `estCommande(cle)` évite qu'un raccourci cache une vraie commande.
function trouverCategorie(saisie, categories, perso, estCommande = () => false) {
  const cle = norm(saisie);
  if (!cle) return null;
  const parNom = new Map(categories.map((c) => [norm(c), c]));

  if (parNom.has(cle)) return parNom.get(cle);

  for (const [court, cible] of Object.entries(perso || {})) {
    if (norm(court) === cle && parNom.has(norm(cible))) return parNom.get(norm(cible));
  }
  if (estCommande(cle)) return null;

  for (const [nom, courts] of Object.entries(RACCOURCIS)) {
    if (courts.includes(cle) && parNom.has(nom)) return parNom.get(nom);
  }
  if (cle.length >= 2) {
    const candidats = [...parNom.keys()].filter((n) => n.startsWith(cle));
    if (candidats.length === 1) return parNom.get(candidats[0]);
  }
  return null;
}

module.exports = {
  name: 'help',
  aliases: ['h', 'aide', '?', 'man'],
  description: 'Aide : catégories (avec raccourcis), recherche, détail d\'une commande. "help alias add <raccourci> <catégorie>" crée tes raccourcis.',
  usage: 'help [catégorie [page] | commande | search <mot> | alias list|add|del]',

  async execute(client, message, args) {
    const categories = new Map();
    for (const cmd of client.commands.values()) {
      if (!categories.has(cmd.category)) categories.set(cmd.category, []);
      categories.get(cmd.category).push(cmd);
    }
    const arg = (args[0] || '').toLowerCase();
    const perso = client.config.helpAliases || {};

    // Raccourcis personnels de catégories
    if (arg === 'alias') {
      const sub = (args[1] || 'list').toLowerCase();
      if (sub === 'list') {
        const lignes = [title('RACCOURCIS DE CATÉGORIES')];
        for (const [nom, courts] of Object.entries(RACCOURCIS)) {
          const cat = [...categories.keys()].find((c) => norm(c) === nom);
          if (cat) lignes.push(kv(cat, courts.join(', '), 16));
        }
        const siens = Object.entries(perso);
        if (siens.length) {
          lignes.push('', `${A.yellow}Tes raccourcis${A.reset}`);
          for (const [court, cible] of siens) lignes.push(kv(court, cible, 16));
        }
        lignes.push('', `${A.gray}Un début de nom suffit aussi (ex. ${client.prefix}h sur). Ajouter : ${client.prefix}help alias add <raccourci> <catégorie>${A.reset}`);
        return respond(message, ansiBlock(lignes));
      }
      if (sub === 'add') {
        const court = (args[2] || '').toLowerCase();
        const cible = trouverCategorie(args[3] || '', [...categories.keys()], {});
        if (!court || !/^[\p{L}\p{N}_-]{1,20}$/u.test(court)) return usageError(client, message, this);
        if (!cible) return errorBox(message, `Catégorie inconnue : ${args[3] || '(vide)'}`);
        if (trouverCategorie(court, [...categories.keys()], {}) && !perso[court]) return errorBox(message, `« ${court} » désigne déjà une catégorie.`);
        client.config.helpAliases = { ...perso, [court]: cible };
        saveConfig(client);
        return respond(message, ansiBlock([`${A.green}✔ ${client.prefix}h ${court} → ${cible}${A.reset}`]), { deleteAfter: 6000 });
      }
      if (sub === 'del') {
        const court = (args[2] || '').toLowerCase();
        if (!perso[court]) return errorBox(message, 'Raccourci personnel introuvable.');
        const { [court]: _retire, ...reste } = perso;
        client.config.helpAliases = reste;
        saveConfig(client);
        return respond(message, ansiBlock([`${A.green}✔ Raccourci « ${court} » supprimé.${A.reset}`]), { deleteAfter: 5000 });
      }
      return usageError(client, message, this);
    }

    // Recherche par mot-clé dans les noms, alias et descriptions
    if (arg === 'search' || arg === 'cherche') {
      const terme = args.slice(1).join(' ').toLowerCase();
      if (!terme) return errorBox(message, `Précise un mot : ${client.prefix}help search <mot>`);
      const trouvees = [...client.commands.values()].filter((c) => `${c.name} ${(c.aliases || []).join(' ')} ${c.description}`.toLowerCase().includes(terme)).sort((a, b) => a.name.localeCompare(b.name));
      if (!trouvees.length) return errorBox(message, `Aucune commande ne correspond à « ${terme} ».`);
      return respond(message, ansiBlock([title(`RECHERCHE « ${terme} » - ${trouvees.length} résultat(s)`), ...trouvees.slice(0, 18).map((c) => `${A.cyan}${c.name.padEnd(14)}${A.gray}${(c.description || '').slice(0, 60)}${A.reset}`), ...(trouvees.length > 18 ? [`${A.gray}... et ${trouvees.length - 18} autre(s), affine ta recherche.${A.reset}`] : [])]));
    }

    // Vue d'ensemble : une ligne par catégorie
    if (!arg) {
      const lignes = [title(`AIDE - ${client.commands.size} commandes`), `${A.gray}Préfixe : ${A.white}${client.prefix}${A.gray} | ${client.prefix}h <catégorie> | ${client.prefix}h <commande> | ${client.prefix}h search <mot>${A.reset}`, ''];
      for (const [cat, cmds] of [...categories.entries()].sort()) lignes.push(kv(cat, `${cmds.length} commande(s)  ${A.gray}(${(RACCOURCIS[norm(cat)] || []).slice(0, 2).join(', ')})`, 16));
      return respond(message, ansiBlock(lignes));
    }

    // Une catégorie, paginée (nom, raccourci ou début de nom)
    const estCommande = (cle) => client.commands.has(cle) || client.aliases.has(cle);
    const cat = trouverCategorie(arg, [...categories.keys()], perso, estCommande);
    if (cat) {
      const cmds = categories.get(cat).sort((a, b) => a.name.localeCompare(b.name));
      const pages = Math.ceil(cmds.length / PAR_PAGE);
      const page = Math.min(Math.max(parseInt(args[1], 10) || 1, 1), pages);
      const lignes = [title(`${cat.toUpperCase()} - page ${page}/${pages}`), ...cmds.slice((page - 1) * PAR_PAGE, page * PAR_PAGE).map((c) => `${A.cyan}${c.name.padEnd(14)}${A.gray}${(c.description || '').slice(0, 60)}${A.reset}`)];
      if (pages > 1) lignes.push(`${A.gray}${client.prefix}h ${arg} ${page < pages ? page + 1 : 1} pour la suite${A.reset}`);
      return respond(message, ansiBlock(lignes));
    }

    // Détail d'une commande
    const cmd = client.commands.get(arg) || client.commands.get(client.aliases.get(arg));
    if (!cmd) return errorBox(message, `Commande ou catégorie inconnue : ${arg} (${client.prefix}h search ${arg})`);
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
