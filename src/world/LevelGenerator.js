/**
 * ADVANCED ENDLESS RUNNER — PROCEDURAL LEVEL & SCENERY GENERATOR (PHASE 4 GRAPHICS UPGRADE)
 * Streams continuous road curves, roadside cyberpunk buildings, over-road bridges/arches,
 * jump coin arcs, side coins, star collectibles, and guaranteed solvable hazards.
 */

import { GameConfig } from '../core/Config.js';
import { EntityPool } from './ObstaclePool.js';

export class LevelGenerator {
  constructor() {
    this.hazards = [];
    this.coins = [];
    this.buildings = [];
    this.bridges = [];

    this.spawnTimer = 0;
    this.buildingTimer = 0;
    this.bridgeTimer = 0;

    // Entity Pools for zero GC allocations
    this.hazardPool = new EntityPool(() => ({
      lane: 0,
      z: 0,
      y: 0,
      type: 'hurdle',
      passed: false,
      active: false,
      width: 60,
      height: 40
    }), 40);

    this.coinPool = new EntityPool(() => ({
      lane: 0,
      z: 0,
      y: 0,
      isPowerUp: false,
      powerUpType: null,
      isStar: false,
      collected: false,
      active: false,
      animTime: 0
    }), 80);

    this.buildingPool = new EntityPool(() => ({
      side: 'left', // 'left' or 'right'
      xOffset: -380,
      z: 1400,
      type: 'skyscraper',
      width: 90,
      height: 280,
      depth: 90,
      color: '#09152b',
      accentColor: '#00f2fe',
      windowColor: '#ffd166',
      billboardText: null,
      antenna: false,
      active: false
    }), 50);

    this.bridgePool = new EntityPool(() => ({
      z: 1500,
      type: 'neon_arch',
      height: 140,
      width: 440,
      color: '#00f2fe',
      active: false
    }), 10);

    // Initial building seed so city is populated on startup
    this.seedInitialEnvironment();
  }

  /**
   * Continuous Road Curve Math Function
   * Returns lateral world-offset in pixels for given z ahead and run distance.
   */
  static getRoadCurveOffset(z, distance) {
    const worldZ = (distance * 15) + z;
    // Multi-frequency smooth sine harmonics for natural organic highway curves
    const primaryCurve = Math.sin(worldZ * 0.00065) * 160;
    const secondaryCurve = Math.sin(worldZ * 0.0016) * 75;
    const microSwerve = Math.sin(worldZ * 0.0002) * 45;
    return primaryCurve + secondaryCurve + microSwerve;
  }

  seedInitialEnvironment() {
    // Populate left and right roadside buildings along track from z=100 to 1400
    for (let z = 100; z < 1400; z += 90) {
      this.spawnBuildingAt('left', z);
      this.spawnBuildingAt('right', z);
    }
  }

  reset() {
    this.hazards.forEach((h) => this.hazardPool.release(h));
    this.coins.forEach((c) => this.coinPool.release(c));
    this.buildings.forEach((b) => this.buildingPool.release(b));
    this.bridges.forEach((br) => this.bridgePool.release(br));

    this.hazards = [];
    this.coins = [];
    this.buildings = [];
    this.bridges = [];

    this.spawnTimer = 0;
    this.buildingTimer = 0;
    this.bridgeTimer = 0;

    this.seedInitialEnvironment();
  }

  update(dt, speed, playerLane, activePowerUp, distance) {
    this.spawnTimer += dt;
    this.buildingTimer += dt;
    this.bridgeTimer += dt;

    const dynamicInterval = Math.max(0.65, 1.7 - (distance / 4500) * 0.4);

    // 1. Spawn Gameplay Batches (Hazards, Coins, Power-Ups, Stars)
    if (this.spawnTimer >= dynamicInterval) {
      this.spawnTimer = 0;
      this.spawnProceduralBatch();
    }

    // 2. Continuous Roadside Building Spawning
    const buildingInterval = 85 / Math.max(100, speed);
    if (this.buildingTimer >= buildingInterval) {
      this.buildingTimer = 0;
      this.spawnBuildingAt('left', 1400);
      this.spawnBuildingAt('right', 1400);
    }

    // 3. Periodic Overhead Cyber Bridges / Arches Spawning
    if (this.bridgeTimer >= 6.5) {
      this.bridgeTimer = 0;
      this.spawnBridgeAt(1450);
    }

    // 4. Advance Hazards along Z axis
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      h.z -= speed * dt;
      if (h.z < -100) {
        this.hazardPool.release(this.hazards.splice(i, 1)[0]);
      }
    }

