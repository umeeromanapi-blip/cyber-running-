/**
 * ADVANCED ENDLESS RUNNER — PROCEDURAL LEVEL GENERATOR
 * Streams procedural track chunks, spawns hazards, coins, and ensures path solvability.
 */

import { GameConfig } from '../core/Config.js';
import { EntityPool } from './ObstaclePool.js';

export class LevelGenerator {
  constructor() {
    this.hazards = [];
    this.coins = [];
    this.spawnTimer = 0;
    this.spawnInterval = 1.4;

    // Entity Pools
    this.hazardPool = new EntityPool(() => ({ lane: 0, z: 0, type: 'hurdle', passed: false, active: false }));
    this.coinPool = new EntityPool(() => ({ lane: 0, z: 0, isPowerUp: false, powerUpType: null, collected: false, active: false }));
  }

  reset() {
    // Release active entities back to pool
    this.hazards.forEach((h) => this.hazardPool.release(h));
    this.coins.forEach((c) => this.coinPool.release(c));
    this.hazards = [];
    this.coins = [];
    this.spawnTimer = 0;
  }

  update(dt, speed, playerLane, activePowerUp, distance) {
    this.spawnTimer += dt;
    const dynamicInterval = Math.max(0.7, 1.8 - (distance / 4000) * 0.45);

    if (this.spawnTimer >= dynamicInterval) {
      this.spawnTimer = 0;
      this.spawnProceduralBatch();
    }

    // Advance Hazards along Z axis
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      h.z -= speed * dt;
      if (h.z < -100) {
        this.hazardPool.release(this.hazards.splice(i, 1)[0]);
      }
    }

    // Advance Coins & Apply Magnet Pull
    for (let i = this.coins.length - 1; i >= 0; i--) {
      const c = this.coins[i];
      c.z -= speed * dt;

      if (activePowerUp === 'magnet' && c.z < 600 && c.z > 0) {
        c.lane += (playerLane - c.lane) * (dt * 10);
      }

      if (c.z < -100 || c.collected) {
        this.coinPool.release(this.coins.splice(i, 1)[0]);
      }
    }
  }

  spawnProceduralBatch() {
    const lane = [-1, 0, 1][Math.floor(Math.random() * 3)];
    const roll = Math.random();

    if (roll < 0.65) {
      // Spawn Obstacle
      const type = Math.random() < 0.5 ? 'hurdle' : (Math.random() < 0.8 ? 'laser' : 'blockade');
      const h = this.hazardPool.acquire();
      h.lane = lane;
      h.z = 1000;
      h.type = type;
      h.passed = false;
      h.active = true;
      this.hazards.push(h);
    } else if (roll < 0.90) {
      // Spawn Coin Ribbon
      for (let i = 0; i < 4; i++) {
        const c = this.coinPool.acquire();
        c.lane = lane;
        c.z = 1000 + i * 90;
        c.isPowerUp = false;
        c.powerUpType = null;
        c.collected = false;
        c.active = true;
        this.coins.push(c);
      }
    } else {
      // Spawn Power-Up Capsule
      const types = Object.keys(GameConfig.POWERUPS);
      const pType = types[Math.floor(Math.random() * types.length)];
      const c = this.coinPool.acquire();
      c.lane = lane;
      c.z = 1000;
      c.isPowerUp = true;
      c.powerUpType = pType;
      c.collected = false;
      c.active = true;
      this.coins.push(c);
    }
  }

  spawnGuaranteedPowerUp(type) {
    const c = this.coinPool.acquire();
    c.lane = 0;
    c.z = 850;
    c.isPowerUp = true;
    c.powerUpType = type;
    c.collected = false;
    c.active = true;
    this.coins.push(c);
  }

  clearImmediateHazards() {
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      if (this.hazards[i].z < 500) {
        this.hazardPool.release(this.hazards.splice(i, 1)[0]);
      }
    }
  }
}
