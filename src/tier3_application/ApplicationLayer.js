/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  TIER 3 — APPLICATION / BUSINESS LOGIC LAYER                    ║
 * ║  ApplicationLayer.js — Core Game Logic Aggregator               ║
 * ║                                                                  ║
 * ║  FOUR-TIER ARCHITECTURE                                          ║
 * ║  ┌────────────────────────────────────────┐                     ║
 * ║  │ TIER 4: Presentation Layer             │                     ║
 * ║  ├────────────────────────────────────────┤                     ║
 * ║  │ TIER 3: Application / Logic Layer  ◄── │ (YOU ARE HERE)      ║
 * ║  ├────────────────────────────────────────┤                     ║
 * ║  │ TIER 2: Service / Integration Layer    │                     ║
 * ║  ├────────────────────────────────────────┤                     ║
 * ║  │ TIER 1: Data & Persistence Layer       │                     ║
 * ║  └────────────────────────────────────────┘                     ║
 * ╚══════════════════════════════════════════════════════════════════╝
 *
 * RESPONSIBILITIES:
 *  - Game state FSM management
 *  - Player kinematics & physics
 *  - Economy logic (coins, gems, revives)
 *  - Player progression (XP, levels)
 *  - Mission & achievement tracking
 *  - Dynamic Difficulty Adjustment (DDA) AI
 *  - Object pool management
 *
 * TIER RULE: May import from Tier 1 and Tier 2.
 *            Must NOT import from Tier 4.
 */

import { dataRepository, Tier1Metadata } from '../tier1_data/DataRepository.js';
import { serviceLayer, Tier2Metadata }   from '../tier2_services/ServiceLayer.js';

// ── Tier 3 Identity ──────────────────────────────────────────────────
const TIER_ID = 'TIER_3_APPLICATION';
const TIER_COLOR = '#ffd166'; // Gold — Application Tier signature color

// ═══════════════════════════════════════════════════════════════════
//  SUBSYSTEM 1: Game State FSM
// ═══════════════════════════════════════════════════════════════════
class GameStateFSM {
  constructor(eventBus) {
    this._eventBus = eventBus;
    this._state = 'BOOT';
    this._history = ['BOOT'];

    // Valid state transitions map
    this._transitions = {
      BOOT:        ['MAIN_MENU'],
      MAIN_MENU:   ['RUNNING', 'PAUSED', 'GAME_OVER'],
      RUNNING:     ['PAUSED', 'GAME_OVER'],
      PAUSED:      ['RUNNING', 'MAIN_MENU'],
      GAME_OVER:   ['MAIN_MENU', 'RUNNING'],
    };
  }

  get state() { return this._state; }
  get history() { return [...this._history]; }

  transition(newState) {
    const allowed = this._transitions[this._state] || [];
    if (!allowed.includes(newState)) {
      console.warn(`[FSM] Invalid transition: ${this._state} → ${newState}`);
      return false;
    }
    const prev = this._state;
    this._state = newState;
    this._history.push(newState);
    if (this._history.length > 20) this._history.shift();
    this._eventBus.emit('FSM_STATE_CHANGE', { from: prev, to: newState });
    return true;
  }

  canTransition(newState) {
    return (this._transitions[this._state] || []).includes(newState);
  }

  reset() {
    this._state = 'BOOT';
    this._history = ['BOOT'];
  }

  getDiagnostics() {
    return { subsystem: 'GameStateFSM', state: this._state, historyLength: this._history.length };
  }
}

// ═══════════════════════════════════════════════════════════════════
//  SUBSYSTEM 2: Economy Manager
// ═══════════════════════════════════════════════════════════════════
class EconomySubsystem {
  constructor(repo, eventBus) {
    this._repo = repo;
    this._eventBus = eventBus;
    this._transactionLog = [];
  }

  getWallet() { return this._repo.getWallet(); }

  addCoins(amount) {
    const result = this._repo.addCoins(amount);
    this._log('CREDIT', 'COINS', amount);
    return result;
  }

  deductCoins(amount) {
    const ok = this._repo.deductCoins(amount);
    if (ok) this._log('DEBIT', 'COINS', amount);
    return ok;
  }

  addGems(amount) {
    const result = this._repo.addGems(amount);
    this._log('CREDIT', 'GEMS', amount);
    return result;
  }

