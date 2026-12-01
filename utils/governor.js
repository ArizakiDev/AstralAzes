'use strict';

// Toutes les actions vers l'API passent par cette file : une requête à la fois,
// intervalle minimum par catégorie, plafonds par minute / heure et pause si Discord renvoie un 429.

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Erreur levée quand le quota de requêtes ne permet pas d'agir dans un délai raisonnable.
class BudgetError extends Error {
  constructor(message) {
    super(message);
    this.name = 'BudgetError';
    this.code = 'BUDGET';
  }
}

class TrafficGovernor {
  constructor(cfg = {}, logger = console) {
    this.cfg = {
      enabled: true,
      globalMinIntervalMs: 900,
      categoryMinIntervalMs: {},
      readMinIntervalMs: 800,
      maxWritesPerMinute: 25,
      maxWritesPerHour: 600,
      maxReadsPerMinute: 40,
      maxWaitMs: 120000,
      rateLimitPauseMs: 15000,
      ...cfg
    };
    this.log = logger;

    this.chain = Promise.resolve(); // file unique : une action à la fois
    this.lastWriteAt = 0;
    this.lastReadAt = 0;
    this.writes = []; // horodatages des écritures (1 h glissante)
    this.reads = []; // horodatages des lectures (1 h glissante)
    this.rest = []; // requêtes REST réellement observées (événement apiRequest)
    this.pausedUntil = 0;
    this.slow = 1; // multiplicateur adaptatif des intervalles (1 = normal, 4 = max)
    this.stats = { writes: 0, reads: 0, rateLimited: 0, byCategory: {}, startedAt: Date.now() };
  }

  // Planifie une action. `category` = 'read' pour une lecture, sinon une écriture
  // (send, edit, respond, delete, react, create, close, action...).
  // Retourne la promesse du résultat de `fn`.
  schedule(category, fn) {
    if (!this.cfg.enabled) return Promise.resolve().then(fn);
    const run = this.chain.then(async () => {
      await this._admit(category);
      const resultat = await fn();
      this.slow = Math.max(1, this.slow * 0.9); // un succès détend progressivement le ralentissement
      return resultat;
    });
    this.chain = run.catch(() => {}); // une erreur ne bloque pas la file
    return run;
  }

  // Attend l'autorisation de passer (intervalles, plafonds, pause 429).
  async _admit(category) {
    const estLecture = category === 'read';
    const limite = Date.now() + this.cfg.maxWaitMs;

    for (;;) {
      const now = Date.now();
      this._purge(now);
      let attente = 0;

      if (this.pausedUntil > now) attente = this.pausedUntil - now;

      if (estLecture) {
        attente = Math.max(attente, this.lastReadAt + this.cfg.readMinIntervalMs * this.slow - now);
        const derniereMinute = this.reads.filter((t) => t > now - 60000);
        if (derniereMinute.length >= this.cfg.maxReadsPerMinute) attente = Math.max(attente, derniereMinute[0] + 60000 - now);
      } else {
        const min = this.cfg.categoryMinIntervalMs[category] ?? this.cfg.globalMinIntervalMs;
        attente = Math.max(attente, this.lastWriteAt + min * this.slow - now);
        const derniereMinute = this.writes.filter((t) => t > now - 60000);
        if (derniereMinute.length >= this.cfg.maxWritesPerMinute) attente = Math.max(attente, derniereMinute[0] + 60000 - now);
        if (this.writes.length >= this.cfg.maxWritesPerHour) attente = Math.max(attente, this.writes[0] + 3600000 - now);
      }

      if (attente <= 0) break;
      if (now + attente > limite) {
        throw new BudgetError(`Quota de requêtes atteint : attente de ${Math.ceil(attente / 1000)}s refusée (maxWaitMs = ${this.cfg.maxWaitMs} ms).`);
      }
      await sleep(Math.min(attente, 5000)); // on réévalue régulièrement (une pause 429 peut s'allonger)
    }

    const now = Date.now();
    if (estLecture) {
      this.reads.push(now);
      this.lastReadAt = now;
      this.stats.reads++;
    } else {
      this.writes.push(now);
      this.lastWriteAt = now;
      this.stats.writes++;
    }
    this.stats.byCategory[category] = (this.stats.byCategory[category] || 0) + 1;
  }

  // Supprime les horodatages de plus d'une heure.
  _purge(now) {
    const seuil = now - 3600000;
    while (this.writes.length && this.writes[0] < seuil) this.writes.shift();
    while (this.reads.length && this.reads[0] < seuil) this.reads.shift();
    while (this.rest.length && this.rest[0] < seuil) this.rest.shift();
  }

  // À appeler à chaque événement `rateLimit` du client : pause globale + ralentissement.
  onRateLimit(info) {
    this.stats.rateLimited++;
    const delaiApi = Number(info && (info.timeout ?? info.retryAfter)) || 0;
    const pause = Math.max(delaiApi, this.cfg.rateLimitPauseMs);
    this.pausedUntil = Math.max(this.pausedUntil, Date.now() + pause);
    this.slow = Math.min(4, this.slow * 1.5);
    this.log.warn(`Rate limit (${(info && (info.route || info.path)) || 'route inconnue'}) : pause globale ${Math.ceil(pause / 1000)}s, ralentissement x${this.slow.toFixed(1)}.`);
  }

  // Comptabilise une requête REST réellement émise par la librairie (événement apiRequest).
  noteRequest() {
    this.rest.push(Date.now());
  }

  // Instantané des compteurs (pour la commande `traffic`).
  status() {
    const now = Date.now();
    this._purge(now);
    const minute = (arr) => arr.filter((t) => t > now - 60000).length;
    return {
      enabled: this.cfg.enabled,
      writesMinute: minute(this.writes),
      writesHour: this.writes.length,
      readsMinute: minute(this.reads),
      restMinute: minute(this.rest),
      restHour: this.rest.length,
      limits: {
        writesMinute: this.cfg.maxWritesPerMinute,
        writesHour: this.cfg.maxWritesPerHour,
        readsMinute: this.cfg.maxReadsPerMinute
      },
      slow: this.slow,
      pausedFor: Math.max(0, this.pausedUntil - now),
      rateLimited: this.stats.rateLimited,
      byCategory: { ...this.stats.byCategory }
    };
  }
}

module.exports = { TrafficGovernor, BudgetError };
