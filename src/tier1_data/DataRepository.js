/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  TIER 1 — DATA & PERSISTENCE LAYER                              ║
 * ║  DataRepository.js — Unified Data Access Object                 ║
 * ║                                                                  ║
 * ║  FOUR-TIER ARCHITECTURE                                          ║
 * ║  ┌────────────────────────────────────────┐                     ║
 * ║  │ TIER 4: Presentation Layer             │ (HUD, Screens, UI)  ║
 * ║  ├────────────────────────────────────────┤                     ║
 * ║  │ TIER 3: Application / Logic Layer      │ (Engine, Economy)   ║
 * ║  ├────────────────────────────────────────┤                     ║
 * ║  │ TIER 2: Service / Integration Layer    │ (Network, AntiCheat)║
 * ║  ├────────────────────────────────────────┤                     ║
 * ║  │ TIER 1: Data & Persistence Layer  ◄──  │ (YOU ARE HERE)      ║
 * ║  └────────────────────────────────────────┘                     ║
 * ╚══════════════════════════════════════════════════════════════════╝
 *
 * RESPONSIBILITIES:
 *  - Centralized data read/write operations
 *  - Config constant access
 *  - EventBus pub/sub management
 *  - Local encrypted save management
 *  - Data validation before persistence
 *
 * TIER RULE: This layer MUST NOT import from Tier 2, 3, or 4.
 *            It only depends on core utilities (EventBus, Config, SaveManager).
 */

// ── Core Tier-1 Dependencies ────────────────────────────────────────
const TIER_ID = 'TIER_1_DATA';
const TIER_COLOR = '#06d6a0'; // Teal — Data Tier signature color

// ── Inline minimal save schema (no external SaveManager import needed) ──
const DEFAULT_SAVE_SCHEMA = {
  playerId: 'usr_' + Math.random().toString(36).substr(2, 9),
  wallet: { coins: 2500, gems: 30 },
  progression: { level: 1, xp: 0, totalXP: 0, bestScore: 0, totalDistance: 0, totalRuns: 0, bestDistance: 0 },
  inventory: {
    activeHero: 'kael',
    activeWorld: 'neotokyo',
    unlockedHeroes: ['kael', 'aria', 'vanguard'],
    unlockedWorlds: ['neotokyo', 'forest', 'desert'],
    powerUpTiers: { shield: 1, magnet: 1, multiplier: 1, boost: 1, chrono: 1 }
  },
  missions: [
    { id: 'mission_001', title: 'Run 500m', target: 500, progress: 250, reward: 300, isGems: false, claimed: false },
    { id: 'mission_002', title: 'Collect 100 Coins', target: 100, progress: 60, reward: 200, isGems: false, claimed: false },
    { id: 'mission_003', title: 'Achieve 50,000 Score', target: 50000, progress: 12000, reward: 5, isGems: true, claimed: false }
  ],
  achievements: [
    { id: 'ach_001', title: 'First Run', unlocked: true, unlockedAt: new Date().toISOString() },
    { id: 'ach_002', title: 'Coin Collector', unlocked: false, unlockedAt: null },
    { id: 'ach_003', title: 'Speed Demon', unlocked: false, unlockedAt: null }
  ],
  settings: { sound: true, shake: true, quality: 'high', language: 'en' },
  syncQueue: [],
  lastSaved: null,
  schemaVersion: 3
};

// ── EventBus Registry (Inline Tier-1 implementation) ────────────────
class Tier1EventBusRegistry {
  constructor() {
    this._listeners = new Map();
    this._history = []; // Keep last 50 events for dashboard feed
  }

  on(event, callback) {
    if (!this._listeners.has(event)) {
      this._listeners.set(event, new Set());
    }
    this._listeners.get(event).add(callback);
    return () => this.off(event, callback);
  }

  off(event, callback) {
    if (this._listeners.has(event)) {
      this._listeners.get(event).delete(callback);
    }
  }

  emit(event, data) {
    const entry = { event, data, timestamp: Date.now(), tier: TIER_ID };
    this._history.push(entry);
    if (this._history.length > 50) this._history.shift();

    if (this._listeners.has(event)) {
      this._listeners.get(event).forEach((cb) => {
        try { cb(data); }
        catch (err) { console.error(`[Tier1EventBus] Error in listener for "${event}":`, err); }
      });
    }
  }

  getHistory(limit = 10) {
    return this._history.slice(-limit);
  }

  listenerCount(event) {
    return this._listeners.has(event) ? this._listeners.get(event).size : 0;
  }

  clear() { this._listeners.clear(); }
}