  deductGems(amount) {
    const ok = this._repo.deductGems(amount);
    if (ok) this._log('DEBIT', 'GEMS', amount);
    return ok;
  }

  /**
   * Calculate end-of-run rewards based on score, distance, coins
   * @param {{ score: number, distance: number, coinsThisRun: number }} summary
   */
  calculateRunRewards(summary) {
    const config = dataRepository.config;
    const bonusCoins = Math.floor(summary.score / 1000) * 5;
    const nearMissBonus = Math.floor(summary.distance / 100) * config.ECONOMY.NEAR_MISS_SCORE_VALUE;
    return {
      coins: summary.coinsThisRun + bonusCoins,
      bonusCoins,
      nearMissBonus,
      totalScore: summary.score + nearMissBonus
    };
  }

  getTransactionLog() { return [...this._transactionLog]; }

  _log(type, currency, amount) {
    this._transactionLog.push({ type, currency, amount, at: Date.now() });
    if (this._transactionLog.length > 100) this._transactionLog.shift();
  }

  getDiagnostics() {
    return {
      subsystem: 'EconomySubsystem',
      wallet: this.getWallet(),
      transactionCount: this._transactionLog.length,
      status: 'ACTIVE'
    };
  }
}

// ═══════════════════════════════════════════════════════════════════
//  SUBSYSTEM 3: Progression Manager
// ═══════════════════════════════════════════════════════════════════
class ProgressionSubsystem {
  constructor(repo, eventBus) {
    this._repo = repo;
    this._eventBus = eventBus;
  }

  /** XP required to reach next level (quadratic curve) */
  _xpForLevel(level) { return Math.floor(1000 * Math.pow(level, 1.5)); }

  getLevel() { return this._repo.getProgression().level; }
  getXP()    { return this._repo.getProgression().xp; }
  getBestScore() { return this._repo.getProgression().bestScore; }

  /**
   * Record a completed run and award XP + check level-up
   * @param {{ score: number, distance: number, coinsThisRun: number }} runResult
   */
  recordRunResult(runResult) {
    const prog = this._repo.getProgression();
    const xpEarned = Math.floor(runResult.score / 100) + Math.floor(runResult.distance / 10);

    prog.xp += xpEarned;
    prog.totalXP += xpEarned;
    prog.totalRuns = (prog.totalRuns || 0) + 1;
    prog.totalDistance = (prog.totalDistance || 0) + runResult.distance;

    let levelsGained = 0;
    while (prog.xp >= this._xpForLevel(prog.level)) {
      prog.xp -= this._xpForLevel(prog.level);
      prog.level++;
      levelsGained++;
      this._eventBus.emit('LEVEL_UP', { newLevel: prog.level });
    }

    const isNewBest = this._repo.recordBestScore(runResult.score);
    this._repo.updateProgression(prog);

    return { xpEarned, levelsGained, isNewBest, newLevel: prog.level, xpToNextLevel: this._xpForLevel(prog.level) - prog.xp };
  }

  getDiagnostics() {
    const prog = this._repo.getProgression();
    return {
      subsystem: 'ProgressionSubsystem',
      level: prog.level,
      xp: prog.xp,
      xpToNext: this._xpForLevel(prog.level) - prog.xp,
      totalRuns: prog.totalRuns,
      bestScore: prog.bestScore,
      status: 'ACTIVE'
    };
  }
}

// ═══════════════════════════════════════════════════════════════════
//  SUBSYSTEM 4: Mission Manager
// ═══════════════════════════════════════════════════════════════════
class MissionSubsystem {
  constructor(repo, economy, eventBus) {
    this._repo = repo;
    this._economy = economy;
    this._eventBus = eventBus;
    this._claimedCount = 0;
  }

  getMissions()      { return this._repo.getMissions(); }
  getAchievements()  { return this._repo.getAchievements(); }

  claimMission(id) {
    const mission = this._repo.getMissions().find(m => m.id === id);
    if (!mission || mission.claimed || mission.progress < mission.target) return false;

    mission.claimed = true;
    if (mission.isGems) {
      this._economy.addGems(mission.reward);
    } else {
      this._economy.addCoins(mission.reward);
    }
    this._repo.updateMission(id, { claimed: true });
    this._claimedCount++;
    this._eventBus.emit('MISSION_CLAIMED', { missionId: id, reward: mission.reward });
    return true;
  }

