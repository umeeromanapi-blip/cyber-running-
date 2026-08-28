/**
 * ADVANCED ENDLESS RUNNER — COLLISION & NEAR-MISS DETECTOR
 * Evaluates spatial bounds, fatal collisions, coin pickups, and acrobatic near-misses.
 */

import { EventBus, GameEvents } from '../core/EventBus.js';

export class CollisionDetector {
  constructor() {
    this.collisionWindowMin = -30;
    this.collisionWindowMax = 60;
  }

  evaluate(player, levelGen) {
    // 1. Evaluate Hazards
    for (let i = 0; i < levelGen.hazards.length; i++) {
      const h = levelGen.hazards[i];

      if (h.z <= this.collisionWindowMax && h.z >= this.collisionWindowMin) {
        if (h.lane === player.currentLane && !h.passed) {
          let evaded = false;

          if (h.type === 'hurdle' && player.isJumping && player.y > 40) {
            evaded = true;
          } else if (h.type === 'laser' && player.isSliding) {
            evaded = true;
          }

          if (player.activePowerUp === 'boost') {
            evaded = true; // Supersonic destruction
            EventBus.emit(GameEvents.SCREEN_SHAKE, { intensity: 'low' });
          }

          if (!evaded && player.invulnerableTimer <= 0) {
            h.passed = true;
            EventBus.emit(GameEvents.PLAYER_HIT, { hazardType: h.type });
          } else if (evaded && !h.passed) {
            h.passed = true;
            EventBus.emit(GameEvents.NEAR_MISS, { hazardType: h.type });
          }
        }
      }
    }

    // 2. Evaluate Coins & Power-Ups
    for (let i = 0; i < levelGen.coins.length; i++) {
      const c = levelGen.coins[i];

      if (c.z <= 70 && c.z >= -30 && Math.abs(c.lane - player.currentLane) < 0.5 && !c.collected) {
        c.collected = true;

        if (c.isPowerUp) {
          player.applyPowerUp(c.powerUpType, 14);
        } else {
          EventBus.emit(GameEvents.COIN_COLLECTED, { amount: 1 });
        }
      }
    }
  }
}
