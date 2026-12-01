'use strict';

const { respond, ansiBlock, A, kv, title } = require('../../utils/helpers');
const { errorBox } = require('../../utils/cmdutil');

module.exports = {
  name: 'crypto',
  aliases: ['coin', 'btc'],
  description: 'Cours d\'une cryptomonnaie via CoinGecko (nom de l\'id : bitcoin, ethereum, solana...).',
  usage: 'crypto [id=bitcoin] [devise=eur]',

  async execute(client, message, args) {
    const coin = (args[0] || 'bitcoin').toLowerCase();
    const devise = (args[1] || 'eur').toLowerCase();
    try {
      const res = await fetch(`https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(coin)}&vs_currencies=${encodeURIComponent(devise)}&include_24hr_change=true`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const d = (await res.json())[coin];
      if (!d || d[devise] === undefined) return errorBox(message, 'Cryptomonnaie ou devise inconnue.');

      const variation = d[`${devise}_24h_change`];
      const couleur = variation >= 0 ? A.green : A.red;
      return respond(
        message,
        ansiBlock([title(coin.toUpperCase()), kv('Prix', `${d[devise].toLocaleString('fr-FR')} ${devise.toUpperCase()}`, 10), kv('24 h', `${couleur}${variation >= 0 ? '+' : ''}${variation.toFixed(2)} %`, 10)])
      );
    } catch (err) {
      return errorBox(message, `CoinGecko indisponible : ${err.message}`);
    }
  }
};
