'use strict';

const UA = 'AstralAzes/1.0';

// GET avec délai maximal ; renvoie la Response (lève une erreur si HTTP != 2xx).
async function get(url, { timeout = 10000, headers = {} } = {}) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, ...headers }, signal: AbortSignal.timeout(timeout) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res;
}

const getJson = async (url, opts) => (await get(url, opts)).json();
const getText = async (url, opts) => (await get(url, opts)).text();

// Télécharge une image (URL) en Buffer.
async function getBuffer(url) {
  return Buffer.from(await (await get(url, { timeout: 20000 })).arrayBuffer());
}

// URL d'image fournie en argument ou en pièce jointe du message.
function imageFrom(message, args) {
  const pj = message.attachments && message.attachments.first();
  if (pj) return pj.url;
  const url = (args || []).find((a) => /^https?:\/\//i.test(a));
  return url || null;
}

module.exports = { get, getJson, getText, getBuffer, imageFrom };
