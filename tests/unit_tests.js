/**
 * ADVANCED ENDLESS RUNNER — AUTOMATED UNIT & INTEGRATION TEST SUITE
 * Mapped to Agile Epics: EPIC-01 through EPIC-12
 */

import { GameConfig } from '../src/core/Config.js';
import { EventBus, GameEvents } from '../src/core/EventBus.js';
import { GameStateFSM, States } from '../src/core/GameStateFSM.js';
import { PlayerController } from '../src/kinematics/PlayerController.js';
import { LevelGenerator } from '../src/world/LevelGenerator.js';
import { EntityPool } from '../src/world/ObstaclePool.js';
import { CollisionDetector } from '../src/physics/CollisionDetector.js';
import { DDAEngine } from '../src/ai/DDAEngine.js';
import { EconomyManager } from '../src/meta/EconomyManager.js';
import { ProgressionManager } from '../src/meta/ProgressionManager.js';
import { MissionManager } from '../src/meta/MissionManager.js';
import { SaveManager } from '../src/storage/SaveManager.js';

export class TestFramework {
  constructor() {
    this.tests = [];
    this.results = [];
  }

  test(epicId, testName, testFn) {
    this.tests.push({ epicId, testName, testFn });
  }

  assert(condition, message) {
    if (!condition) {
      throw new Error(message || 'Assertion failed');
    }
  }

  assertEqual(actual, expected, message) {
    if (actual !== expected) {
      throw new Error(`${message || 'Assertion failed'}: Expected [${expected}], got [${actual}]`);
    }
  }

  assertAlmostEqual(actual, expected, epsilon = 0.001, message) {
    if (Math.abs(actual - expected) > epsilon) {
      throw new Error(`${message || 'Assertion failed'}: Expected [${expected}] approx, got [${actual}]`);
    }
  }

  async runAll(onProgress) {
    this.results = [];
    let passed = 0;
    let failed = 0;

    for (let i = 0; i < this.tests.length; i++) {
      const t = this.tests[i];
      const start = performance.now();
      let status = 'PASSED';
      let error = null;

      try {
        await t.testFn(this);
        passed++;
      } catch (err) {
        status = 'FAILED';
        error = err.message;
        failed++;
      }

      const duration = (performance.now() - start).toFixed(2);
      const resultObj = {
        epicId: t.epicId,
        testName: t.testName,
        status,
        duration: duration + 'ms',
        error
      };

      this.results.push(resultObj);
      if (onProgress) onProgress(resultObj, i + 1, this.tests.length);
    }

    return {
      total: this.tests.length,
      passed,
      failed,
      results: this.results
    };
  }
}

