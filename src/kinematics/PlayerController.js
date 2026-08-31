/**
 * ADVANCED ENDLESS RUNNER — PLAYER KINEMATICS & ARTICULATION CONTROLLER
 * Handles 3-lane Hermite lateral movement, jump physics, slide hitbox,
 * running gait animation phases, banking lean, and active power-up buffs.
 */

import { GameConfig } from '../core/Config.js';
import { EventBus, GameEvents } from '../core/EventBus.js';

export class PlayerController {
  constructor() {
    this.currentLane = 0; // -1 (Left), 0 (Center), 1 (Right)
    this.laneWidth = GameConfig.PHYSICS.LANE_WIDTH;

    // Position & Kinematics
    this.x = 0;
    this.targetX = 0;
    this.y = 0; // 0 = Ground
    this.vy = 0;

    // Movement States
    this.isJumping = false;
    this.isSliding = false;
    this.slideTimer = 0;
    this.doubleJumpAvailable = false;

    // Animation & Gait Cycle
    this.animTime = 0;
    this.leanAngle = 0; // Dynamic bank angle (-15deg to +15deg)
    this.stridePhase = 0; // Sinusoidal leg & arm oscillation

    // Active Buffs & Invulnerability
    this.activePowerUp = null; // 'shield', 'magnet', 'multiplier', 'boost', 'chrono'
    this.powerUpTimer = 0;
    this.powerUpMaxDuration = 10;
    this.invulnerableTimer = 0;

    // Character Attributes
    this.heroConfig = GameConfig.HEROES.aria;
  }

  setHero(heroKey) {
    this.heroConfig = GameConfig.HEROES[heroKey] || GameConfig.HEROES.aria;
  }

  reset() {
    this.currentLane = 0;
    this.x = 0;
    this.targetX = 0;
    this.y = 0;
    this.vy = 0;
    this.isJumping = false;
    this.isSliding = false;
    this.slideTimer = 0;
    this.animTime = 0;
    this.leanAngle = 0;
    this.stridePhase = 0;
    this.activePowerUp = null;
    this.powerUpTimer = 0;
    this.invulnerableTimer = 0;
    this.doubleJumpAvailable = false;

    // Vanguard-9 Passive: Start with Energy Shield
    if (this.heroConfig.id === 'vanguard') {
      this.applyPowerUp('shield', 20);
    }
  }

  switchLane(direction) {
    const newLane = Math.max(-1, Math.min(1, this.currentLane + direction));
    if (newLane !== this.currentLane) {
      this.currentLane = newLane;
      this.targetX = this.currentLane * this.laneWidth;
      // Trigger banking lean in direction of switch
      this.leanAngle = direction * 0.28;
      EventBus.emit(GameEvents.PLAYER_LANE_CHANGE, { lane: this.currentLane });
    }
  }

  jump() {
    if (!this.isJumping) {
      this.isJumping = true;
      this.vy = GameConfig.PHYSICS.JUMP_VELOCITY * (this.heroConfig.jumpMod || 1.0);
      this.isSliding = false;
      this.doubleJumpAvailable = (this.heroConfig.id === 'aria'); // Aria Double Jump
      EventBus.emit(GameEvents.PLAYER_JUMP, { doubleJump: false });
    } else if (this.doubleJumpAvailable) {
      this.vy = GameConfig.PHYSICS.JUMP_VELOCITY * 0.92;
      this.doubleJumpAvailable = false;
      EventBus.emit(GameEvents.PLAYER_JUMP, { doubleJump: true });
    }
  }

  slide() {
    if (this.isJumping) {
      // Airborne fast-dive
      this.vy = GameConfig.PHYSICS.FAST_DIVE_VELOCITY;
      EventBus.emit(GameEvents.PLAYER_SLIDE, { fastDive: true });
    } else if (!this.isSliding) {
      this.isSliding = true;
      this.slideTimer = GameConfig.PHYSICS.SLIDE_DURATION;
      EventBus.emit(GameEvents.PLAYER_SLIDE, { fastDive: false });
    }
  }

  applyPowerUp(type, duration = 12) {
    this.activePowerUp = type;
    this.powerUpTimer = duration;
    this.powerUpMaxDuration = duration;
    EventBus.emit(GameEvents.POWERUP_COLLECTED, { type, duration });
  }

  triggerInvulnerability(duration = 2.5) {
    this.invulnerableTimer = duration;
  }

  update(dt) {
    // 1. Smooth Lateral Interpolation (150ms SmoothStep)
    const prevX = this.x;
    this.x += (this.targetX - this.x) * (dt * 18);
    const lateralSpeed = (this.x - prevX) / dt;

    // Smooth banking recovery
    const targetLean = Math.max(-0.25, Math.min(0.25, (this.targetX - this.x) * 0.002));
    this.leanAngle += (targetLean - this.leanAngle) * (dt * 12);

    // 2. Running Gait Phase Animation Timer (12 Hz cadence)
    if (!this.isJumping && !this.isSliding) {
      this.animTime += dt * 14;
      this.stridePhase = Math.sin(this.animTime);
    }

    // 3. Vertical Jump Kinematics
    if (this.isJumping) {
      this.y += this.vy * dt;
      this.vy -= GameConfig.PHYSICS.GRAVITY * dt;
      if (this.y <= 0) {
        this.y = 0;
        this.vy = 0;
        this.isJumping = false;
      }
    }

    // 4. Slide Timer
    if (this.isSliding) {
      this.slideTimer -= dt;
      if (this.slideTimer <= 0) {
        this.isSliding = false;
      }
    }

    // 5. Invulnerability Timer
    if (this.invulnerableTimer > 0) {
      this.invulnerableTimer -= dt;
    }

    // 6. Active Power-Up Countdown
    if (this.activePowerUp) {
      this.powerUpTimer -= dt;
      if (this.powerUpTimer <= 0) {
        const expiredType = this.activePowerUp;
        this.activePowerUp = null;
        EventBus.emit(GameEvents.POWERUP_EXPIRED, { type: expiredType });
      }
    }
  }
}
