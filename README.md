# AstralAzes

Selfbot Discord en Node.js (discord.js-selfbot-v13), avec un launcher en console et un petit éditeur de Rich Presence pour Windows.

Un selfbot automatise un compte utilisateur, ce que les conditions d'utilisation de Discord interdisent. Le compte peut être sanctionné. À utiliser à tes risques, de préférence sur un compte dont tu peux te passer.

## Installation

Il faut Node.js 18 ou plus.

1. Cloner le dépôt.
2. Lancer `install.bat` (ou `npm install`).
3. Copier `.env.example` en `.env` et y mettre ton token dans `TOKEN`.
4. Lancer `launcher.bat`, ou `start.bat` pour démarrer directement avec redémarrage automatique en cas de crash.

`config.json` est créé à partir de `config.example.json` au premier lancement. Il n'est pas versionné, ni le `.env`.

## Launcher

`launcher.bat` (ou `node launcher.js`) ouvre un menu qui permet de :

- démarrer le selfbot ;
- changer le token, le préfixe, le webhook de logs ;
- activer ou désactiver des commandes et la Rich Presence ;
- voir en haut du menu le pseudo, l'âge du compte, le nombre de serveurs et d'amis, sans lancer le bot ;
- enregistrer plusieurs comptes et passer de l'un à l'autre ;
- mettre à jour le projet (`git pull`), sauvegarder ou restaurer la config, lire les logs.

Le "score de confiance" affiché est une estimation calculée en local (ancienneté, e-mail et téléphone vérifiés, 2FA, Nitro, amis, serveurs). Discord ne donne aucun score de ce genre.

## Mises à jour

Les versions sont publiées dans les [releases](../../releases) du dépôt. Le bot vérifie au démarrage s'il y en a une nouvelle (désactivable avec `update.checkOnStart` dans `config.json`).

- `+update` affiche la version installée et la dernière disponible, `+update notes` les nouveautés.
- `+update install` télécharge la release, remplace les fichiers du bot puis redémarre.
- Le launcher fait la même chose (option 14) : `git pull` si le dossier est un dépôt git, sinon par les releases.

Ne sont jamais touchés : `.env`, `config.json`, `data/`, `logs/`, `backups/`, `exports/`, `rpc-profiles/`. Les fichiers remplacés sont copiés dans `backups/pre-update-<ancienne version>/`, les nouvelles clés de config sont ajoutées sans modifier tes valeurs (copie dans `config.json.bak`), et `npm install` est relancé si les dépendances changent.

## Utilisation

Le préfixe par défaut est `+`. Seul le compte connecté peut lancer des commandes.

- `+help` liste les catégories, `+help <catégorie>` ses commandes, `+help <commande>` le détail.
- `+reload` recharge les commandes sans redémarrer.
- `+h <catégorie>` accepte le nom, un raccourci (`admin`, `eco`, `net`, `zik`, `util`, `sys`, `surv`, `prod`...), un début de nom (`+h sur`), avec ou sans accents. `+h alias add <raccourci> <catégorie>` ajoute les tiens, `+h alias list` montre tout.
- `+help search <mot>` cherche une commande par mot-clé.
- `+afk [raison]` active le mode AFK (sauvegardé : il survit à un redémarrage), `+afk off` le coupe, `+afk status` l'affiche. Il se coupe quand tu écris un message normal ; les commandes ne le coupent pas, sauf si `afk.disableOnCommand` vaut `true`.
- `+prefix`, `+autodelete`, `+disable` / `+enable`, `+alias` règlent le bot et écrivent dans `config.json`.
- `+config get|set <chemin> <valeur>` modifie n'importe quelle valeur simple de `config.json` (par exemple `+config set afk.cooldownSeconds 30`). Le launcher a le même éditeur (option 17).
- `+cooldown <commande> <secondes>` limite la fréquence d'une commande, `+ignore add <user>` coupe les réponses automatiques pour quelqu'un, `+theme <couleur>` change la couleur des titres.
- `+topcmds` classe tes commandes les plus utilisées, `+again` relance la dernière, `+devmode on` recharge les commandes dès qu'un fichier change.
- Une commande mal tapée est signalée dans la console avec une suggestion (`suggestions` dans `config.json`).
- `+safemode on` réduit les débits d'actions de moitié.

Catégories : Administration, Automatisation, Economie, Fun, Gifs, Gestion, Internet, Jeux, Memes, Musique, Outils, Productivite, Profil, Surveillance, Systeme, Texte, Utilitaires.

Les commandes sensibles (suppression de serveur, changement de profil, `defase`, `leaveall`...) sont notées dans `logs/audit.log`, que `+audit` affiche.

`+defase <n> DEFASE` brouille le profil et crée des serveurs au hasard. `+defase undo` supprime ces serveurs et remet le profil sauvegardé juste avant.

## Régulation du trafic

Toutes les actions envoyées à Discord passent par une file unique (`utils/governor.js`). Les délais et plafonds se règlent dans la section `traffic` de `config.json`.

## Logs

Les logs sont écrits dans `logs/<catégorie>/AAAA-MM-JJ.jsonl`, réglés par la section `logging` de `config.json` et la commande `+logs`. Rien n'est envoyé ailleurs, sauf un résumé court vers le webhook si `LOG_WEBHOOK_URL` est renseigné.

## RPC Studio

Un éditeur de Rich Presence en C# / WPF. Il existe un `RpcStudio.zip` déjà compilé dans les releases (il faut le runtime .NET 10 Desktop). Pour le compiler soi-même, le SDK .NET est nécessaire : `rpc-studio\build.bat`, le programme arrive dans `rpc-studio\dist\RpcStudio.exe`. Le launcher peut aussi l'ouvrir.

- Aperçu en direct de la carte, validation des limites de Discord.
- L'ID d'application est vérifié auprès de Discord, qui renvoie le nom et l'icône du jeu. Les derniers jeux utilisés sont gardés.
- Les images se déposent dans la fenêtre, se collent avec Ctrl+V ou se choisissent avec un bouton. Elles sont envoyées sur catbox.moe, sans compte ni clé, avec 0x0.st en secours. Le lien est public pour qui l'a.
- Enregistrer écrit le profil dans `rpc-profiles/` et remplace la section `rpc` de `config.json` (copie dans `config.json.bak`). Un bot déjà lancé relit le fichier et applique le changement en quelques secondes. Le profil se réutilise avec `+rpcprofile use <nom>`.

## Tests

`npm test` charge toutes les commandes, repère les noms et alias en double et rejoue quelques commandes avec un faux message. Aucune connexion à Discord.

## Ajouter une commande

Créer un fichier dans `commands/<Catégorie>/` qui exporte :

```js
module.exports = {
  name: 'ping',
  aliases: ['p'],
  description: 'Répond pong.',
  usage: 'ping',
  async execute(client, message, args) {
    // ...
  }
};
```

`+reload` la prend en compte. Pour répondre, utiliser `respond()` de `utils/helpers.js` : le message de commande est édité plutôt que d'en envoyer un nouveau.

## Dossiers

- `data/` : notes, todo, économie, règles d'auto-réponse, comptes du launcher.
- `backups/` : sauvegardes de serveurs (`+backup`) et de la config.
- `exports/` : historiques de salons (`+exportchat`) et exports de rôles.
- `rpc-profiles/` : profils de Rich Presence.
- `logs/` : logs et journal d'audit.

Tout est ignoré par git, sauf les `.gitkeep`.