  updateMissionProgress(id, progress) {
    this._repo.updateMission(id, { progress });
    const mission = this._repo.getMissions().find(m => m.id === id);
    if (mission && progress >= mission.target && !mission.completed) {
      this._repo.updateMission(id, { completed: true });
      this._eventBus.emit('MISSION_COMPLETED', { missionId: id });
    }
  }

  getDiagnostics() {
    const missions = this.getMissions();
    return {
      subsystem: 'MissionSubsystem',
      total: missions.length,
      completed: missions.filter(m => m.progress >= m.target).length,
      claimed: missions.filter(m => m.claimed).length,
      claimedThisSession: this._claimedCount,
      status: 'ACTIVE'
    };
  }
}

// ═══════════════════════════════════════════════════════════════════
//  SUBSYSTEM 5: DDA (Dynamic Difficulty Adjustment) AI
// ═══════════════════════════════════════════════════════════════════
class DDASubsystem {
  constructor(eventBus) {
    this._eventBus = eventBus;
    this._performanceIndex = 0.5; // 0 = struggling, 1 = dominating
    this._speedMultiplier = 1.0;
    this._hazardDensity = 1.0;
    this._samplesCount = 0;
    this._adjustmentsCount = 0;
  }

  /**
   * Sample player metrics and compute performance index
   * @param {{ coinsPerSecond: number, nearMisses: number, deaths: number, avgSpeed: number }} metrics
   */
  samplePlayerMetrics(metrics) {
    const coinScore  = Math.min(1, (metrics.coinsPerSecond || 0) / 5);
    const missScore  = Math.min(1, (metrics.nearMisses || 0) / 3);
    const deathPenalty = Math.min(1, (metrics.deaths || 0) * 0.3);
    this._performanceIndex = Math.max(0, Math.min(1,
      (coinScore * 0.4 + missScore * 0.4) - deathPenalty
    ));
    this._samplesCount++;
  }

  adjustDifficulty() {
    // If player is dominating (PI > 0.7), ramp up challenge
    if (this._performanceIndex > 0.7) {
      this._speedMultiplier = Math.min(2.0, this._speedMultiplier + 0.05);
      this._hazardDensity   = Math.min(1.8, this._hazardDensity + 0.04);
    }
    // If player is struggling (PI < 0.3), ease up
    else if (this._performanceIndex < 0.3) {
      this._speedMultiplier = Math.max(0.7, this._speedMultiplier - 0.03);
      this._hazardDensity   = Math.max(0.5, this._hazardDensity - 0.02);
    }

    this._adjustmentsCount++;
    this._eventBus.emit('DDA_ALERT', {
      performanceIndex: this._performanceIndex,
      speedMultiplier: this._speedMultiplier,
      hazardDensity: this._hazardDensity
    });
    return { speedMultiplier: this._speedMultiplier, hazardDensity: this._hazardDensity };
  }

  get speedMultiplier() { return this._speedMultiplier; }
  get hazardDensity()   { return this._hazardDensity; }
  get performanceIndex(){ return this._performanceIndex; }

  getDiagnostics() {
    return {
      subsystem: 'DDASubsystem',
      performanceIndex: this._performanceIndex.toFixed(3),
      speedMultiplier: this._speedMultiplier.toFixed(3),
      hazardDensity: this._hazardDensity.toFixed(3),
      samplesCount: this._samplesCount,
      adjustmentsCount: this._adjustmentsCount,
      status: 'ACTIVE'
    };
  }
}

// ═══════════════════════════════════════════════════════════════════
//  SUBSYSTEM 6: Object Pool Manager
// ═══════════════════════════════════════════════════════════════════
class ObjectPoolSubsystem {
  constructor(config) {
    this._pools = {};
    const sizes = config.OBJECT_POOLS;

    this._initPool('TrackChunks', sizes.TRACK_CHUNKS);
    this._initPool('Obstacles',   sizes.OBSTACLES);
    this._initPool('Coins',       sizes.COINS);
    this._initPool('Particles',   sizes.PARTICLES);
  }

  _initPool(name, capacity) {
    this._pools[name] = {
      capacity,
      available: capacity,
      inUse: 0,
      totalAcquires: 0,
      totalReleases: 0
    };
  }

