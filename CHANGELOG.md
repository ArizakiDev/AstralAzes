# Changelog

## 1.1.0

Commandes (30 nouvelles)
- Système : `config` (lire / modifier config.json), `cooldown`, `ignore`, `theme`, `topcmds`, `again`, `devmode`.
- Internet : `quote`, `fact`, `exchange`, `minecraft`, `npm`, `holiday`, `shorten`, `expand`, `dns`, `iss`.
- Outils : `base`, `unicode`, `jwt`, `regex` (exécutée avec un délai limite), `palette`.
- Fun : `compliment`, `wyr`, `fight`, `horoscope`. Texte : `owo`.
- Productivité : `bookmark`, `journal`, `stopwatch`.

Options et nouveautés
- `help search <mot>` pour trouver une commande.
- Cooldown réglable par commande, utilisateurs ignorés pour les réponses automatiques, couleur des titres (`theme`).
- Suggestion dans la console quand une commande est mal tapée.
- Compteur d'utilisation des commandes.
- Launcher : éditeur des options de `config.json` (option 17).
- `help` : raccourcis de catégories (`+h admin`, `+h eco`, `+h zik`...), insensibles aux accents, début de nom accepté, raccourcis personnels avec `help alias add`.
- AFK : sauvegardé dans `data/afk.json` (survit aux redémarrages) et `afk off` / `afk status`.

Corrections
- L'AFK se désactivait tout seul : la réponse automatique envoyée par le bot comptait comme un message écrit par toi. Les messages du bot sont maintenant ignorés, et les commandes ne coupent plus l'AFK (réglable avec `afk.disableOnCommand`).
- `avatar`, `userinfo`, `mutual` : l'ancien endpoint `GET /users/{id}` est refusé aux comptes utilisateur, le profil passe maintenant par `/users/{id}/profile`.
- L'alias `journal` de `audit` devient `auditlog`, pour ne pas masquer la nouvelle commande `journal`.

## 1.0.0

Première version publiée.

Bot
- Plus de 200 commandes en 17 catégories : administration de serveurs, automatisation, gifs, mèmes, musique (liens), profil, surveillance, outils, jeux, économie locale, productivité.
- File de régulation du trafic vers Discord, mode prudent, journal d'audit des commandes sensibles.
- Rich Presence rechargée à chaud quand `config.json` change.
- Mises à jour depuis les releases GitHub : `+update`, `+update install`, vérification au démarrage.

Launcher
- Panneau du compte (pseudo, âge, serveurs, amis, estimation de confiance) sans lancer le bot.
- Multi-comptes, historique du compte, sauvegarde et restauration de la config, lecteur de logs.
- Mise à jour par `git pull` ou par les releases quand le dossier n'est pas un dépôt git.

RPC Studio
- Éditeur de Rich Presence avec aperçu, vérification de l'ID d'application, jeux récents.
- Images déposées, collées ou choisies, envoyées sur catbox.moe.
- Enregistrer écrase `config.json` et le bot applique le changement sans redémarrer.
