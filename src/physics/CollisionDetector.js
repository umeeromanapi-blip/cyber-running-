/**
 * ADVANCED ENDLESS RUNNER — COLLISION & NEAR-MISS DETECTOR (PHASE 4 UPGRADE)
 * Evaluates spatial 3D bounds, obstacle evasions (jump/slide), airborne coin pickups,
 * star items, and magnet range collection.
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
        if (Math.abs(h.lane - player.currentLane) < 0.55 && !h.passed) {
          let evaded = false;

          if (h.type === 'hurdle' && player.isJumping && player.y > 35) {
            evaded = true;
          } else if ((h.type === 'laser' || h.type === 'drone_mine') && player.isSliding) {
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

      if (c.z <= 70 && c.z >= -35 && !c.collected) {
        const lateralDist = Math.abs(c.lane - player.currentLane);
        const continuousDist = Math.abs(c.lane - (player.x / (player.laneWidth || 140)));
        const closeEnough = lateralDist < 0.65 || continuousDist < 0.58;

        if (closeEnough) {
          // Height evaluation (Ground vs Airborne Jump Coins)
          const coinHeight = c.y || 0;
          let heightMatches = true;

          if (coinHeight > 30) {
            // Requires jump or magnet active
            heightMatches = (player.isJumping && player.y >= coinHeight - 45) || player.activePowerUp === 'magnet';
          }

          if (heightMatches) {
            c.collected = true;

            if (c.isPowerUp) {
              player.applyPowerUp(c.powerUpType, 14);
            } else if (c.isStar) {
              EventBus.emit(GameEvents.COIN_COLLECTED, { amount: 5, isStar: true });
            } else {
              EventBus.emit(GameEvents.COIN_COLLECTED, { amount: 1 });
            }
          }
        }
      }
    }
  }
}