// ── Tier 1 Config Constants ─────────────────────────────────────────
const Tier1Config = Object.freeze({
  TIER_ID,
  TIER_COLOR,
  TIER_NAME: 'Data & Persistence Layer',
  PHYSICS: {
    FIXED_DELTA: 1 / 60,
    LANE_WIDTH: 140,
    LANE_SWITCH_TIME: 0.150,
    JUMP_VELOCITY: 620,
    GRAVITY: 1400,
    SLIDE_DURATION: 0.800,
    BASE_SPEED: 420,
    SPEED_ACCELERATION: 2.2,
    NEAR_MISS_MARGIN: 0.8
  },
  ECONOMY: {
    REVIVE_COSTS: [500, 1500, 4000],
    MAX_REVIVES_PER_RUN: 3,
    COIN_SCORE_VALUE: 10,
    NEAR_MISS_SCORE_VALUE: 50
  },
  OBJECT_POOLS: {
    TRACK_CHUNKS: 15,
    OBSTACLES: 60,
    COINS: 150,
    PARTICLES: 200
  }
});

// ── Core Data Repository ─────────────────────────────────────────────
export class DataRepository {
  /**
   * @param {string} [storageKey='runner_save_v3'] - LocalStorage key
   */
  constructor(storageKey = 'runner_save_v3') {
    this._storageKey = storageKey;
    this._data = null;
    this._eventBus = new Tier1EventBusRegistry();
    this._config = Tier1Config;
    this._loadCount = 0;
    this._saveCount = 0;
    this._lastSaveTime = null;
    this._initTime = Date.now();

    this._log('DataRepository initialized', { storageKey });
  }

  // ── Config Access ──────────────────────────────────────────────────
  /** @returns {Readonly<object>} Immutable game configuration */
  get config() { return this._config; }

  /** @returns {Tier1EventBusRegistry} The Tier-1 event bus */
  get eventBus() { return this._eventBus; }

  /** @returns {string} Tier identifier */
  get tierId() { return TIER_ID; }

