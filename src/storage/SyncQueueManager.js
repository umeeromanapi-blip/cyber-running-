/**
 * ADVANCED ENDLESS RUNNER — OFFLINE-FIRST SYNC QUEUE MANAGER
 * Stages client transactions with UUIDv4 idempotency keys, manages retry backoff, and flushes to cloud.
 */

import { EventBus, GameEvents } from '../core/EventBus.js';

export class SyncQueueManager {
  constructor(saveData) {
    this.saveData = saveData || {};

    if (!Array.isArray(this.saveData.syncQueue)) {
      this.saveData.syncQueue = [];
    }
    this.isOnline = typeof navigator !== 'undefined' && navigator.onLine !== undefined ? navigator.onLine : true;
    this.isSyncing = false;
    this.maxRetries = 5;

    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        this.isOnline = true;
        this.flushQueue();
      });
      window.addEventListener('offline', () => {
        this.isOnline = false;
      });
    }
  }

  /**
   * Fast UUIDv4 generator for offline transaction idempotency keys
   */
  static generateUUID() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }

  /**
   * Stage an offline action into the persistent sync queue
   */
  enqueueAction(entityType, payload) {
    const queueItem = {
      syncId: 'sync_' + SyncQueueManager.generateUUID(),
      idempotencyKey: SyncQueueManager.generateUUID(),
      entityType, // 'SCORE_SUBMISSION', 'MISSION_CLAIM', 'POWERUP_UPGRADE', 'BATTLEPASS_CLAIM', 'CRATE_OPEN'
      payload: JSON.parse(JSON.stringify(payload)),
      retryCount: 0,
      stagedAt: new Date().toISOString(),
      status: 'PENDING'
    };

    this.saveData.syncQueue.push(queueItem);
    return queueItem;
  }

  getPendingItems() {
    return this.saveData.syncQueue.filter(item => item.status === 'PENDING');
  }

  getQueueLength() {
    return this.saveData.syncQueue.length;
  }

  /**
   * Build a batch payload for POST /api/v1/sync/batch
   */
  createBatchPayload() {
    const pending = this.getPendingItems();
    return {
      syncBatchId: 'batch_' + SyncQueueManager.generateUUID(),
      playerId: this.saveData.playerId || 'usr_local',
      clientTimestamp: new Date().toISOString(),
      items: pending
    };
  }

  /**
   * Mark successfully committed items
   */
  acknowledgeBatch(committedSyncIds) {
    const committedSet = new Set(committedSyncIds);
    this.saveData.syncQueue = this.saveData.syncQueue.filter(item => !committedSet.has(item.syncId));
  }

  /**
   * Flush pending items to simulated or live cloud endpoint
   */
  async flushQueue(customDispatcher = null) {
    if (this.isSyncing || this.getPendingItems().length === 0) return { synced: 0 };
    this.isSyncing = true;

    try {
      const batch = this.createBatchPayload();
      let response;

      if (customDispatcher) {
        response = await customDispatcher(batch);
      } else {
        // Default simulated cloud sync response
        response = {
          success: true,
          status: 200,
          committedSyncIds: batch.items.map(i => i.syncId),
          serverTimestamp: new Date().toISOString()
        };
      }

      if (response && response.success) {
        this.acknowledgeBatch(response.committedSyncIds);
        this.isSyncing = false;
        return { synced: response.committedSyncIds.length, success: true };
      } else {
        // Increment retry counters
        this.saveData.syncQueue.forEach(item => {
          if (item.status === 'PENDING') item.retryCount++;
        });
        this.isSyncing = false;
        return { synced: 0, success: false, error: response?.error || 'Sync failed' };
      }
    } catch (err) {
      this.isSyncing = false;
      return { synced: 0, success: false, error: err.message };
    }
  }

  clearQueue() {
    this.saveData.syncQueue = [];
  }
}
