'use strict';

// Moteur de mini-jeux solo : un jeu actif par salon (client.state.games).
// Les coups sont envoyés par l'utilisateur dans le salon (messages courts),
// supprimés automatiquement, et le plateau est mis à jour en place.

const { log } = require('./helpers');

const jeux = (client) => (client.state.games = client.state.games || new Map());

// Démarre un jeu : { type, board (Message), accept(content) -> bool, play(content, game) -> 'continue'|'end' }
function start(client, channelId, game) {
  jeux(client).set(channelId, game);
}

function stop(client, channelId) {
  return jeux(client).delete(channelId);
}

const actif = (client, channelId) => jeux(client).get(channelId);

// Appelé pour chaque message du compte qui n'est PAS une commande. Renvoie true si le message a été consommé.
async function handle(client, message) {
  const game = actif(client, message.channelId);
  if (!game) return false;
  const contenu = message.content.trim().toLowerCase();
  if (!game.accept(contenu)) return false;
  try {
    await client.governor.schedule('delete', () => message.delete()).catch(() => {});
    const etat = await game.play(contenu, game);
    if (game.render) await client.governor.schedule('edit', () => game.board.edit(game.render(game)));
    if (etat === 'end') stop(client, message.channelId);
  } catch (err) {
    log.warn(`jeu : ${err.message}`);
  }
  return true;
}

module.exports = { start, stop, actif, handle };