    // 5. Advance Coins, Power-Ups, Star Collectibles & Magnet Physics
    for (let i = this.coins.length - 1; i >= 0; i--) {
      const c = this.coins[i];
      c.z -= speed * dt;
      c.animTime = (c.animTime || 0) + dt * 4;

      // Magnet Attraction Physics: Smooth curved glide toward player
      if (activePowerUp === 'magnet' && c.z < 650 && c.z > -10) {
        const lateralPull = (playerLane - c.lane) * (dt * 12);
        c.lane += lateralPull;
        // Smoothly pull airborne coins down toward player height
        if (c.y > 0) {
          c.y += (0 - c.y) * (dt * 8);
        }
      }

      if (c.z < -100 || c.collected) {
        this.coinPool.release(this.coins.splice(i, 1)[0]);
      }
    }

    // 6. Advance Roadside Buildings
    for (let i = this.buildings.length - 1; i >= 0; i--) {
      const b = this.buildings[i];
      b.z -= speed * dt;
      if (b.z < -120) {
        this.buildingPool.release(this.buildings.splice(i, 1)[0]);
      }
    }

    // 7. Advance Overhead Bridges
    for (let i = this.bridges.length - 1; i >= 0; i--) {
      const br = this.bridges[i];
      br.z -= speed * dt;
      if (br.z < -120) {
        this.bridgePool.release(this.bridges.splice(i, 1)[0]);
      }
    }
  }

  spawnBuildingAt(side, z) {
    const buildingTypes = [
      'skyscraper',
      'neon_highrise',
      'glass_tower',
      'cyber_pyramid',
      'holo_billboard',
      'habitat_pod',
      'spire_tower',
      'quantum_corp'
    ];
    const billboardTexts = ['CYBER CORP', 'NEO TOKYO', 'QUANTUM GEMS', 'HYPER BOOST', 'SYNTH CITY', 'NEXUS-9', 'DATA CORE'];
    const accentColors = ['#00f2fe', '#f72585', '#06d6a0', '#ffd166', '#7209b7', '#4cc9f0'];
    const baseColors = ['#080e1e', '#0b1426', '#050a14', '#101c36', '#0d1322'];

    const b = this.buildingPool.acquire();
    b.side = side;
    b.z = z;
    b.type = buildingTypes[Math.floor(Math.random() * buildingTypes.length)];
    b.accentColor = accentColors[Math.floor(Math.random() * accentColors.length)];
    b.color = baseColors[Math.floor(Math.random() * baseColors.length)];
    b.windowColor = Math.random() < 0.6 ? '#00f2fe' : (Math.random() < 0.5 ? '#ffd166' : '#f72585');
    b.antenna = Math.random() < 0.45;
    b.billboardText = b.type === 'holo_billboard' ? billboardTexts[Math.floor(Math.random() * billboardTexts.length)] : null;

    // Width, height, depth variation
    if (b.type === 'skyscraper' || b.type === 'spire_tower') {
      b.width = 80 + Math.random() * 60;
      b.height = 280 + Math.random() * 200;
      b.depth = 90 + Math.random() * 50;
    } else if (b.type === 'cyber_pyramid') {
      b.width = 110 + Math.random() * 50;
      b.height = 180 + Math.random() * 90;
      b.depth = 110;
    } else if (b.type === 'habitat_pod') {
      b.width = 60 + Math.random() * 40;
      b.height = 90 + Math.random() * 60;
      b.depth = 60;
    } else {
      b.width = 75 + Math.random() * 50;
      b.height = 170 + Math.random() * 120;
      b.depth = 75;
    }

    // Offset safely outside playable road corridor (Road is approx +/- 240px wide)
    const baseDist = 290 + (b.width / 2);
    const extraDepth = Math.random() * 160;
    b.xOffset = (side === 'left' ? -1 : 1) * (baseDist + extraDepth);
    b.active = true;

    this.buildings.push(b);
  }

  spawnBridgeAt(z) {
    const bridgeTypes = ['neon_arch', 'monorail_overpass', 'cyber_gate'];
    const accentColors = ['#00f2fe', '#f72585', '#06d6a0', '#ffd166', '#9d4edd'];

    const br = this.bridgePool.acquire();
    br.z = z;
    br.type = bridgeTypes[Math.floor(Math.random() * bridgeTypes.length)];
    br.color = accentColors[Math.floor(Math.random() * accentColors.length)];
    br.height = 140 + Math.random() * 40;
    br.width = 460;
    br.active = true;

    this.bridges.push(br);
  }

  spawnProceduralBatch() {
    const lane = [-1, 0, 1][Math.floor(Math.random() * 3)];
    const roll = Math.random();

    if (roll < 0.46) {
      // ── Spawn Obstacle ──────────────────────────────────────────────────
      const hazardTypes = ['hurdle', 'laser', 'blockade', 'drone_mine', 'barrier_post'];
      const randType = hazardTypes[Math.floor(Math.random() * hazardTypes.length)];

      const h = this.hazardPool.acquire();
      h.lane = lane;
      h.z = 1100;
      h.y = (randType === 'laser') ? 45 : 0;
      h.type = randType;
      h.passed = false;
      h.active = true;
      this.hazards.push(h);

      // Add a reachable coin beside the obstacle or jumping over hurdle
      if (Math.random() < 0.5) {
        const altLane = (lane === 0) ? (Math.random() < 0.5 ? -1 : 1) : 0;
        const c = this.coinPool.acquire();
        c.lane = altLane;
        c.z = 1100;
        c.y = 0;
        c.isPowerUp = false;
        c.powerUpType = null;
        c.isStar = false;
        c.collected = false;
        c.active = true;
        this.coins.push(c);
      }
    } else if (roll < 0.72) {
      // ── Spawn Coin Formations (Arc / Ribbon / Side Coins) ────────────────
      const formationRoll = Math.random();

      if (formationRoll < 0.35) {
        // Formation A: Parabolic Jump Arc Coins (5 coins curving upward in air)
        for (let i = 0; i < 5; i++) {
          const c = this.coinPool.acquire();
          c.lane = lane;
          c.z = 1050 + i * 55;
          // Parabolic height apex at middle coin (height 0 -> 40 -> 75 -> 40 -> 0)
          c.y = Math.sin((i / 4) * Math.PI) * 75;
          c.isPowerUp = false;
          c.powerUpType = null;
          c.isStar = false;
          c.collected = false;
          c.active = true;
          this.coins.push(c);
        }
      } else if (formationRoll < 0.70) {
        // Formation B: Ground Straight Coin Ribbon (4 coins)
        for (let i = 0; i < 4; i++) {
          const c = this.coinPool.acquire();
          c.lane = lane;
          c.z = 1050 + i * 70;
          c.y = 0;
          c.isPowerUp = false;
          c.powerUpType = null;
          c.isStar = false;
          c.collected = false;
          c.active = true;
          this.coins.push(c);
        }
      } else {
        // Formation C: Side Road Shoulder Coins (Left or Right reachable edge)
        const sideLane = Math.random() < 0.5 ? -1.35 : 1.35;
        for (let i = 0; i < 3; i++) {
          const c = this.coinPool.acquire();
          c.lane = sideLane;
          c.z = 1050 + i * 75;
          c.y = 0;
          c.isPowerUp = false;
          c.powerUpType = null;
          c.isStar = false;
          c.collected = false;
          c.active = true;
          this.coins.push(c);
        }
      }
    } else if (roll < 0.88) {
      // ── Spawn Rare Special Star Collectible ──────────────────────────────
      const isStarSpecial = Math.random() < 0.5;
      if (isStarSpecial) {
        const c = this.coinPool.acquire();
        c.lane = lane;
        c.z = 1100;
        c.y = 28; // slightly elevated
        c.isPowerUp = false;
        c.powerUpType = null;
        c.isStar = true;
        c.collected = false;
        c.active = true;
        this.coins.push(c);
      } else {
        // Double Lane Coin Wave
        const otherLane = (lane === 0) ? -1 : 0;
        for (let i = 0; i < 3; i++) {
          const c1 = this.coinPool.acquire();
          c1.lane = lane;
          c1.z = 1050 + i * 70;
          c1.y = 0;
          c1.isPowerUp = false;
          c1.powerUpType = null;
          c1.isStar = false;
          c1.collected = false;
          c1.active = true;
          this.coins.push(c1);

          const c2 = this.coinPool.acquire();
          c2.lane = otherLane;
          c2.z = 1050 + i * 70;
          c2.y = 0;
          c2.isPowerUp = false;
          c2.powerUpType = null;
          c2.isStar = false;
          c2.collected = false;
          c2.active = true;
          this.coins.push(c2);
        }
      }
    } else {
      // ── Spawn Power-Up Capsule (Floating Crystal) ────────────────────────
      const types = Object.keys(GameConfig.POWERUPS);
      const pType = types[Math.floor(Math.random() * types.length)];
      const c = this.coinPool.acquire();
      c.lane = lane;
      c.z = 1100;
      c.y = 25; // floating crystal
      c.isPowerUp = true;
      c.powerUpType = pType;
      c.isStar = false;
      c.collected = false;
      c.active = true;
      this.coins.push(c);
    }
  }

  spawnGuaranteedPowerUp(type) {
    const c = this.coinPool.acquire();
    c.lane = 0;
    c.z = 900;
    c.y = 25;
    c.isPowerUp = true;
    c.powerUpType = type;
    c.isStar = false;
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