  acquire(poolName) {
    const pool = this._pools[poolName];
    if (!pool || pool.available === 0) return null;
    pool.available--;
    pool.inUse++;
    pool.totalAcquires++;
    return { poolName, id: pool.totalAcquires };
  }

  release(poolName) {
    const pool = this._pools[poolName];
    if (!pool || pool.inUse === 0) return false;
    pool.available++;
    pool.inUse--;
    pool.totalReleases++;
    return true;
  }

  getPoolStatus(name) { return { ...this._pools[name] }; }
  getAllPools()        { return JSON.parse(JSON.stringify(this._pools)); }

  getDiagnostics() {
    return {
      subsystem: 'ObjectPoolSubsystem',
      pools: this.getAllPools(),
      status: 'ACTIVE'
    };
  }
}

// ═══════════════════════════════════════════════════════════════════
//  APPLICATION LAYER FACADE
// ═══════════════════════════════════════════════════════════════════
export class ApplicationLayer {
  constructor(repo = dataRepository, services = serviceLayer) {
    this._repo     = repo;
    this._services = services;
    this._eventBus = repo.eventBus;
    this._initTime = Date.now();

    // Instantiate all subsystems
    this.fsm         = new GameStateFSM(this._eventBus);
    this.economy     = new EconomySubsystem(repo, this._eventBus);
    this.progression = new ProgressionSubsystem(repo, this._eventBus);
    this.missions    = new MissionSubsystem(repo, this.economy, this._eventBus);
    this.dda         = new DDASubsystem(this._eventBus);
    this.objectPools = new ObjectPoolSubsystem(repo.config);

    // Boot FSM
    this.fsm.transition('MAIN_MENU');
    this._log('ApplicationLayer initialized');
  }

  get tierId()    { return TIER_ID; }
  get tierColor() { return TIER_COLOR; }

  /** Start a new run */
  startRun(heroId, worldId, mode = 'classic') {
    if (!this.fsm.transition('RUNNING')) return false;
    this._eventBus.emit('GAME_START', { heroId, worldId, mode, timestamp: Date.now() });
    return true;
  }

  /** Finish the run, award economy & progression rewards */
  async finishRun(runData) {
    const rewards = this.economy.calculateRunRewards(runData);
    this.economy.addCoins(rewards.coins);
    const progression = this.progression.recordRunResult(runData);

    await this._services.network.submitRunResult({
      ...runData,
      seed: 948172
    });

    this._repo.save();
    this.fsm.transition('GAME_OVER');
    this._eventBus.emit('GAME_OVER', { ...runData, ...rewards, ...progression });

    return { rewards, progression };
  }

  /** Full diagnostics for all application subsystems */
  getDiagnostics() {
    return {
      tier: TIER_ID,
      tierColor: TIER_COLOR,
      tierName: 'Application / Business Logic Layer',
      uptimeMs: Date.now() - this._initTime,
      dependsOn: [Tier1Metadata.id, Tier2Metadata.id],
      subsystems: {
        fsm:         this.fsm.getDiagnostics(),
        economy:     this.economy.getDiagnostics(),
        progression: this.progression.getDiagnostics(),
        missions:    this.missions.getDiagnostics(),
        dda:         this.dda.getDiagnostics(),
        objectPools: this.objectPools.getDiagnostics()
      },
      status: 'HEALTHY'
    };
  }

  _log(msg, meta = {}) { console.log(`[${TIER_ID}] ${msg}`, meta); }
}

// ── Singleton Export ─────────────────────────────────────────────────
export const applicationLayer = new ApplicationLayer(dataRepository, serviceLayer);

// ── Tier Metadata Export ─────────────────────────────────────────────
export const Tier3Metadata = Object.freeze({
  id: TIER_ID,
  name: 'Application / Business Logic Layer',
  color: TIER_COLOR,
  responsibility: 'Game FSM, economy, progression, missions, DDA AI, object pools',
  modules: ['GameStateFSM', 'EconomySubsystem', 'ProgressionSubsystem', 'MissionSubsystem', 'DDASubsystem', 'ObjectPoolSubsystem'],
  allowedDependencies: ['Tier1', 'Tier2'],
  forbiddenDependencies: ['Tier4']
});
