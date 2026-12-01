'use strict';

// Mise à jour depuis les releases GitHub. Utilisé par la commande update, le démarrage du bot et le launcher.
// Aucune dépendance externe : seulement fetch et les modules Node.

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const REPO_PAR_DEFAUT = 'ArizakiDev/AstralAzes';
const UA = 'AstralAzes-updater';
const TAILLE_MAX = 50 * 1024 * 1024;

// Jamais écrasés ni supprimés par une mise à jour
const PROTEGES = new Set(['.env', 'config.json', 'config.json.bak', 'data', 'logs', 'backups', 'exports', 'rpc-profiles', 'node_modules', '.git']);

const lireJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));

function currentVersion() {
  return lireJson(path.join(ROOT, 'package.json')).version;
}

// "v1.2.3" -> [1, 2, 3] (un suffixe -beta ou +build est ignoré)
function parseVersion(v) {
  const n = String(v).trim().replace(/^v/i, '').split(/[-+]/)[0].split('.').map((x) => parseInt(x, 10) || 0);
  while (n.length < 3) n.push(0);
  return n;
}

// -1 si a < b, 0 si égales, 1 si a > b
function compareVersions(a, b) {
  const x = parseVersion(a);
  const y = parseVersion(b);
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1;
  return 0;
}

async function checkLatest(repo = REPO_PAR_DEFAUT) {
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error(`dépôt invalide : ${repo}`);
  const res = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
    headers: { Accept: 'application/vnd.github+json', 'User-Agent': UA },
    signal: AbortSignal.timeout(10000)
  });
  if (res.status === 404) throw new Error('aucune release publiée (ou dépôt privé)');
  if (res.status === 403 || res.status === 429) throw new Error('limite de requêtes GitHub atteinte, réessaie plus tard');
  if (!res.ok) throw new Error(`HTTP ${res.status}`);

  const r = await res.json();
  const current = currentVersion();
  return {
    repo,
    current,
    latest: String(r.tag_name).replace(/^v/i, ''),
    tag: r.tag_name,
    newer: compareVersions(r.tag_name, current) > 0,
    notes: r.body || '',
    url: r.html_url,
    zipUrl: r.zipball_url,
    publishedAt: r.published_at
  };
}

