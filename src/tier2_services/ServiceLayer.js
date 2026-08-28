/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  TIER 2 — SERVICE / INTEGRATION LAYER                           ║
 * ║  ServiceLayer.js — Aggregated Services Facade                   ║
 * ║                                                                  ║
 * ║  FOUR-TIER ARCHITECTURE                                          ║
 * ║  ┌────────────────────────────────────────┐                     ║
 * ║  │ TIER 4: Presentation Layer             │                     ║
 * ║  ├────────────────────────────────────────┤                     ║
 * ║  │ TIER 3: Application / Logic Layer      │                     ║
 * ║  ├────────────────────────────────────────┤                     ║
 * ║  │ TIER 2: Service / Integration Layer ◄─ │ (YOU ARE HERE)      ║
 * ║  ├────────────────────────────────────────┤                     ║
 * ║  │ TIER 1: Data & Persistence Layer       │                     ║
 * ║  └────────────────────────────────────────┘                     ║
 * ╚══════════════════════════════════════════════════════════════════╝
 *
 * RESPONSIBILITIES:
 *  - Network communication (REST API + WebSocket)
 *  - Anti-cheat signature generation & verification
 *  - Offline sync queue management & cloud flush
 *  - Cloud reconciliation (conflict resolution)
 *  - Audio engine service
 *
 * TIER RULE: May import from Tier 1 only.
 *            Must NOT import from Tier 3 or Tier 4.
 */

import { dataRepository, Tier1Metadata } from '../tier1_data/DataRepository.js';

// ── Tier 2 Identity ──────────────────────────────────────────────────
const TIER_ID = 'TIER_2_SERVICES';
const TIER_COLOR = '#f72585'; // Pink — Service Tier signature color

// ═══════════════════════════════════════════════════════════════════
//  SERVICE 1: Anti-Cheat Engine
// ═══════════════════════════════════════════════════════════════════
class AntiCheatService {
  constructor() {
    this._salt = 'RUNNER_ANTICHEAT_V3_SALT_' + Date.now();
    this._verifiedRuns = 0;
    this._rejectedRuns = 0;
  }

  /** Generate a deterministic hash signature for a run payload */
  generateSignature(runData) {
    const payload = `${runData.score}|${runData.distance}|${runData.coins}|${runData.seed || 948172}`;
    let hash = 0;
    for (let i = 0; i < payload.length; i++) {
      hash = ((hash << 5) - hash) + payload.charCodeAt(i);
      hash |= 0;
    }
    return 'sig_' + Math.abs(hash).toString(16).padStart(8, '0');
  }

  /** Verify run integrity — checks for impossible values */
  verifyRun(runData, signature) {
    const maxPossibleScore = runData.distance * 1500;
    const maxPossibleCoins = Math.floor(runData.distance / 3);

    if (runData.score > maxPossibleScore * 1.2) {
      this._rejectedRuns++;
      return { valid: false, reason: 'SCORE_EXCEEDS_PHYSICS_MAXIMUM' };
    }
    if (runData.coins > maxPossibleCoins) {
      this._rejectedRuns++;
      return { valid: false, reason: 'COIN_COUNT_EXCEEDS_DENSITY_MAXIMUM' };
    }
    if (runData.score < 0 || runData.distance < 0 || runData.coins < 0) {
      this._rejectedRuns++;
      return { valid: false, reason: 'NEGATIVE_VALUES_DETECTED' };
    }

    const expectedSig = this.generateSignature(runData);
    if (signature && signature !== expectedSig) {
      this._rejectedRuns++;
      return { valid: false, reason: 'SIGNATURE_MISMATCH' };
    }

    this._verifiedRuns++;
    return { valid: true, reason: 'PASS', verifiedSig: expectedSig };
  }

  getDiagnostics() {
    return {
      service: 'AntiCheatService',
      verifiedRuns: this._verifiedRuns,
      rejectedRuns: this._rejectedRuns,
      status: 'ACTIVE'
    };
  }
}