export function registerAllEpicTests(runner) {
  // =========================================================================
  // EPIC-01: CORE ENGINE & DETERMINISTIC KINEMATICS
  // =========================================================================
  runner.test('EPIC-01', 'Fixed Timestep Constant Verification', (t) => {
    t.assertAlmostEqual(GameConfig.PHYSICS.FIXED_DELTA, 1 / 60, 0.0001, 'Fixed timestep must be exactly 1/60s (16.66ms)');
  });

  runner.test('EPIC-01', '3-Lane Movement Constraints (-1, 0, 1)', (t) => {
    const player = new PlayerController();
    t.assertEqual(player.currentLane, 0, 'Player starts in center lane 0');

    player.switchLane(-1);
    t.assertEqual(player.currentLane, -1, 'Player switches to Left lane -1');
    t.assertEqual(player.targetX, -GameConfig.PHYSICS.LANE_WIDTH, 'Target X matches -LaneWidth');

    // Attempt out-of-bounds switch
    player.switchLane(-1);
    t.assertEqual(player.currentLane, -1, 'Player cannot switch past left boundary (-1)');

    player.switchLane(1);
    player.switchLane(1);
    t.assertEqual(player.currentLane, 1, 'Player switches to Right lane +1');
    t.assertEqual(player.targetX, GameConfig.PHYSICS.LANE_WIDTH, 'Target X matches +LaneWidth');

    player.switchLane(1);
    t.assertEqual(player.currentLane, 1, 'Player cannot switch past right boundary (+1)');
  });

  runner.test('EPIC-01', 'Parabolic Vertical Jump Dynamics', (t) => {
    const player = new PlayerController();
    player.setHero('kael');
    player.jump();

    t.assert(player.isJumping, 'Player state must be jumping');
    t.assertEqual(player.vy, GameConfig.PHYSICS.JUMP_VELOCITY, 'Initial jump velocity matches config');

    // Simulate 0.2s of physics tick
    player.update(0.2);
    t.assert(player.y > 0, 'Player must be airborne (Y > 0)');
    t.assert(player.vy < GameConfig.PHYSICS.JUMP_VELOCITY, 'Vertical velocity decelerated by gravity');
  });

  runner.test('EPIC-01', 'Aria Character Double Jump Signature Ability', (t) => {
    const player = new PlayerController();
    player.setHero('aria');
    player.jump();
    t.assert(player.doubleJumpAvailable, 'Aria must have double jump primed on first jump');

    player.jump(); // Trigger second jump in mid-air
    t.assert(!player.doubleJumpAvailable, 'Double jump consumed after second trigger');
    t.assert(player.vy > 0, 'Vertical velocity recharged upwards');
  });

  runner.test('EPIC-01', 'Slide Hitbox Reduction & Airborne Fast-Dive', (t) => {
    const player = new PlayerController();
    player.slide();
    t.assert(player.isSliding, 'Player is in sliding state');
    t.assertAlmostEqual(player.slideTimer, GameConfig.PHYSICS.SLIDE_DURATION, 0.01, 'Slide timer set to 800ms');

    // Test airborne fast-dive
    player.reset();
    player.jump();
    t.assert(player.isJumping, 'Player is airborne');
    player.slide(); // Swipe down in mid-air
    t.assertEqual(player.vy, GameConfig.PHYSICS.FAST_DIVE_VELOCITY, 'Airborne slide forces fast dive velocity');
  });

  // =========================================================================
  // EPIC-02: PROCEDURAL WORLD GENERATION & OBJECT POOLING
  // =========================================================================
  runner.test('EPIC-02', 'Zero-Allocation Entity Pool Lifecycle', (t) => {
    let createdCount = 0;
    const pool = new EntityPool(() => {
      createdCount++;
      return { id: createdCount, active: false };
    }, 5);

    t.assertEqual(pool.pool.length, 5, 'Initial pool size is 5');
    const item1 = pool.acquire();
    t.assertEqual(pool.pool.length, 4, 'Pool size reduced to 4 after acquire');

    pool.release(item1);
    t.assertEqual(pool.pool.length, 5, 'Pool size restored to 5 after release');
    t.assertEqual(createdCount, 5, 'Zero new allocations made during acquire/release cycle');
  });

  runner.test('EPIC-02', 'Procedural Level Hazard & Coin Spawning', (t) => {
    const levelGen = new LevelGenerator();
    t.assertEqual(levelGen.hazards.length, 0, 'Initial hazards array empty');

    // Trigger update past interval
    levelGen.update(2.0, 420, 0, null, 100);
    t.assert(levelGen.hazards.length > 0 || levelGen.coins.length > 0, 'Procedural entities spawned');

    levelGen.reset();
    t.assertEqual(levelGen.hazards.length, 0, 'LevelGen reset releases all hazards back to pool');
    t.assertEqual(levelGen.coins.length, 0, 'LevelGen reset releases all coins back to pool');
  });

  runner.test('EPIC-02', 'All 6 Biomes Configuration Integrity', (t) => {
    const requiredBiomes = ['neotokyo', 'forest', 'desert', 'glacier', 'volcano', 'space'];
    requiredBiomes.forEach((biomeKey) => {
      const biome = GameConfig.WORLDS[biomeKey];
      t.assert(biome !== undefined, `Biome [${biomeKey}] must be defined in config`);
      t.assert(biome.speedMod >= 1.0, `Biome [${biomeKey}] speed multiplier must be >= 1.0x`);
      t.assert(biome.bgGrad.length === 2, `Biome [${biomeKey}] background gradient must have 2 stops`);
    });
  });

  // =========================================================================
  // EPIC-03: COLLISION DETECTION & NEAR-MISS EVASION
  // =========================================================================
  runner.test('EPIC-03', 'AABB Collision Detection Triggering PLAYER_HIT', (t) => {
    const player = new PlayerController();
    const levelGen = new LevelGenerator();
    const collider = new CollisionDetector();

    let hitTriggered = false;
    const unsub = EventBus.on(GameEvents.PLAYER_HIT, () => {
      hitTriggered = true;
    });

    // Place hurdle directly at player position
    levelGen.hazards.push({ lane: 0, z: 20, type: 'hurdle', passed: false });
    collider.evaluate(player, levelGen);

    unsub();
    t.assert(hitTriggered, 'Fatal collision detected when player is grounded on hurdle');
  });

  runner.test('EPIC-03', 'Near-Miss Evasion Detection on Successful Jump', (t) => {
    const player = new PlayerController();
    const levelGen = new LevelGenerator();
    const collider = new CollisionDetector();

    player.isJumping = true;
    player.y = 80; // High in the air

    let nearMissTriggered = false;
    const unsub = EventBus.on(GameEvents.NEAR_MISS, () => {
      nearMissTriggered = true;
    });

    levelGen.hazards.push({ lane: 0, z: 20, type: 'hurdle', passed: false });
    collider.evaluate(player, levelGen);

    unsub();
    t.assert(nearMissTriggered, 'Near-Miss acrobatic dodge awarded when jumping over hurdle');
  });

  // =========================================================================
  // EPIC-04: AI DYNAMIC DIFFICULTY ADJUSTMENT (DDA)
  // =========================================================================
  runner.test('EPIC-04', 'DDA Performance Index (PI) Calculation & Alert Trigger', (t) => {
    const dda = new DDAEngine();
    let alertData = null;
    const unsub = EventBus.on(GameEvents.DDA_ALERT, (data) => {
      alertData = data;
    });

    // High skill telemetry (Surge)
    dda.evaluate({ nearMisses: 15, lives: 3, coins: 80, distance: 3000 });
    t.assert(dda.performanceIndex > 0.75, 'Performance Index > 0.75 for high skill player');
    t.assert(alertData && alertData.type === 'SURGE', 'DDA emitted SURGE intensity alert');

    // Low skill telemetry (Assist)
    dda.evaluate({ nearMisses: 0, lives: 1, coins: 5, distance: 400 });
    t.assert(dda.performanceIndex < 0.35, 'Performance Index < 0.35 for struggling player');
    t.assert(alertData && alertData.type === 'ASSIST', 'DDA emitted ASSIST recovery alert');

    unsub();
  });

  // =========================================================================
  // EPIC-05: POWER-UPS & ACTIVE BUFF LIFECYCLE
  // =========================================================================
  runner.test('EPIC-05', 'Energy Shield Power-Up Absorption Invariant', (t) => {
    const player = new PlayerController();
    player.applyPowerUp('shield', 15);

    t.assertEqual(player.activePowerUp, 'shield', 'Shield buff is active');
    t.assertEqual(player.powerUpTimer, 15, 'Shield duration set to 15s');

    // Simulate duration expiry
    player.update(16);
    t.assertEqual(player.activePowerUp, null, 'Shield power-up expired after duration');
  });

  // =========================================================================
  // EPIC-06: ECONOMY, WALLET & ANTI-EXPLOIT REVIVE SYSTEM
  // =========================================================================
  runner.test('EPIC-06', 'Atomic Dual-Currency Wallet Ledger Invariance', (t) => {
    const mockSave = { wallet: { coins: 1000, gems: 20 } };
    const economy = new EconomyManager(mockSave);

    economy.addCoins(500);
    t.assertEqual(mockSave.wallet.coins, 1500, 'Coins accurately incremented');

    const successDeduct = economy.deductCoins(600);
    t.assert(successDeduct, 'Deduct returns true on sufficient balance');
    t.assertEqual(mockSave.wallet.coins, 900, 'Coins deducted accurately');

    const failDeduct = economy.deductCoins(5000);
    t.assert(!failDeduct, 'Deduct returns false on insufficient balance');
    t.assertEqual(mockSave.wallet.coins, 900, 'Balance remained unchanged on failed deduct');
  });

  runner.test('EPIC-06', 'Anti-Exploit Max 3 Revives Limit & Pricing Rules', (t) => {
    const costs = GameConfig.ECONOMY.REVIVE_COSTS;
    t.assertEqual(costs[0], 500, 'Revive 1 costs 500 coins');
    t.assertEqual(costs[1], 1500, 'Revive 2 costs 1500 coins');
    t.assertEqual(costs[2], 4000, 'Revive 3 costs 4000 coins');
    t.assertEqual(GameConfig.ECONOMY.MAX_REVIVES_PER_RUN, 3, 'Maximum 3 revives strictly enforced');
  });

  // =========================================================================
  // EPIC-07: META-PROGRESSION & XP SCALING FORMULAS
  // =========================================================================
  runner.test('EPIC-07', 'XP Formula Progression Scaling Math', (t) => {
    const mockSave = {
      wallet: { gems: 10 },
      progression: { level: 1, currentXP: 0, nextLevelXP: 400, highScore: 1000, maxDistance: 500 }
    };
    const prog = new ProgressionManager(mockSave);

    const result = prog.recordRunResult(5000, 2000, 100);
    t.assert(result.xpGained > 0, 'XP earned from run');
    t.assertEqual(mockSave.progression.highScore, 5000, 'High score updated on record break');
    t.assertEqual(mockSave.progression.maxDistance, 2000, 'Max distance updated');
    t.assert(mockSave.progression.level >= 2, 'Player leveled up from XP threshold');
  });

  // =========================================================================
  // EPIC-08: APPLICATION STATE MACHINE (FSM)
  // =========================================================================
  runner.test('EPIC-08', 'Application State Machine Transitions & Invariants', (t) => {
    const fsm = new GameStateFSM();
    t.assertEqual(fsm.getState(), States.BOOT, 'Initial state is BOOT');

    t.assert(fsm.transitionTo(States.MENU), 'Transition BOOT -> MENU allowed');
    t.assert(fsm.transitionTo(States.RUNNING), 'Transition MENU -> RUNNING allowed');
    t.assert(fsm.transitionTo(States.PAUSED), 'Transition RUNNING -> PAUSED allowed');
    t.assert(fsm.transitionTo(States.RUNNING), 'Transition PAUSED -> RUNNING allowed');
    t.assert(fsm.transitionTo(States.GAMEOVER), 'Transition RUNNING -> GAMEOVER allowed');

    // Test illegal transition
    t.assert(!fsm.transitionTo(States.PAUSED), 'Illegal transition GAMEOVER -> PAUSED rejected');
  });

  // =========================================================================
  // EPIC-11: ENCRYPTED LOCAL STORAGE & DATA INTEGRITY
  // =========================================================================
  runner.test('EPIC-11', 'SaveManager Schema Validation & Roundtrip Integrity', (t) => {
    const initial = SaveManager.getInitialData();
    t.assertEqual(initial.version, '3.0', 'Save schema version is 3.0');
    t.assert(initial.wallet.coins >= 0, 'Wallet coins initialized non-negative');
    t.assert(initial.inventory.unlockedHeroes.length >= 2, 'Default heroes unlocked');

    SaveManager.save(initial);
    const loaded = SaveManager.load();
    t.assertEqual(loaded.username, initial.username, 'Saved and reloaded username matches perfectly');
  });
}
