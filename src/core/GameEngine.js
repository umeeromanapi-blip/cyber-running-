/**
 * ADVANCED ENDLESS RUNNER — CORE SIMULATION GAME ENGINE (PHASE 3 MASTER EDITION)
 * Fixed-step 60Hz loop runner coordinating kinematics, Ghost Replay, 1v1 Live Duel Telemetry, DDA, and weather.
 */

import { GameConfig } from './Config.js';
import { EventBus, GameEvents } from './EventBus.js';
import { PlayerController } from '../kinematics/PlayerController.js';
import { LevelGenerator } from '../world/LevelGenerator.js';
import { CollisionDetector } from '../physics/CollisionDetector.js';
import { DDAEngine } from '../ai/DDAEngine.js';
import { ParticleEngine } from '../graphics/ParticleEngine.js';
import { CanvasRenderer } from '../graphics/CanvasRenderer.js';
import { ReplayRecorder } from './ReplayRecorder.js';
import { MultiplayerSocketHub } from '../network/MultiplayerSocketHub.js';

export class GameEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new CanvasRenderer(canvas);
    this.player = new PlayerController();
    this.levelGen = new LevelGenerator();
    this.collider = new CollisionDetector();
    this.dda = new DDAEngine();
    this.particles = new ParticleEngine();
    this.replay = new ReplayRecorder();
    this.multiplayer = new MultiplayerSocketHub();

    // Loop Timing
    this.isRunning = false;
    this.isPaused = false;
    this.lastTime = 0;
    this.accumulator = 0;
    this.fixedDelta = GameConfig.PHYSICS.FIXED_DELTA;

    // Session Statistics
    this.score = 0;
    this.distance = 0;
    this.coinsThisRun = 0;
    this.nearMisses = 0;
    this.lives = 3;
    this.revivesUsed = 0;
    this.activeMultiplier = 1;
    this.currentSpeed = GameConfig.PHYSICS.BASE_SPEED;
    this.selectedWorld = 'neotokyo';
    this.gameMode = 'classic';
    this.bestRunGhostFrames = null;
    this.activeDuelData = null;
    this.timeAttackRemaining = 60.0;

    this.bindInternalEvents();
  }

  bindInternalEvents() {
    EventBus.on(GameEvents.COIN_COLLECTED, (data) => {
      const isStar = data && data.isStar;
      const amount = (data && data.amount) ? data.amount : 1;
      this.coinsThisRun += amount;
      const pointValue = isStar ? 500 : GameConfig.ECONOMY.COIN_SCORE_VALUE * amount;
      this.score += pointValue * this.activeMultiplier;

      const pX = this.renderer.width / 2 + this.player.x;
      const pY = this.renderer.height * 0.78 - this.player.y;
      if (isStar) {
        this.particles.burst(pX, pY, '#f72585', 18);
        this.particles.burst(pX, pY, '#ffd166', 14);
      } else {
        this.particles.burst(pX, pY, '#ffd166', 8);
      }
    });

    EventBus.on(GameEvents.NEAR_MISS, () => {
      this.nearMisses += 1;
      const bonus = (this.player.activePowerUp === 'chrono') ? 250 : GameConfig.ECONOMY.NEAR_MISS_SCORE_VALUE;
      this.score += bonus * this.activeMultiplier;
      this.particles.burst(
        this.renderer.width / 2 + this.player.x,
        this.renderer.height * 0.78 - this.player.y,
        '#00f2fe',
        10
      );
    });

    EventBus.on(GameEvents.PLAYER_HIT, () => {
      this.handlePlayerHit();
    });

    EventBus.on(GameEvents.DDA_ALERT, (data) => {
      if (data.type === 'SURGE') {
        this.currentSpeed *= 1.08;
      } else if (data.type === 'ASSIST') {
        this.levelGen.spawnGuaranteedPowerUp('shield');
      }
    });
  }

  async startRun(heroKey, worldKey, mode = 'classic') {
    this.selectedWorld = worldKey || 'neotokyo';
    this.gameMode = mode;
    this.player.setHero(heroKey);
    this.player.reset();
    this.levelGen.reset();
    this.particles.reset();
    this.dda.reset();

    this.isRunning = true;
    this.isPaused = false;
    this.score = 0;
    this.distance = 0;
    this.coinsThisRun = 0;
    this.nearMisses = 0;
    this.lives = 3;
    this.revivesUsed = 0;
    this.activeMultiplier = 1;
    this.timeAttackRemaining = 60.0;

    const heroMod = this.player.heroConfig.speedMod || 1.0;
    const worldMod = GameConfig.WORLDS[this.selectedWorld]?.speedMod || 1.0;
    this.currentSpeed = GameConfig.PHYSICS.BASE_SPEED * heroMod * worldMod;

    if (this.gameMode === 'hardcore') {
      this.lives = 1;
      this.currentSpeed *= 1.4;
      this.activeMultiplier = 2;
    } else if (this.gameMode === 'duel') {
      this.activeDuelData = await this.multiplayer.findMatch();
    } else {
      this.activeDuelData = null;
    }

    // Initialize Replay Recording & Ghost Playback
    this.replay.startRecording();
    if (this.bestRunGhostFrames) {
      this.replay.loadGhost(this.bestRunGhostFrames);
    }

    EventBus.emit(GameEvents.GAME_START, { hero: heroKey, world: worldKey, mode, duel: this.activeDuelData });
    this.lastTime = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  }

  pause() {
    this.isPaused = true;
    EventBus.emit(GameEvents.GAME_PAUSE);
  }

  resume() {
    this.isPaused = false;
    this.lastTime = performance.now();
    EventBus.emit(GameEvents.GAME_RESUME);
  }

  stop() {
    this.isRunning = false;
    const recordedFrames = this.replay.stopRecording();
    if (this.score > 100000 || !this.bestRunGhostFrames) {
      this.bestRunGhostFrames = recordedFrames;
    }

    if (this.gameMode === 'duel' && this.activeDuelData) {
      const duelResult = this.multiplayer.finishDuel();
      EventBus.emit(GameEvents.DUEL_FINISH, duelResult);
    }

    EventBus.emit(GameEvents.GAME_OVER);
  }

  revive() {
    this.revivesUsed++;
    this.lives = 1;
    this.player.triggerInvulnerability(3.0);
    this.levelGen.clearImmediateHazards();
    this.isPaused = false;
    EventBus.emit(GameEvents.PLAYER_REVIVE, { revivesUsed: this.revivesUsed });
  }

  handlePlayerHit() {
    if (this.player.activePowerUp === 'shield') {
      this.player.activePowerUp = null;
      this.player.triggerInvulnerability(1.5);
      this.particles.burst(
        this.renderer.width / 2 + this.player.x,
        this.renderer.height * 0.78,
        '#06d6a0',
        20
      );
      EventBus.emit(GameEvents.POWERUP_EXPIRED, { type: 'shield' });
      return;
    }

    this.lives--;
    this.player.triggerInvulnerability(1.8);
    EventBus.emit(GameEvents.SCREEN_SHAKE, { intensity: 'high' });

    if (this.lives <= 0) {
      this.stop();
    }
  }

  loop(currentTime) {
    if (!this.isRunning) return;

    const frameTime = Math.min((currentTime - this.lastTime) / 1000, 0.1);
    this.lastTime = currentTime;

    if (!this.isPaused) {
      this.accumulator += frameTime;
      while (this.accumulator >= this.fixedDelta) {
        this.tick(this.fixedDelta);
        this.accumulator -= this.fixedDelta;
      }
    }

    const ghostFrame = this.replay.getGhostPositionAtDistance(this.distance);

    this.renderer.render(
      this.player,
      this.levelGen,
      this.particles,
      this.selectedWorld,
      this.distance,
      ghostFrame,
      this.activeDuelData
    );

    requestAnimationFrame((t) => this.loop(t));
  }

  tick(dt) {
    let effectiveSpeed = this.currentSpeed;
    if (this.player.activePowerUp === 'boost') {
      effectiveSpeed *= 2.2;
    } else if (this.player.activePowerUp === 'chrono') {
      effectiveSpeed *= 0.55; // Time dilation slow motion
    }

    this.distance += (effectiveSpeed * dt) * 0.06;
    this.score += Math.floor((effectiveSpeed * dt * 0.2) * this.activeMultiplier);
    this.currentSpeed += dt * GameConfig.PHYSICS.SPEED_ACCELERATION;

    this.player.update(dt);
    this.levelGen.update(dt, effectiveSpeed, this.player.currentLane, this.player.activePowerUp, this.distance);
    this.collider.evaluate(this.player, this.levelGen);
    this.particles.update(dt);

    // Record frame for replay
    this.replay.recordFrame(this.distance, this.player.x, this.player.y, this.player.isJumping, this.player.isSliding);

    // 1v1 Live Duel Telemetry Tick
    if (this.gameMode === 'duel' && this.activeDuelData) {
      const telemetry = this.multiplayer.updateDuelTelemetry(dt, this.distance, effectiveSpeed);
      if (telemetry) {
        this.activeDuelData = telemetry;
        EventBus.emit(GameEvents.DUEL_UPDATE, telemetry);
        if (telemetry.state === 'VICTORY' || telemetry.state === 'DEFEAT') {
          this.stop();
          return;
        }
      }
    }

    // Time Attack Clock
    if (this.gameMode === 'time_attack') {
      this.timeAttackRemaining -= dt;
      if (this.timeAttackRemaining <= 0) {
        this.stop();
        return;
      }
    }

    this.dda.update(dt, {
      nearMisses: this.nearMisses,
      lives: this.lives,
      coins: this.coinsThisRun,
      distance: this.distance
    });

    EventBus.emit(GameEvents.SCORE_UPDATE, {
      score: this.score,
      distance: Math.floor(this.distance),
      coins: this.coinsThisRun,
      lives: this.lives,
      multiplier: this.activeMultiplier,
      timeRemaining: Math.ceil(this.timeAttackRemaining)
    });
  }
}
