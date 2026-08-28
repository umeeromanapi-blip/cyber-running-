/**
 * ADVANCED ENDLESS RUNNER — NETWORK CLIENT & RECONCILER (PHASE 3 MASTER EDITION)
 * Integrates REST API simulation, SyncQueue offline staging, Cloud Reconciler, and Multiplayer WebSocket Hub.
 */

import { AntiCheatEngine } from './AntiCheat.js';
import { SyncQueueManager } from '../storage/SyncQueueManager.js';
import { CloudReconciler } from '../storage/CloudReconciler.js';
import { MultiplayerSocketHub } from './MultiplayerSocketHub.js';
import { EventBus, GameEvents } from '../core/EventBus.js';

export class NetworkClient {
  constructor(saveData) {
    this.saveData = saveData;
    this.antiCheat = new AntiCheatEngine();
    this.syncQueue = new SyncQueueManager(this.saveData);
    this.multiplayer = new MultiplayerSocketHub();
    this.isOnline = typeof navigator !== 'undefined' && navigator.onLine !== undefined ? navigator.onLine : true;
  }

  async submitRunResult(runData) {
    const signature = this.antiCheat.generateSignature(runData);
    const verification = this.antiCheat.verifyRun(runData, signature);

    if (!verification.valid) {
      console.warn('Run rejected by anti-cheat:', verification.reason);
      return { success: false, status: verification.reason };
    }

    // Stage in SyncQueue for guaranteed offline-first delivery
    this.syncQueue.enqueueAction('SCORE_SUBMISSION', {
      score: runData.score,
      distance: runData.distance,
      coins: runData.coins,
      signature
    });

    // Simulate Live WebSocket Rank Overtake event if score is high
    if (runData.score > 200000) {
      setTimeout(() => {
        EventBus.emit(GameEvents.DDA_ALERT, {
          type: 'OVERTAKE',
          message: '🏆 RANK UP! You overtook CyberNinja on the Global Leaderboard!'
        });
      }, 1200);
    }

    // Attempt instant cloud flush if online
    if (this.isOnline) {
      await this.syncQueue.flushQueue();
    }

    return {
      success: true,
      signature,
      verifiedRank: Math.max(1, 50 - Math.floor(runData.score / 50000))
    };
  }

  async syncWithCloudSnapshot(cloudSnapshot) {
    const pendingDeltas = this.syncQueue.getPendingItems();
    const result = CloudReconciler.reconcile(this.saveData, cloudSnapshot, pendingDeltas);
    Object.assign(this.saveData, result.state);
    return result;
  }
}
