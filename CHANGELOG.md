# Changelog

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