// Décompresse un zip avec ce que le système propose : tar (Windows 10+, macOS), unzip, PowerShell.
function extraire(zip, dest) {
  fs.mkdirSync(dest, { recursive: true });
  const essais = [];
  if (process.platform === 'win32') essais.push([path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe'), ['-xf', zip, '-C', dest]]);
  essais.push(['tar', ['-xf', zip, '-C', dest]]);
  essais.push(['unzip', ['-q', zip, '-d', dest]]);
  if (process.platform === 'win32') {
    essais.push(['powershell', ['-NoProfile', '-Command', `Expand-Archive -LiteralPath '${zip.replace(/'/g, "''")}' -DestinationPath '${dest.replace(/'/g, "''")}' -Force`]]);
  }
  for (const [cmd, args] of essais) {
    const r = spawnSync(cmd, args, { stdio: 'ignore' });
    if (r.status === 0 && fs.readdirSync(dest).length) return;
  }
  throw new Error('impossible de décompresser l\'archive (tar, unzip et PowerShell ont échoué)');
}

function* fichiersDe(dir, base = dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* fichiersDe(p, base);
    else yield path.relative(base, p);
  }
}

// Copie l'archive sur le projet : fichiers protégés ignorés, anciennes versions sauvegardées.
function copierVersion(source, destination, sauvegarde) {
  const bilan = { remplaces: 0, nouveaux: 0, identiques: 0 };
  const racine = path.resolve(destination) + path.sep;
  for (const rel of fichiersDe(source)) {
    if (PROTEGES.has(rel.split(path.sep)[0])) continue;
    const cible = path.resolve(destination, rel);
    if (!cible.startsWith(racine)) continue; // chemin suspect : on ne sort jamais du projet

    const neuf = fs.readFileSync(path.join(source, rel));
    if (fs.existsSync(cible)) {
      if (neuf.equals(fs.readFileSync(cible))) { bilan.identiques++; continue; }
      const copie = path.join(sauvegarde, rel);
      fs.mkdirSync(path.dirname(copie), { recursive: true });
      fs.copyFileSync(cible, copie);
      bilan.remplaces++;
    } else {
      bilan.nouveaux++;
    }
    fs.mkdirSync(path.dirname(cible), { recursive: true });
    fs.writeFileSync(cible, neuf);
  }
  return bilan;
}

// Ajoute à `cible` les clés présentes dans `modele` mais absentes (ne modifie jamais une valeur existante).
function completer(cible, modele) {
  let ajoutees = 0;
  for (const [k, v] of Object.entries(modele)) {
    if (!(k in cible)) {
      cible[k] = v;
      ajoutees++;
    } else if (v && typeof v === 'object' && !Array.isArray(v) && cible[k] && typeof cible[k] === 'object' && !Array.isArray(cible[k])) {
      ajoutees += completer(cible[k], v);
    }
  }
  return ajoutees;
}

function completerConfig() {
  const fichier = path.join(ROOT, 'config.json');
  const exemple = path.join(ROOT, 'config.example.json');
  if (!fs.existsSync(fichier) || !fs.existsSync(exemple)) return 0;
  const cfg = lireJson(fichier);
  const n = completer(cfg, lireJson(exemple));
  if (n) {
    fs.copyFileSync(fichier, fichier + '.bak');
    fs.writeFileSync(fichier, JSON.stringify(cfg, null, 2) + '\n', 'utf8');
  }
  return n;
}

// Télécharge et installe la version décrite par `info` (résultat de checkLatest).
async function install(info, etape = () => {}) {
  const hote = new URL(info.zipUrl).hostname;
  if (!['api.github.com', 'codeload.github.com'].includes(hote)) throw new Error(`adresse de téléchargement refusée : ${hote}`);

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'astralazes-update-'));
  try {
    etape('Téléchargement de la version ' + info.latest);
    const res = await fetch(info.zipUrl, { headers: { 'User-Agent': UA, Accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(90000) });
    if (!res.ok) throw new Error(`téléchargement impossible (HTTP ${res.status})`);
    const zip = Buffer.from(await res.arrayBuffer());
    if (zip.length > TAILLE_MAX) throw new Error('archive anormalement lourde, abandon');
    if (zip.subarray(0, 2).toString() !== 'PK') throw new Error('le fichier téléchargé n\'est pas une archive zip');

    const fichierZip = path.join(tmp, 'release.zip');
    fs.writeFileSync(fichierZip, zip);
    etape('Décompression');
    const dossier = path.join(tmp, 'contenu');
    extraire(fichierZip, dossier);

    // GitHub place tout dans un dossier unique
    const entrees = fs.readdirSync(dossier, { withFileTypes: true });
    const source = entrees.length === 1 && entrees[0].isDirectory() ? path.join(dossier, entrees[0].name) : dossier;
    if (!fs.existsSync(path.join(source, 'package.json')) || !fs.existsSync(path.join(source, 'index.js'))) throw new Error('archive inattendue (package.json ou index.js manquant)');
    const nouveauPkg = lireJson(path.join(source, 'package.json'));
    if (nouveauPkg.name !== 'astralazes') throw new Error(`archive d'un autre projet (${nouveauPkg.name})`);

    const ancienPkg = lireJson(path.join(ROOT, 'package.json'));
    const sauvegarde = path.join(ROOT, 'backups', `pre-update-${ancienPkg.version}`);
    etape('Copie des fichiers');
    const bilan = copierVersion(source, ROOT, sauvegarde);
    const cles = completerConfig();

    let npm = 'non nécessaire';
    if (JSON.stringify(ancienPkg.dependencies) !== JSON.stringify(nouveauPkg.dependencies)) {
      etape('Mise à jour des dépendances (npm install)');
      const r = spawnSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['install', '--no-audit', '--no-fund'], { cwd: ROOT, stdio: 'ignore', shell: process.platform === 'win32' });
      npm = r.status === 0 ? 'ok' : 'échec : lance npm install à la main';
    }
    return { ...bilan, version: nouveauPkg.version, ancienneVersion: ancienPkg.version, sauvegarde, clesDeConfigAjoutees: cles, npm };
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

module.exports = { currentVersion, compareVersions, checkLatest, install, extraire, copierVersion, completer, PROTEGES };
