'use strict';

// Mode prudent : ralentit le régulateur de trafic pour les actions risquées
// (intervalles x2, plafonds d'écritures / lectures divisés par 2).

// Renvoie la section "traffic" à utiliser selon l'état du mode prudent.
function effectiveTraffic(traffic, safe) {
  if (!safe) return traffic;
  const cat = {};
  for (const [k, v] of Object.entries(traffic.categoryMinIntervalMs || {})) cat[k] = v * 2;
  return {
    ...traffic,
    globalMinIntervalMs: (traffic.globalMinIntervalMs || 900) * 2,
    readMinIntervalMs: (traffic.readMinIntervalMs || 800) * 2,
    categoryMinIntervalMs: cat,
    maxWritesPerMinute: Math.max(5, Math.floor((traffic.maxWritesPerMinute || 25) / 2)),
    maxWritesPerHour: Math.max(50, Math.floor((traffic.maxWritesPerHour || 600) / 2)),
    maxReadsPerMinute: Math.max(8, Math.floor((traffic.maxReadsPerMinute || 40) / 2))
  };
}

// Applique l'état courant (client.config.safeMode) au régulateur en marche.
function apply(client) {
  if (!client.governor) return;
  client.governor.cfg = { ...client.governor.cfg, ...effectiveTraffic(client.config.traffic, !!client.config.safeMode) };
}

module.exports = { effectiveTraffic, apply };
