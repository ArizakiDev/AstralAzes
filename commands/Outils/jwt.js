'use strict';

const { respond, ansiBlock, A, kv, title, moment } = require('../../utils/helpers');
const { usageError, errorBox } = require('../../utils/cmdutil');

const decoder = (partie) => JSON.parse(Buffer.from(partie.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));

module.exports = {
  name: 'jwt',
  aliases: ['decodejwt'],
  description: 'Décode un JWT (en-tête et contenu) localement, sans le vérifier ni l\'envoyer nulle part.',
  usage: 'jwt <token>',

  async execute(client, message, args) {
    const parties = (args[0] || '').split('.');
    if (parties.length < 2) return usageError(client, message, this);
    let entete;
    let contenu;
    try {
      entete = decoder(parties[0]);
      contenu = decoder(parties[1]);
    } catch {
      return errorBox(message, 'Ce texte n\'est pas un JWT lisible.');
    }

    const lignes = [title('JWT'), kv('Algorithme', entete.alg || '?', 12), kv('Type', entete.typ || '?', 12)];
    for (const [k, v] of Object.entries(contenu).slice(0, 10)) {
      const brut = typeof v === 'object' ? JSON.stringify(v) : String(v);
      const date = ['exp', 'iat', 'nbf'].includes(k) && Number.isFinite(Number(v)) ? ` ${A.gray}(${moment.unix(Number(v)).format('DD/MM/YYYY HH:mm')})` : '';
      lignes.push(kv(k, brut.slice(0, 50) + date, 12));
    }
    if (contenu.exp) lignes.push(Date.now() / 1000 > contenu.exp ? `${A.red}Expiré${A.reset}` : `${A.green}Non expiré${A.reset}`);
    lignes.push(`${A.gray}Signature non vérifiée.${A.reset}`);
    return respond(message, ansiBlock(lignes));
  }
};