// ═══════════════════════════════════════════════════════════════════
//  SERVICE 2: Sync Queue Service
// ═══════════════════════════════════════════════════════════════════
class SyncQueueService {
  constructor(repo) {
    this._repo = repo;
    this._isSyncing = false;
    this._syncedTotal = 0;
    this._isOnline = typeof navigator !== 'undefined'
      ? navigator.onLine : true;

    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        this._isOnline = true;
        this.flush();
      });
      window.addEventListener('offline', () => {
        this._isOnline = false;
      });
    }
  }

  /** Generate UUID v4 for idempotency keys */
  static _uuid() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
      const r = Math.random() * 16 | 0;
      return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
    });
  }

  /** Stage a transaction into the offline sync queue */
  enqueue(entityType, payload) {
    const item = {
      syncId: 'sync_' + SyncQueueService._uuid(),
      idempotencyKey: SyncQueueService._uuid(),
      entityType,
      payload: JSON.parse(JSON.stringify(payload)),
      retryCount: 0,
      stagedAt: new Date().toISOString(),
      status: 'PENDING'
    };
    this._repo.enqueueSyncItem(item);
    return item;
  }

  getPendingItems() {
    return this._repo.getSyncQueue().filter(i => i.status === 'PENDING');
  }

  /** Flush pending items to cloud (simulated) */
  async flush(customDispatcher = null) {
    if (this._isSyncing || this.getPendingItems().length === 0) {
      return { synced: 0, skipped: true };
    }

    this._isSyncing = true;
    try {
      const batch = {
        batchId: 'batch_' + SyncQueueService._uuid(),
        playerId: this._repo.getInventory().activeHero || 'usr_local',
        clientTimestamp: new Date().toISOString(),
        items: this.getPendingItems()
      };

      let response;
      if (customDispatcher) {
        response = await customDispatcher(batch);
      } else {
        // Simulated cloud response
        response = {
          success: true,
          status: 200,
          committedSyncIds: batch.items.map(i => i.syncId),
          serverTimestamp: new Date().toISOString()
        };
      }

      if (response && response.success) {
        this._repo.clearSyncQueue();
        this._syncedTotal += response.committedSyncIds.length;
        this._isSyncing = false;
        return { synced: response.committedSyncIds.length, success: true };
      }

      this._isSyncing = false;
      return { synced: 0, success: false, error: response?.error || 'Sync failed' };
    } catch (err) {
      this._isSyncing = false;
      return { synced: 0, success: false, error: err.message };
    }
  }

  getDiagnostics() {
    return {
      service: 'SyncQueueService',
      pendingItems: this.getPendingItems().length,
      syncedTotal: this._syncedTotal,
      isSyncing: this._isSyncing,
      isOnline: this._isOnline,
      status: this._isOnline ? 'ONLINE' : 'OFFLINE'
    };
  }
}

// ═══════════════════════════════════════════════════════════════════
//  SERVICE 3: Network Client Service
// ═══════════════════════════════════════════════════════════════════
class NetworkService {
  constructor(antiCheat, syncQueue, eventBus) {
    this._antiCheat = antiCheat;
    this._syncQueue = syncQueue;
    this._eventBus = eventBus;
    this._submittedRuns = 0;
    this._lastRank = null;
  }

  async submitRunResult(runData) {
    const signature = this._antiCheat.generateSignature(runData);
    const verification = this._antiCheat.verifyRun(runData, signature);

    if (!verification.valid) {
      console.warn('[NetworkService] Run rejected:', verification.reason);
      return { success: false, reason: verification.reason };
    }

    this._syncQueue.enqueue('SCORE_SUBMISSION', {
      score: runData.score,
      distance: runData.distance,
      coins: runData.coins,
      signature
    });

    // Simulate leaderboard overtake event for top scores
    if (runData.score > 200000) {
      setTimeout(() => {
        this._eventBus.emit('DDA_ALERT', {
          type: 'OVERTAKE',
          message: '🏆 RANK UP! You overtook CyberNinja!'
        });
      }, 1200);
    }

    await this._syncQueue.flush();

    this._submittedRuns++;
    this._lastRank = Math.max(1, 50 - Math.floor(runData.score / 50000));

    return { success: true, signature, verifiedRank: this._lastRank };
  }

  async syncCloudSnapshot(cloudSnapshot) {
    // Offline-first reconciliation: local deltas win over cloud on conflict
    const pending = this._syncQueue.getPendingItems();
    const result = {
      state: { ...cloudSnapshot },
      conflicts: [],
      resolvedAt: new Date().toISOString()
    };
    // Apply pending local deltas
    if (pending.length > 0) {
      result.conflicts.push(`${pending.length} pending local items take precedence`);
    }
    return result;
  }

