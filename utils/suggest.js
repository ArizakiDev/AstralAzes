'use strict';

// Distance d'édition de Levenshtein
function distance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
  }
  return d[a.length][b.length];
}

// Nom de commande le plus proche de `saisie` (2 fautes maximum), ou null
function closest(saisie, noms) {
  if (saisie.length < 4) return null;
  let meilleur = null;
  let dist = 3;
  for (const n of noms) {
    const d = distance(saisie, n);
    if (d < dist) {
      dist = d;
      meilleur = n;
    }
  }
  return meilleur;
}

module.exports = { distance, closest };
