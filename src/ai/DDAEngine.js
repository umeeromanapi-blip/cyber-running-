/**
 * ADVANCED ENDLESS RUNNER — AI DYNAMIC DIFFICULTY ADJUSTMENT (DDA)
 * Evaluates player skill telemetry in real-time and balances hazard frequency.
 */

import { EventBus, GameEvents } from '../core/EventBus.js';

export class DDAEngine {
  constructor() {
    this.enabled = true;
    this.sampleTimer = 0;
    this.sampleInterval = 5.0; // 5-second sampling window
    this.performanceIndex = 0.5; // Neutral baseline [0.0 - 1.0]
  }

  reset() {
    this.sampleTimer = 0;
    this.performanceIndex = 0.5;
  }

  update(dt, telemetry) {
    if (!this.enabled) return;

    this.sampleTimer += dt;
    if (this.sampleTimer >= this.sampleInterval) {
      this.sampleTimer = 0;
      this.evaluate(telemetry);
    }
  }

  evaluate(telemetry) {
    const { nearMisses, lives, coins, distance } = telemetry;
    
    // Performance Index Calculation Formula
    let pi = 0.40 + (nearMisses * 0.04) + (coins * 0.002) - ((3 - lives) * 0.22);
    pi = Math.max(0.0, Math.min(1.0, pi));
    this.performanceIndex = pi;

    if (pi > 0.75) {
      EventBus.emit(GameEvents.DDA_ALERT, {
        type: 'SURGE',
        message: '▲ SPEED SURGE // INTENSITY +20%'
      });
    } else if (pi < 0.35 && lives < 2) {
      EventBus.emit(GameEvents.DDA_ALERT, {
        type: 'ASSIST',
        message: '🛡️ DDA RECOVERY: SHIELD INCOMING'
      });
    }
  }
}