  getDiagnostics() {
    return {
      service: 'NetworkService',
      submittedRuns: this._submittedRuns,
      lastRank: this._lastRank,
      status: 'ACTIVE'
    };
  }
}

// ═══════════════════════════════════════════════════════════════════
//  SERVICE 4: Audio Service
// ═══════════════════════════════════════════════════════════════════
class AudioService {
  constructor() {
    this._enabled = true;
    this._context = null;
    this._initialized = false;
    this._playsTotal = 0;
  }

  init() {
    try {
      if (typeof AudioContext !== 'undefined') {
        this._context = new AudioContext();
        this._initialized = true;
      } else if (typeof webkitAudioContext !== 'undefined') {
        this._context = new webkitAudioContext();
        this._initialized = true;
      }
    } catch (e) {
      this._initialized = false;
    }
  }

  _beep(freq = 440, duration = 0.12, type = 'sine') {
    if (!this._enabled || !this._initialized || !this._context) return;
    try {
      const osc = this._context.createOscillator();
      const gain = this._context.createGain();
      osc.connect(gain);
      gain.connect(this._context.destination);
      osc.frequency.value = freq;
      osc.type = type;
      gain.gain.setValueAtTime(0.15, this._context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this._context.currentTime + duration);
      osc.start(this._context.currentTime);
      osc.stop(this._context.currentTime + duration);
      this._playsTotal++;
    } catch (e) { /* silent fail */ }
  }

  playCoin()     { this._beep(880, 0.08, 'square'); }
  playJump()     { this._beep(330, 0.15, 'sine'); }
  playPowerup()  { this._beep(660, 0.25, 'sawtooth'); }
  playGameOver() { this._beep(110, 0.5, 'sine'); }

  set enabled(val) { this._enabled = val; }
  get enabled()    { return this._enabled; }

  getDiagnostics() {
    return {
      service: 'AudioService',
      enabled: this._enabled,
      initialized: this._initialized,
      playsTotal: this._playsTotal,
      status: this._initialized ? 'ACTIVE' : 'PENDING_INIT'
    };
  }
}

// ═══════════════════════════════════════════════════════════════════
//  SERVICE LAYER FACADE
// ═══════════════════════════════════════════════════════════════════
export class ServiceLayer {
  constructor(repo = dataRepository) {
    this._repo = repo;
    this._eventBus = repo.eventBus;
    this._initTime = Date.now();

    // Instantiate all services
    this.antiCheat = new AntiCheatService();
    this.syncQueue = new SyncQueueService(repo);
    this.network   = new NetworkService(this.antiCheat, this.syncQueue, this._eventBus);
    this.audio     = new AudioService();

    this._log('ServiceLayer initialized');
  }

  get tierId()    { return TIER_ID; }
  get tierColor() { return TIER_COLOR; }

  /** Full diagnostics for all services in this tier */
  getDiagnostics() {
    return {
      tier: TIER_ID,
      tierColor: TIER_COLOR,
      tierName: 'Service / Integration Layer',
      uptimeMs: Date.now() - this._initTime,
      dependsOn: Tier1Metadata.id,
      services: {
        antiCheat: this.antiCheat.getDiagnostics(),
        syncQueue: this.syncQueue.getDiagnostics(),
        network:   this.network.getDiagnostics(),
        audio:     this.audio.getDiagnostics()
      },
      status: 'HEALTHY'
    };
  }

  _log(message, meta = {}) {
    console.log(`[${TIER_ID}] ${message}`, meta);
  }
}

// ── Singleton Export ─────────────────────────────────────────────────
export const serviceLayer = new ServiceLayer(dataRepository);

// ── Tier Metadata Export ─────────────────────────────────────────────
export const Tier2Metadata = Object.freeze({
  id: TIER_ID,
  name: 'Service / Integration Layer',
  color: TIER_COLOR,
  responsibility: 'Network communication, anti-cheat, sync queue, audio engine',
  modules: ['AntiCheatService', 'SyncQueueService', 'NetworkService', 'AudioService'],
  allowedDependencies: ['Tier1'],
  forbiddenDependencies: ['Tier3', 'Tier4']
});
