'use strict';

// Cache mémoire avec durée de vie (TTL) et taille maximale.
// Évite de redemander à l'API des informations déjà connues.
class TTLCache {
  constructor(ttlMs = 600000, max = 200) {
    this.ttl = ttlMs;
    this.max = max;
    this.map = new Map();
  }

  get(key) {
    const e = this.map.get(key);
    if (!e) return undefined;
    if (Date.now() > e.expire) {
      this.map.delete(key);
      return undefined;
    }
    return e.value;
  }

  set(key, value) {
    if (this.map.size >= this.max) this.map.delete(this.map.keys().next().value); // éviction FIFO
    this.map.set(key, { value, expire: Date.now() + this.ttl });
  }

  delete(key) {
    this.map.delete(key);
  }

  get size() {
    return this.map.size;
  }
}

module.exports = { TTLCache };