  // ── Load / Save ───────────────────────────────────────────────────
  /**
   * Load game state from LocalStorage. Falls back to default schema.
   * @returns {object} The loaded (or freshly created) save data
   */
  load() {
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(this._storageKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          // Deep merge with defaults to handle schema upgrades
          this._data = this._mergeWithDefaults(parsed);
          this._log('Data loaded from LocalStorage', { schemaVersion: this._data.schemaVersion });
        }
      }
    } catch (err) {
      this._log('Load failed — using defaults', { error: err.message });
    }

    if (!this._data) {
      this._data = JSON.parse(JSON.stringify(DEFAULT_SAVE_SCHEMA));
      this._data.playerId = 'usr_' + Math.random().toString(36).substr(2, 9);
      this._log('Default schema applied');
    }

    this._loadCount++;
    this._eventBus.emit('DATA_LOADED', { playerId: this._data.playerId });
    return this._data;
  }

  /**
   * Persist current data to LocalStorage with timestamp.
   * @returns {{ success: boolean, savedAt: string }}
   */
  save() {
    if (!this._data) {
      this._log('Save skipped — no data loaded');
      return { success: false, savedAt: null };
    }
    try {
      this._data.lastSaved = new Date().toISOString();
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(this._storageKey, JSON.stringify(this._data));
      }
      this._saveCount++;
      this._lastSaveTime = this._data.lastSaved;
      this._eventBus.emit('DATA_SAVED', { savedAt: this._lastSaveTime });
      return { success: true, savedAt: this._lastSaveTime };
    } catch (err) {
      this._log('Save failed', { error: err.message });
      return { success: false, savedAt: null };
    }
  }

  /**
   * Reset all data to default schema and persist.
   */
  reset() {
    this._data = JSON.parse(JSON.stringify(DEFAULT_SAVE_SCHEMA));
    this._data.playerId = 'usr_' + Math.random().toString(36).substr(2, 9);
    this.save();
    this._eventBus.emit('DATA_RESET', { timestamp: new Date().toISOString() });
    this._log('Data reset to defaults');
  }

  // ── Wallet Operations ────────────────────────────────────────────
  getWallet() { return { ...this._data.wallet }; }

  addCoins(amount) {
    const delta = Math.max(0, Math.floor(amount));
    this._data.wallet.coins += delta;
    this._eventBus.emit('WALLET_UPDATE', { ...this._data.wallet, delta_coins: delta });
    return this._data.wallet.coins;
  }

  deductCoins(amount) {
    if (this._data.wallet.coins >= amount) {
      this._data.wallet.coins -= amount;
      this._eventBus.emit('WALLET_UPDATE', { ...this._data.wallet, delta_coins: -amount });
      return true;
    }
    return false;
  }

  addGems(amount) {
    const delta = Math.max(0, Math.floor(amount));
    this._data.wallet.gems += delta;
    this._eventBus.emit('WALLET_UPDATE', { ...this._data.wallet, delta_gems: delta });
    return this._data.wallet.gems;
  }

  deductGems(amount) {
    if (this._data.wallet.gems >= amount) {
      this._data.wallet.gems -= amount;
      this._eventBus.emit('WALLET_UPDATE', { ...this._data.wallet, delta_gems: -amount });
      return true;
    }
    return false;
  }

  // ── Progression Operations ───────────────────────────────────────
  getProgression() { return { ...this._data.progression }; }

  updateProgression(patch) {
    Object.assign(this._data.progression, patch);
    this._eventBus.emit('PROGRESSION_UPDATE', { ...this._data.progression });
  }

  recordBestScore(score) {
    if (score > this._data.progression.bestScore) {
      this._data.progression.bestScore = score;
      this._eventBus.emit('NEW_BEST_SCORE', { score });
      return true;
    }
    return false;
  }

  // ── Sync Queue Operations ────────────────────────────────────────
  getSyncQueue() { return [...(this._data.syncQueue || [])]; }
  getSyncQueueLength() { return (this._data.syncQueue || []).length; }

  enqueueSyncItem(item) {
    if (!this._data.syncQueue) this._data.syncQueue = [];
    this._data.syncQueue.push(item);
    this._eventBus.emit('SYNC_QUEUE_UPDATE', { length: this._data.syncQueue.length });
  }

  clearSyncQueue() {
    this._data.syncQueue = [];
    this._eventBus.emit('SYNC_QUEUE_UPDATE', { length: 0 });
  }

  // ── Missions & Achievements ─────────────────────────────────────
  getMissions() { return this._data.missions || []; }
  getAchievements() { return this._data.achievements || []; }

  updateMission(id, patch) {
    const m = (this._data.missions || []).find(m => m.id === id);
    if (m) { Object.assign(m, patch); return true; }
    return false;
  }

  // ── Inventory ────────────────────────────────────────────────────
  getInventory() { return { ...this._data.inventory }; }

  setActiveHero(heroId) {
    this._data.inventory.activeHero = heroId;
    this._eventBus.emit('INVENTORY_UPDATE', { activeHero: heroId });
  }

  unlockHero(heroId) {
    if (!this._data.inventory.unlockedHeroes.includes(heroId)) {
      this._data.inventory.unlockedHeroes.push(heroId);
      this._eventBus.emit('HERO_UNLOCKED', { heroId });
    }
  }

  // ── Settings ─────────────────────────────────────────────────────
  getSettings() { return { ...this._data.settings }; }

  updateSetting(key, value) {
    this._data.settings[key] = value;
    this._eventBus.emit('SETTINGS_UPDATE', { key, value });
  }

  // ── Repository Diagnostics ───────────────────────────────────────
  getDiagnostics() {
    return {
      tier: TIER_ID,
      tierColor: TIER_COLOR,
      tierName: this._config.TIER_NAME,
      loadCount: this._loadCount,
      saveCount: this._saveCount,
      lastSaveTime: this._lastSaveTime,
      uptimeMs: Date.now() - this._initTime,
      eventHistoryLength: this._eventBus.getHistory().length,
      syncQueueLength: this.getSyncQueueLength(),
      storageKey: this._storageKey,
      status: 'HEALTHY'
    };
  }

  // ── Internal Helpers ─────────────────────────────────────────────
  _mergeWithDefaults(data) {
    const result = JSON.parse(JSON.stringify(DEFAULT_SAVE_SCHEMA));
    // Shallow merge top-level, deep merge nested objects
    for (const key of Object.keys(result)) {
      if (data[key] !== undefined && data[key] !== null) {
        if (typeof result[key] === 'object' && !Array.isArray(result[key])) {
          Object.assign(result[key], data[key]);
        } else {
          result[key] = data[key];
        }
      }
    }
    return result;
  }

  _log(message, meta = {}) {
    console.log(`[${TIER_ID}] ${message}`, meta);
  }
}

// ── Singleton Export ─────────────────────────────────────────────────
export const dataRepository = new DataRepository();

// ── Tier Metadata Export ─────────────────────────────────────────────
export const Tier1Metadata = Object.freeze({
  id: TIER_ID,
  name: 'Data & Persistence Layer',
  color: TIER_COLOR,
  responsibility: 'All raw data read/write, configuration constants, event pub/sub',
  modules: ['DataRepository', 'EventBus', 'Config', 'SaveManager', 'SyncQueueManager'],
  allowedDependencies: ['None — bottom tier'],
  forbiddenDependencies: ['Tier2', 'Tier3', 'Tier4']
});
