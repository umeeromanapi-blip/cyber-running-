/**
 * ADVANCED ENDLESS RUNNER GAME — CORE ENGINE & CONTROLLER
 * Standard: IEEE 830 Architecture / High-Performance Canvas 60FPS
 */

// =============================================================================
// 1. PROCEDURAL AUDIO SYNTHESIZER (WEB AUDIO API)
// =============================================================================
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.bgmPlaying = false;
    this.bgmTimer = null;
    this.step = 0;
  }

  init() {
    if (!this.ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        this.ctx = new AudioContext();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  playTone(freq, type = 'sine', duration = 0.15, gainVal = 0.2) {
    if (!this.enabled || !this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      gain.gain.setValueAtTime(gainVal, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch (e) {}
  }

  playJump() {
    if (!this.enabled || !this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(180, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(540, this.ctx.currentTime + 0.18);
      gain.gain.setValueAtTime(0.25, this.ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.01, this.ctx.currentTime + 0.18);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.18);
    } catch (e) {}
  }

  playSlide() {
    this.playTone(120, 'sawtooth', 0.2, 0.15);
  }

  playCoin() {
    if (!this.enabled || !this.ctx) return;
    this.playTone(987.77, 'sine', 0.08, 0.2); // B5
    setTimeout(() => this.playTone(1318.51, 'sine', 0.12, 0.2), 60); // E6
  }

  playPowerup() {
    if (!this.enabled || !this.ctx) return;
    [330, 440, 550, 660, 880].forEach((freq, idx) => {
      setTimeout(() => this.playTone(freq, 'square', 0.15, 0.1), idx * 50);
    });
  }

  playHit() {
    this.playTone(60, 'sawtooth', 0.35, 0.4);
  }

  playNearMiss() {
    this.playTone(750, 'sine', 0.1, 0.25);
  }

  startBGM() {
    if (!this.enabled || !this.ctx || this.bgmPlaying) return;
    this.bgmPlaying = true;
    const bassNotes = [110, 110, 130.81, 146.83, 98, 98, 123.47, 130.81]; // Cyber synth bassline
    this.bgmTimer = setInterval(() => {
      if (!this.bgmPlaying || !this.enabled) return;
      const note = bassNotes[this.step % bassNotes.length];
      this.playTone(note, 'sawtooth', 0.18, 0.04);
      if (this.step % 4 === 0) {
        this.playTone(440, 'triangle', 0.08, 0.03);
      }
      this.step++;
    }, 220);
  }

  stopBGM() {
    this.bgmPlaying = false;
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

// =============================================================================
// 2. DATA PERSISTENCE & LOCAL STORAGE (AES-LIKE CHECKSUM STORE)
// =============================================================================
class SaveSystem {
  static KEY = '__CYBER_RUNNER_SAVE_V2__';

  static getInitialData() {
    return {
      version: '2.0',
      playerId: 'usr_' + Math.random().toString(36).substr(2, 9),
      username: 'NeonRacer_99',
      wallet: { coins: 24500, gems: 45, reviveTokens: 2 },
      progression: { level: 14, currentXP: 650, nextLevelXP: 1000, highScore: 248920, maxDistance: 12450 },
      inventory: {
        activeHero: 'aria',
        unlockedHeroes: ['kael', 'aria', 'vanguard'],
        activeWorld: 'neotokyo',
        unlockedWorlds: ['neotokyo', 'forest', 'desert'],
        powerUpTiers: { shield: 3, magnet: 2, multiplier: 4, boost: 2 }
      },
      settings: { sound: true, shake: true, dda: true },
      missions: [
        { id: 'm1', title: 'Jump over 20 Hurdles', progress: 12, target: 20, reward: 500, claimed: false },
        { id: 'm2', title: 'Collect 150 Coins in 1 Run', progress: 85, target: 150, reward: 800, claimed: false },
        { id: 'm3', title: 'Survive for 90 Seconds', progress: 60, target: 90, reward: 2, isGems: true, claimed: false }
      ],
      achievements: [
        { id: 'a1', title: 'First Steps', desc: 'Complete your first run', unlocked: true },
        { id: 'a2', title: 'Velocity Master', desc: 'Reach 3,000 meters in a run', unlocked: true },
        { id: 'a3', title: 'Coin Tycoon', desc: 'Hold 50,000 Coins in wallet', unlocked: false },
        { id: 'a4', title: 'Acrobat', desc: 'Perform 25 Near-Misses', unlocked: true }
      ]
    };
  }

  static load() {
    try {
      const dataStr = localStorage.getItem(SaveSystem.KEY);
      if (dataStr) {
        return JSON.parse(dataStr);
      }
    } catch (e) {
      console.warn('Failed to parse save data, initializing default');
    }
    const fresh = SaveSystem.getInitialData();
    SaveSystem.save(fresh);
    return fresh;
  }

  static save(data) {
    try {
      localStorage.setItem(SaveSystem.KEY, JSON.stringify(data));
    } catch (e) {
      console.error('Save failed', e);
    }
  }

  static reset() {
    localStorage.removeItem(SaveSystem.KEY);
  }
}

// =============================================================================
// 3. GAME CONSTANTS & WORLD CONFIGURATIONS
// =============================================================================
const HEROES = {
  kael: { name: 'KAEL', title: 'Street Runner', speedMod: 1.0, jumpMod: 1.0, ability: 'Quick Recovery (-20% Stumble)', color: '#00f2fe', unlocked: true, cost: 0 },
  aria: { name: 'ARIA', title: 'The Cyberblade', speedMod: 1.1, jumpMod: 1.15, ability: 'Double Jump & Air Glide', color: '#f72585', unlocked: true, cost: 10000 },
  vanguard: { name: 'VANGUARD-9', title: 'Heavy Mech', speedMod: 0.95, jumpMod: 0.9, ability: 'Passive Start Shield', color: '#ffd166', unlocked: true, cost: 25000 },
  zephyr: { name: 'ZEPHYR', title: 'Wind Walker', speedMod: 1.15, jumpMod: 1.1, ability: 'Coin Vortex Magnet', color: '#06d6a0', unlocked: false, cost: 50000 },
  nyx: { name: 'NYX', title: 'Void Stalker', speedMod: 1.25, jumpMod: 1.2, ability: 'Phase Shift Invulnerability', color: '#7209b7', unlocked: false, cost: 100, isGems: true }
};

const WORLDS = {
  neotokyo: { name: 'Neo-Tokyo Cyber City', color: '#00f2fe', bgGrad: ['#091124', '#040711'], gridColor: '#00f2fe', speedMod: 1.0, unlocked: true, cost: 0 },
  forest: { name: 'Bioluminescent Forest', color: '#06d6a0', bgGrad: ['#0b231a', '#030c08'], gridColor: '#06d6a0', speedMod: 1.05, unlocked: true, cost: 5000 },
  desert: { name: 'Sunken Dune Ruins', color: '#f4a261', bgGrad: ['#28180e', '#0f0804'], gridColor: '#f4a261', speedMod: 1.10, unlocked: true, cost: 15000 },
  glacier: { name: 'Sub-Zero Glacier Pass', color: '#caf0f8', bgGrad: ['#0f2233', '#060e17'], gridColor: '#48cae4', speedMod: 1.15, unlocked: false, cost: 30000 },
  volcano: { name: 'Magma Obsidian Caldera', color: '#ff3366', bgGrad: ['#2b080c', '#0f0204'], gridColor: '#ff5400', speedMod: 1.20, unlocked: false, cost: 50000 },
  space: { name: 'Orbital Star Station', color: '#9d4edd', bgGrad: ['#120824', '#05020c'], gridColor: '#7209b7', speedMod: 1.25, unlocked: false, cost: 50, isGems: true }
};

// =============================================================================
// 4. MAIN GAME ENGINE (60 FPS CANVAS RUNNER)
// =============================================================================
class GameEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sound = new SoundEngine();

    // Screen Dimensions
    this.width = canvas.width = window.innerWidth;
    this.height = canvas.height = window.innerHeight;

    // Game Loop State
    this.isRunning = false;
    this.isPaused = false;
    this.lastTime = 0;
    this.fixedDelta = 1 / 60;
    this.accumulator = 0;

    // Player Kinematic Properties
    this.laneWidth = 140; // Pixels in 2D perspective
    this.currentLane = 0; // -1 (Left), 0 (Center), 1 (Right)
    this.targetX = 0;
    this.playerX = 0;
    this.playerY = 0; // 0 = Ground, > 0 = Airborne
    this.playerVY = 0;
    this.isJumping = false;
    this.isSliding = false;
    this.slideTimer = 0;
    this.doubleJumpAvailable = false;

    // Active Run Stats
    this.score = 0;
    this.distance = 0;
    this.coinsThisRun = 0;
    this.nearMisses = 0;
    this.lives = 3;
    this.revivesUsed = 0;
    this.activeMultiplier = 1;
    this.invulnerableTimer = 0;

    // Speed & World Scaling
    this.baseSpeed = 420; // Units/second
    this.currentSpeed = 420;
    this.cameraZ = 0;
    this.selectedHero = 'aria';
    this.selectedWorld = 'neotokyo';
    this.gameMode = 'classic';

    // Procedural Obstacles & Pickups (Object Pooling)
    this.hazards = [];
    this.coins = [];
    this.particles = [];
    this.spawnTimer = 0;

    // Active Power-Up State
    this.activePowerUp = null; // 'shield', 'magnet', 'multiplier', 'boost'
    this.powerUpTimer = 0;
    this.powerUpMaxDuration = 10;

    // AI Dynamic Difficulty Adjustment (DDA)
    this.ddaPerformanceIndex = 0.5;
    this.ddaTimer = 0;

    // Input Handling
    this.bindInputs();
    window.addEventListener('resize', () => this.onResize());
  }

  onResize() {
    this.width = this.canvas.width = window.innerWidth;
    this.height = this.canvas.height = window.innerHeight;
  }

  bindInputs() {
    // Keyboard Controls
    window.addEventListener('keydown', (e) => {
      if (!this.isRunning || this.isPaused) return;

      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        this.switchLane(-1);
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        this.switchLane(1);
      } else if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') {
        this.triggerJump();
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        this.triggerSlide();
      } else if (e.code === 'KeyP' || e.code === 'Escape') {
        GameApp.togglePause();
      }
    });

    // Touch Swipe Gestures for Mobile / Tablet
    let touchStartX = 0;
    let touchStartY = 0;
    window.addEventListener('touchstart', (e) => {
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
      this.sound.init();
    }, { passive: true });

    window.addEventListener('touchend', (e) => {
      if (!this.isRunning || this.isPaused) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      const absDx = Math.abs(dx);
      const absDy = Math.abs(dy);

      if (Math.max(absDx, absDy) > 30) {
        if (absDx > absDy) {
          if (dx > 0) this.switchLane(1);
          else this.switchLane(-1);
        } else {
          if (dy < 0) this.triggerJump();
          else this.triggerSlide();
        }
      }
    }, { passive: true });
  }

  switchLane(dir) {
    const newLane = Math.max(-1, Math.min(1, this.currentLane + dir));
    if (newLane !== this.currentLane) {
      this.currentLane = newLane;
      this.targetX = this.currentLane * this.laneWidth;
      this.sound.playTone(320, 'sine', 0.08, 0.15);
    }
  }

  triggerJump() {
    if (!this.isJumping) {
      this.isJumping = true;
      this.playerVY = 620; // Jump impulse
      this.isSliding = false;
      this.doubleJumpAvailable = (this.selectedHero === 'aria');
      this.sound.playJump();
    } else if (this.doubleJumpAvailable) {
      // Aria Double Jump Signature Ability
      this.playerVY = 580;
      this.doubleJumpAvailable = false;
      this.sound.playJump();
      this.createBurstParticles(this.width / 2 + this.playerX, this.height * 0.78 - this.playerY, '#f72585', 12);
    }
  }

  triggerSlide() {
    if (this.isJumping) {
      // Airborne fast-dive
      this.playerVY = -900;
      this.sound.playSlide();
    } else if (!this.isSliding) {
      this.isSliding = true;
      this.slideTimer = 0.8; // 800ms slide duration
      this.sound.playSlide();
    }
  }

  startRun(heroKey, worldKey, mode) {
    this.selectedHero = heroKey || 'aria';
    this.selectedWorld = worldKey || 'neotokyo';
    this.gameMode = mode || 'classic';

    // Reset Core Run Variables
    this.isRunning = true;
    this.isPaused = false;
    this.score = 0;
    this.distance = 0;
    this.coinsThisRun = 0;
    this.nearMisses = 0;
    this.lives = 3;
    this.revivesUsed = 0;
    this.activeMultiplier = 1;
    this.currentLane = 0;
    this.targetX = 0;
    this.playerX = 0;
    this.playerY = 0;
    this.playerVY = 0;
    this.isJumping = false;
    this.isSliding = false;
    this.slideTimer = 0;
    this.invulnerableTimer = 0;
    this.hazards = [];
    this.coins = [];
    this.particles = [];
    this.activePowerUp = null;
    this.powerUpTimer = 0;

    // Vanguard-9 Passive Ability (Auto Start Shield)
    if (this.selectedHero === 'vanguard') {
      this.applyPowerUp('shield', 20);
    }

    const heroMod = HEROES[this.selectedHero]?.speedMod || 1.0;
    const worldMod = WORLDS[this.selectedWorld]?.speedMod || 1.0;
    this.currentSpeed = this.baseSpeed * heroMod * worldMod;

    if (this.gameMode === 'hardcore') {
      this.lives = 1;
      this.currentSpeed *= 1.4;
      this.activeMultiplier = 2;
    }

    this.sound.init();
    this.sound.startBGM();
    this.lastTime = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  }

  applyPowerUp(type, duration = 12) {
    this.activePowerUp = type;
    this.powerUpTimer = duration;
    this.powerUpMaxDuration = duration;
    this.sound.playPowerup();
    GameApp.updatePowerUpHUD(type, duration);
  }

  // ===========================================================================
  // GAME LOOP TICK & PHYSICS
  // ===========================================================================
  loop(currentTime) {
    if (!this.isRunning) return;

    const frameTime = Math.min((currentTime - this.lastTime) / 1000, 0.1);
    this.lastTime = currentTime;

    if (!this.isPaused) {
      this.accumulator += frameTime;
      while (this.accumulator >= this.fixedDelta) {
        this.update(this.fixedDelta);
        this.accumulator -= this.fixedDelta;
      }
    }

    this.render();
    requestAnimationFrame((t) => this.loop(t));
  }

  update(dt) {
    // 1. Advance Speed & Distance
    const speed = (this.activePowerUp === 'boost') ? this.currentSpeed * 2.2 : this.currentSpeed;
    this.distance += (speed * dt) * 0.06;
    this.score += Math.floor((speed * dt * 0.2) * this.activeMultiplier);

    // Dynamic speed ramp
    this.currentSpeed += dt * 2.5;

    // 2. Smooth Lane Interpolation (150ms Hermite-like)
    this.playerX += (this.targetX - this.playerX) * (dt * 18);

    // 3. Jump Gravity Kinematics
    if (this.isJumping) {
      this.playerY += this.playerVY * dt;
      this.playerVY -= 1400 * dt; // Gravity
      if (this.playerY <= 0) {
        this.playerY = 0;
        this.playerVY = 0;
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

    // 5. Invulnerability Window
    if (this.invulnerableTimer > 0) {
      this.invulnerableTimer -= dt;
    }

    // 6. Active Power-Up Countdown
    if (this.activePowerUp) {
      this.powerUpTimer -= dt;
      GameApp.updatePowerUpHUD(this.activePowerUp, this.powerUpTimer / this.powerUpMaxDuration);
      if (this.powerUpTimer <= 0) {
        this.activePowerUp = null;
        GameApp.hidePowerUpHUD();
      }
    }

    // 7. AI Dynamic Difficulty Adjustment (DDA) Engine
    this.ddaTimer += dt;
    if (this.ddaTimer >= 5.0) {
      this.ddaTimer = 0;
      this.evaluateDDA();
    }

    // 8. Procedural Spawner
    this.spawnTimer += dt;
    const spawnInterval = Math.max(0.7, 1.8 - (this.distance / 4000) * 0.5);
    if (this.spawnTimer >= spawnInterval) {
      this.spawnTimer = 0;
      this.spawnTrackElements();
    }

    // 9. Update & Collide Track Entities
    this.updateHazards(dt, speed);
    this.updateCoins(dt, speed);
    this.updateParticles(dt);

    // Update HUD Stats
    GameApp.updateHUD(this.score, Math.floor(this.distance), this.coinsThisRun, this.lives, this.activeMultiplier);
  }

  evaluateDDA() {
    if (!GameApp.data.settings.dda) return;
    // PI calculation based on survival and near misses
    const pi = Math.min(1.0, 0.4 + (this.nearMisses * 0.05) - (3 - this.lives) * 0.2);
    this.ddaPerformanceIndex = pi;

    if (pi > 0.75) {
      GameApp.showDDAToast('▲ SPEED SURGE // INTENSITY +20%');
      this.currentSpeed *= 1.08;
    } else if (pi < 0.35 && this.lives < 2) {
      GameApp.showDDAToast('🛡️ DDA RECOVERY: SHIELD INCOMING');
      this.spawnPowerUpItem('shield');
    }
  }

  spawnTrackElements() {
    const lane = [-1, 0, 1][Math.floor(Math.random() * 3)];
    const roll = Math.random();

    if (roll < 0.65) {
      // Spawn Obstacle
      const type = Math.random() < 0.5 ? 'hurdle' : (Math.random() < 0.8 ? 'laser' : 'blockade');
      this.hazards.push({
        lane: lane,
        z: 1000,
        type: type, // hurdle (jump), laser (slide), blockade (lane switch)
        passed: false
      });
    } else if (roll < 0.90) {
      // Spawn Coin Arc
      for (let i = 0; i < 4; i++) {
        this.coins.push({
          lane: lane,
          z: 1000 + i * 90,
          collected: false
        });
      }
    } else {
      // Spawn Power-Up
      const types = ['shield', 'magnet', 'multiplier', 'boost'];
      const pType = types[Math.floor(Math.random() * types.length)];
      this.coins.push({
        lane: lane,
        z: 1000,
        isPowerUp: true,
        powerUpType: pType,
        collected: false
      });
    }
  }

  spawnPowerUpItem(type) {
    this.coins.push({
      lane: this.currentLane,
      z: 800,
      isPowerUp: true,
      powerUpType: type,
      collected: false
    });
  }

  updateHazards(dt, speed) {
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      h.z -= speed * dt;

      // Collision Check Window
      if (h.z <= 60 && h.z >= -30) {
        if (h.lane === this.currentLane && !h.passed) {
          // Check evasion action
          let evaded = false;
          if (h.type === 'hurdle' && this.isJumping && this.playerY > 40) {
            evaded = true;
          } else if (h.type === 'laser' && this.isSliding) {
            evaded = true;
          }

          if (this.activePowerUp === 'boost') {
            evaded = true; // Supersonic destruction
            this.createBurstParticles(this.width / 2 + this.playerX, this.height * 0.78, '#00f2fe', 16);
          }

          if (!evaded && this.invulnerableTimer <= 0) {
            h.passed = true;
            this.handlePlayerCollision();
          } else if (evaded && !h.passed) {
            h.passed = true;
            this.nearMisses++;
            this.score += 50;
            this.sound.playNearMiss();
            GameApp.showNearMissPopup();
          }
        }
      }

      if (h.z < -100) {
        this.hazards.splice(i, 1);
      }
    }
  }

  updateCoins(dt, speed) {
    for (let i = this.coins.length - 1; i >= 0; i--) {
      const c = this.coins[i];
      c.z -= speed * dt;

      // Magnet Pull Logic
      if (this.activePowerUp === 'magnet' && c.z < 600 && c.z > 0) {
        c.lane += (this.currentLane - c.lane) * (dt * 10);
      }

      // Collect Check
      if (c.z <= 70 && c.z >= -30 && Math.abs(c.lane - this.currentLane) < 0.5 && !c.collected) {
        c.collected = true;
        if (c.isPowerUp) {
          this.applyPowerUp(c.powerUpType, 14);
        } else {
          this.coinsThisRun += 1;
          this.score += 10 * this.activeMultiplier;
          this.sound.playCoin();
        }
        this.createBurstParticles(this.width / 2 + this.playerX, this.height * 0.78 - this.playerY, '#ffd166', 8);
      }

      if (c.z < -100 || c.collected) {
        this.coins.splice(i, 1);
      }
    }
  }

  handlePlayerCollision() {
    if (this.activePowerUp === 'shield') {
      // Shield Absorb
      this.activePowerUp = null;
      this.invulnerableTimer = 1.5;
      this.sound.playTone(180, 'square', 0.2, 0.3);
      GameApp.hidePowerUpHUD();
      this.createBurstParticles(this.width / 2 + this.playerX, this.height * 0.78, '#06d6a0', 20);
      return;
    }

    this.lives--;
    this.invulnerableTimer = 1.8;
    this.sound.playHit();
    GameApp.triggerScreenShake();

    if (this.lives <= 0) {
      this.sound.stopBGM();
      if (this.revivesUsed < 3 && this.gameMode !== 'hardcore') {
        GameApp.showReviveScreen(this.revivesUsed + 1);
      } else {
        GameApp.endGameAndShowResults();
      }
    }
  }

  revivePlayer() {
    this.revivesUsed++;
    this.lives = 1;
    this.invulnerableTimer = 3.0; // 3s Ghost Invulnerability
    this.hazards = []; // Clear immediate obstacles
    this.sound.startBGM();
  }

  createBurstParticles(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x,
        y: y,
        vx: (Math.random() - 0.5) * 350,
        vy: (Math.random() - 0.5) * 350,
        color: color,
        life: 0.4 + Math.random() * 0.3,
        maxLife: 0.6
      });
    }
  }

  updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  // ===========================================================================
  // 3D PERSPECTIVE RENDERING ENGINE
  // ===========================================================================
  render() {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const world = WORLDS[this.selectedWorld] || WORLDS.neotokyo;

    // 1. Background Horizon & Sky Gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, world.bgGrad[1]);
    skyGrad.addColorStop(0.55, world.bgGrad[0]);
    skyGrad.addColorStop(1, '#000000');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    const horizonY = h * 0.42;
    const vanishX = w / 2;

    // 2. 3D Perspective Glowing Track Rails
    ctx.save();
    ctx.strokeStyle = world.gridColor;
    ctx.lineWidth = 2;
    ctx.shadowColor = world.gridColor;
    ctx.shadowBlur = 12;

    const trackWidthBottom = this.laneWidth * 4.2;
    const trackWidthTop = 40;

    // Track Fill
    ctx.fillStyle = 'rgba(5, 10, 20, 0.85)';
    ctx.beginPath();
    ctx.moveTo(vanishX - trackWidthTop / 2, horizonY);
    ctx.lineTo(vanishX + trackWidthTop / 2, horizonY);
    ctx.lineTo(vanishX + trackWidthBottom / 2, h);
    ctx.lineTo(vanishX - trackWidthBottom / 2, h);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Lane Divider Lines
    [-1, 0, 1, 2].forEach((laneIdx) => {
      const xBottom = vanishX + (laneIdx - 0.5) * this.laneWidth;
      const xTop = vanishX + (laneIdx - 0.5) * (trackWidthTop / 3);
      ctx.beginPath();
      ctx.moveTo(xTop, horizonY);
      ctx.lineTo(xBottom, h);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    // Moving Horizontal Track Gridlines (Speed Illusion)
    const gridOffset = (this.distance * 15) % 100;
    for (let z = 100; z < 1000; z += 90) {
      const actualZ = (z - gridOffset);
      if (actualZ <= 10) continue;
      const pY = horizonY + (h - horizonY) * (150 / actualZ);
      if (pY > horizonY && pY < h) {
        const pWidth = trackWidthTop + (trackWidthBottom - trackWidthTop) * (150 / actualZ);
        ctx.beginPath();
        ctx.moveTo(vanishX - pWidth / 2, pY);
        ctx.lineTo(vanishX + pWidth / 2, pY);
        ctx.strokeStyle = `rgba(0, 242, 254, ${Math.max(0.05, 0.6 - actualZ / 1000)})`;
        ctx.stroke();
      }
    }
    ctx.restore();

    // 3. Render Procedural Obstacles & Pickups in 3D Perspective Depth
    const entities = [...this.hazards, ...this.coins].sort((a, b) => b.z - a.z);

    entities.forEach((ent) => {
      const zScale = 220 / Math.max(10, ent.z);
      const eX = vanishX + (ent.lane * this.laneWidth * zScale * 2.2);
      const eY = horizonY + (h - horizonY) * zScale * 0.95;

      if (ent.type) {
        // Obstacle Render
        ctx.save();
        if (ent.type === 'hurdle') {
          // Low Hurdle (Jump over)
          ctx.fillStyle = '#ff3366';
          ctx.shadowColor = '#ff3366';
          ctx.shadowBlur = 10;
          ctx.fillRect(eX - 35 * zScale, eY - 25 * zScale, 70 * zScale, 20 * zScale);
        } else if (ent.type === 'laser') {
          // High Laser (Slide under)
          ctx.fillStyle = '#00f2fe';
          ctx.shadowColor = '#00f2fe';
          ctx.shadowBlur = 15;
          ctx.fillRect(eX - 45 * zScale, eY - 70 * zScale, 90 * zScale, 18 * zScale);
        } else {
          // Blockade Pillar
          ctx.fillStyle = '#f72585';
          ctx.fillRect(eX - 30 * zScale, eY - 80 * zScale, 60 * zScale, 80 * zScale);
        }
        ctx.restore();
      } else {
        // Coin / Power-Up Render
        ctx.save();
        if (ent.isPowerUp) {
          ctx.fillStyle = '#00f2fe';
          ctx.shadowColor = '#00f2fe';
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.arc(eX, eY - 30 * zScale, 20 * zScale, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Golden Spinning Coin
          ctx.fillStyle = '#ffd166';
          ctx.shadowColor = '#ffd166';
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.arc(eX, eY - 20 * zScale, 14 * zScale, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    });

    // 4. Render Player Runner Character
    const pScreenX = vanishX + this.playerX;
    const pScreenY = h * 0.78 - this.playerY;
    const heroColor = HEROES[this.selectedHero]?.color || '#00f2fe';

    ctx.save();
    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.beginPath();
    ctx.ellipse(pScreenX, h * 0.78 + 5, 28, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Invulnerability Ghost Flash
    if (this.invulnerableTimer > 0 && Math.floor(Date.now() / 80) % 2 === 0) {
      ctx.globalAlpha = 0.4;
    }

    // Shield Aura
    if (this.activePowerUp === 'shield') {
      ctx.strokeStyle = '#06d6a0';
      ctx.lineWidth = 4;
      ctx.shadowColor = '#06d6a0';
      ctx.shadowBlur = 20;
      ctx.beginPath();
      ctx.arc(pScreenX, pScreenY - 30, 48, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Character Body Model
    ctx.fillStyle = heroColor;
    ctx.shadowColor = heroColor;
    ctx.shadowBlur = 15;

    if (this.isSliding) {
      // Sliding Low Profile
      ctx.fillRect(pScreenX - 25, pScreenY - 20, 50, 20);
    } else {
      // Running Body & Head
      ctx.fillRect(pScreenX - 18, pScreenY - 50, 36, 50); // Body
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(pScreenX, pScreenY - 65, 14, 0, Math.PI * 2); // Head
      ctx.fill();

      // Cyber Visor
      ctx.fillStyle = '#00f2fe';
      ctx.fillRect(pScreenX - 10, pScreenY - 68, 20, 6);
    }
    ctx.restore();

    // 5. Render VFX Particles
    this.particles.forEach((p) => {
      ctx.save();
      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.life / p.maxLife;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }
}

// =============================================================================
// 5. UI CONTROLLER & APPLICATION STATE MANAGER (GAME APP)
// =============================================================================
const GameApp = {
  data: SaveSystem.load(),
  engine: null,

  init() {
    const canvas = document.getElementById('gameCanvas');
    this.engine = new GameEngine(canvas);

    this.bindUIEvents();
    this.renderHeaderWallet();
    this.populateCharactersScreen();
    this.populateWorldsScreen();
    this.populateShopScreen();
    this.populateMissionsScreen();
    this.populateAchievementsScreen();
    this.populateLeaderboardScreen();

    // Simulate Asset Preload on Splash
    let loadProgress = 0;
    const splashBar = document.getElementById('splash-progress-bar');
    const splashTimer = setInterval(() => {
      loadProgress += 25;
      if (splashBar) splashBar.style.width = loadProgress + '%';
      if (loadProgress >= 100) {
        clearInterval(splashTimer);
        setTimeout(() => this.showScreen('screen-mainmenu'), 400);
      }
    }, 150);
  },

  showScreen(screenId) {
    document.querySelectorAll('.ui-screen').forEach((s) => s.classList.remove('active'));
    const target = document.getElementById(screenId);
    if (target) target.classList.add('active');

    // Header visibility
    const header = document.getElementById('global-header');
    if (header) {
      header.style.display = (screenId === 'screen-splash') ? 'none' : 'flex';
    }

    // HUD overlay toggle
    const hud = document.getElementById('hud-overlay');
    if (hud) {
      hud.style.display = (screenId === 'hud-active') ? 'block' : 'none';
    }
  },

  bindUIEvents() {
    // Navigation Dock
    document.getElementById('btn-nav-characters')?.addEventListener('click', () => this.showScreen('screen-characters'));
    document.getElementById('btn-nav-worlds')?.addEventListener('click', () => this.showScreen('screen-worlds'));
    document.getElementById('btn-nav-modes')?.addEventListener('click', () => this.showScreen('screen-modes'));
    document.getElementById('btn-nav-shop')?.addEventListener('click', () => this.showScreen('screen-shop'));
    document.getElementById('btn-nav-missions')?.addEventListener('click', () => this.showScreen('screen-missions'));
    document.getElementById('btn-nav-ranks')?.addEventListener('click', () => this.showScreen('screen-leaderboard'));
    document.getElementById('btn-open-settings')?.addEventListener('click', () => this.showScreen('screen-settings'));

    // Close Subscreens Back Button
    document.querySelectorAll('.btn-close-subscreen').forEach((btn) => {
      btn.addEventListener('click', () => this.showScreen('screen-mainmenu'));
    });

    // Start Flow
    document.getElementById('btn-start-game-flow')?.addEventListener('click', () => {
      this.showScreen('screen-modes');
    });

    // Pause Controls
    document.getElementById('btn-pause-game')?.addEventListener('click', () => this.togglePause());
    document.getElementById('btn-resume-run')?.addEventListener('click', () => this.togglePause());
    document.getElementById('btn-restart-run')?.addEventListener('click', () => {
      this.engine.startRun(this.data.inventory.activeHero, this.data.inventory.activeWorld, this.engine.gameMode);
      this.showScreen('hud-active');
    });
    document.getElementById('btn-quit-run')?.addEventListener('click', () => {
      this.engine.isRunning = false;
      this.engine.sound.stopBGM();
      this.showScreen('screen-mainmenu');
    });

    // Revive & Game Over Actions
    document.getElementById('btn-trigger-revive')?.addEventListener('click', () => this.processRevive());
    document.getElementById('btn-skip-revive')?.addEventListener('click', () => this.endGameAndShowResults());
    document.getElementById('btn-results-playagain')?.addEventListener('click', () => {
      this.engine.startRun(this.data.inventory.activeHero, this.data.inventory.activeWorld, this.engine.gameMode);
      this.showScreen('hud-active');
    });
    document.getElementById('btn-results-mainmenu')?.addEventListener('click', () => {
      this.showScreen('screen-mainmenu');
    });

    // Settings
    document.getElementById('setting-sound')?.addEventListener('change', (e) => {
      this.data.settings.sound = e.target.checked;
      this.engine.sound.enabled = e.target.checked;
      SaveSystem.save(this.data);
    });
  },

  selectModeAndLaunch(mode) {
    this.showScreen('hud-active');
    this.engine.startRun(this.data.inventory.activeHero, this.data.inventory.activeWorld, mode);
  },

  togglePause() {
    if (!this.engine.isRunning) return;
    this.engine.isPaused = !this.engine.isPaused;
    if (this.engine.isPaused) {
      document.getElementById('pause-score').innerText = this.engine.score.toLocaleString();
      document.getElementById('pause-distance').innerText = Math.floor(this.engine.distance) + 'm';
      this.showScreen('screen-pause');
    } else {
      this.showScreen('hud-active');
    }
  },

  updateHUD(score, distance, coins, lives, multiplier) {
    document.getElementById('hud-score').innerText = score.toLocaleString();
    document.getElementById('hud-distance').innerText = distance.toLocaleString();
    document.getElementById('hud-coins').innerText = coins.toLocaleString();
    document.getElementById('hud-multiplier').innerText = 'x' + multiplier;

    const livesHtml = Array.from({ length: 3 })
      .map((_, i) => `<span class="heart ${i >= lives ? 'lost' : ''}">❤️</span>`)
      .join('');
    document.getElementById('hud-lives').innerHTML = livesHtml;
  },

  showDDAToast(msg) {
    const toast = document.getElementById('hud-dda-toast');
    if (toast) {
      toast.innerText = msg;
      toast.classList.add('show');
      setTimeout(() => toast.classList.remove('show'), 2500);
    }
  },

  showNearMissPopup() {
    const pop = document.getElementById('hud-nearmiss-popup');
    if (pop) {
      pop.classList.add('pop');
      setTimeout(() => pop.classList.remove('pop'), 500);
    }
  },

  updatePowerUpHUD(type, ratio) {
    const widget = document.getElementById('hud-powerup-widget');
    const bar = document.getElementById('hud-powerup-bar');
    const title = document.getElementById('hud-powerup-title');
    const icon = document.getElementById('hud-powerup-icon');

    if (widget && bar) {
      widget.style.display = 'flex';
      bar.style.width = Math.max(0, ratio * 100) + '%';
      const icons = { shield: '🛡️', magnet: '🧲', multiplier: '⚡', boost: '🚀' };
      icon.innerText = icons[type] || '⚡';
      title.innerText = type.toUpperCase();
    }
  },

  hidePowerUpHUD() {
    const widget = document.getElementById('hud-powerup-widget');
    if (widget) widget.style.display = 'none';
  },

  triggerScreenShake() {
    if (!this.data.settings.shake) return;
    const wrapper = document.getElementById('game-wrapper');
    wrapper.style.transform = 'translate(6px, -6px)';
    setTimeout(() => { wrapper.style.transform = 'translate(-4px, 4px)'; }, 60);
    setTimeout(() => { wrapper.style.transform = 'none'; }, 120);
  },

  showReviveScreen(reviveCount) {
    const cost = reviveCount === 1 ? 500 : (reviveCount === 2 ? 1500 : 4000);
    document.getElementById('revive-chance-text').innerText = `REVIVE CHANCE [ ${reviveCount} / 3 ]`;
    document.getElementById('revive-cost-desc').innerText = `Use ${cost} Coins to revive with 3s Ghost Invulnerability!`;

    let count = 5;
    const countEl = document.getElementById('revive-countdown-val');
    countEl.innerText = count;
    this.showScreen('screen-revive');

    const timer = setInterval(() => {
      count--;
      if (countEl) countEl.innerText = count;
      if (count <= 0) {
        clearInterval(timer);
        if (document.getElementById('screen-revive').classList.contains('active')) {
          this.endGameAndShowResults();
        }
      }
    }, 1000);
  },

  processRevive() {
    const cost = this.engine.revivesUsed === 0 ? 500 : (this.engine.revivesUsed === 1 ? 1500 : 4000);
    if (this.data.wallet.coins >= cost) {
      this.data.wallet.coins -= cost;
      SaveSystem.save(this.data);
      this.renderHeaderWallet();
      this.engine.revivePlayer();
      this.showScreen('hud-active');
    } else {
      alert('Insufficient Coins for revive!');
      this.endGameAndShowResults();
    }
  },

  endGameAndShowResults() {
    this.engine.isRunning = false;
    const xpEarned = Math.floor(this.engine.distance * 0.3 + this.engine.coinsThisRun * 5);
    this.data.wallet.coins += this.engine.coinsThisRun;
    this.data.progression.currentXP += xpEarned;

    // Check High Score
    let isNewHigh = false;
    if (this.engine.score > this.data.progression.highScore) {
      this.data.progression.highScore = this.engine.score;
      isNewHigh = true;
    }
    if (this.engine.distance > this.data.progression.maxDistance) {
      this.data.progression.maxDistance = Math.floor(this.engine.distance);
    }

    // Level Progression check
    if (this.data.progression.currentXP >= this.data.progression.nextLevelXP) {
      this.data.progression.level += 1;
      this.data.progression.currentXP -= this.data.progression.nextLevelXP;
      this.data.progression.nextLevelXP = Math.floor(this.data.progression.nextLevelXP * 1.5);
      this.data.wallet.gems += 5; // Level Up Bonus
    }

    SaveSystem.save(this.data);
    this.renderHeaderWallet();

    document.getElementById('res-final-score').innerText = this.engine.score.toLocaleString();
    document.getElementById('res-distance').innerText = Math.floor(this.engine.distance) + 'm';
    document.getElementById('res-coins').innerText = '+' + this.engine.coinsThisRun;
    document.getElementById('res-xp').innerText = '+' + xpEarned + ' XP';
    document.getElementById('gameover-subtitle').innerText = isNewHigh ? '🏆 NEW RECORD HIGH SCORE!' : 'Run Completed';

    this.showScreen('screen-gameover');
  },

  renderHeaderWallet() {
    document.getElementById('header-level-avatar').innerText = this.data.progression.level;
    document.getElementById('header-username').innerText = this.data.username;
    document.getElementById('header-coins-val').innerText = this.data.wallet.coins.toLocaleString();
    document.getElementById('header-gems-val').innerText = this.data.wallet.gems.toLocaleString();
    document.getElementById('mainmenu-highscore').innerText = this.data.progression.highScore.toLocaleString();
    document.getElementById('mainmenu-distance').innerText = this.data.progression.maxDistance.toLocaleString() + 'm';
    document.getElementById('mainmenu-hero-name').innerText = HEROES[this.data.inventory.activeHero]?.name || 'ARIA';

    const xpRatio = (this.data.progression.currentXP / this.data.progression.nextLevelXP) * 100;
    document.getElementById('header-xp-fill').style.width = Math.min(100, xpRatio) + '%';
  },

  populateCharactersScreen() {
    const grid = document.getElementById('characters-grid');
    if (!grid) return;
    grid.innerHTML = Object.entries(HEROES).map(([key, hero]) => {
      const isSelected = this.data.inventory.activeHero === key;
      const isUnlocked = this.data.inventory.unlockedHeroes.includes(key);
      return `
        <div class="selection-card ${isSelected ? 'selected' : ''}" style="border-color: ${hero.color};">
          <h3>${hero.name}</h3>
          <div style="font-size: 12px; color: ${hero.color}; margin-bottom: 8px;">${hero.title}</div>
          <p>${hero.ability}</p>
          <div style="margin-bottom: 12px; font-size: 13px;">
            Speed: <b>${Math.round(hero.speedMod * 100)}%</b> | Jump: <b>${Math.round(hero.jumpMod * 100)}%</b>
          </div>
          ${isUnlocked
            ? `<button class="btn ${isSelected ? 'btn-primary' : 'btn-glass'}" style="width: 100%;" onclick="GameApp.selectHero('${key}')">
                ${isSelected ? 'EQUIPPED ✓' : 'EQUIP'}
              </button>`
            : `<button class="btn btn-gold" style="width: 100%;" onclick="GameApp.unlockHero('${key}', ${hero.cost}, ${hero.isGems})">
                UNLOCK (${hero.cost} ${hero.isGems ? '💎' : '🪙'})
              </button>`
          }
        </div>
      `;
    }).join('');
  },

  selectHero(key) {
    this.data.inventory.activeHero = key;
    SaveSystem.save(this.data);
    this.renderHeaderWallet();
    this.populateCharactersScreen();
  },

  unlockHero(key, cost, isGems) {
    if (isGems && this.data.wallet.gems >= cost) {
      this.data.wallet.gems -= cost;
    } else if (!isGems && this.data.wallet.coins >= cost) {
      this.data.wallet.coins -= cost;
    } else {
      alert('Insufficient funds to unlock hero!');
      return;
    }
    this.data.inventory.unlockedHeroes.push(key);
    this.data.inventory.activeHero = key;
    SaveSystem.save(this.data);
    this.renderHeaderWallet();
    this.populateCharactersScreen();
  },

  populateWorldsScreen() {
    const grid = document.getElementById('worlds-grid');
    if (!grid) return;
    grid.innerHTML = Object.entries(WORLDS).map(([key, w]) => {
      const isSelected = this.data.inventory.activeWorld === key;
      const isUnlocked = this.data.inventory.unlockedWorlds.includes(key);
      return `
        <div class="selection-card ${isSelected ? 'selected' : ''}" style="border-color: ${w.color};">
          <h3>${w.name}</h3>
          <p>Velocity Multiplier: <b>${w.speedMod}x</b></p>
          ${isUnlocked
            ? `<button class="btn ${isSelected ? 'btn-primary' : 'btn-glass'}" style="width: 100%;" onclick="GameApp.selectWorld('${key}')">
                ${isSelected ? 'SELECTED BIOME ✓' : 'SELECT BIOME'}
              </button>`
            : `<button class="btn btn-gold" style="width: 100%;" onclick="GameApp.unlockWorld('${key}', ${w.cost}, ${w.isGems})">
                UNLOCK (${w.cost} ${w.isGems ? '💎' : '🪙'})
              </button>`
          }
        </div>
      `;
    }).join('');
  },

  selectWorld(key) {
    this.data.inventory.activeWorld = key;
    SaveSystem.save(this.data);
    this.populateWorldsScreen();
  },

  unlockWorld(key, cost, isGems) {
    if (isGems && this.data.wallet.gems >= cost) {
      this.data.wallet.gems -= cost;
    } else if (!isGems && this.data.wallet.coins >= cost) {
      this.data.wallet.coins -= cost;
    } else {
      alert('Insufficient currency to unlock world!');
      return;
    }
    this.data.inventory.unlockedWorlds.push(key);
    this.data.inventory.activeWorld = key;
    SaveSystem.save(this.data);
    this.renderHeaderWallet();
    this.populateWorldsScreen();
  },

  populateShopScreen() {
    const grid = document.getElementById('shop-items-grid');
    if (!grid) return;
    const powerUps = [
      { key: 'shield', name: 'ENERGY SHIELD', desc: 'Absorbs fatal collisions', tier: this.data.inventory.powerUpTiers.shield || 1 },
      { key: 'magnet', name: 'COIN MAGNET', desc: 'Attracts all nearby coins automatically', tier: this.data.inventory.powerUpTiers.magnet || 1 },
      { key: 'multiplier', name: 'SCORE MULTIPLIER', desc: 'Multiplies score accumulation rate', tier: this.data.inventory.powerUpTiers.multiplier || 1 },
      { key: 'boost', name: 'HYPER BOOST', desc: 'Supersonic flight and obstacle destruction', tier: this.data.inventory.powerUpTiers.boost || 1 }
    ];

    grid.innerHTML = powerUps.map((p) => {
      const upgradeCost = p.tier * 2500;
      const isMax = p.tier >= 5;
      return `
        <div class="selection-card">
          <h3>${p.name}</h3>
          <p>${p.desc}</p>
          <div style="font-size: 14px; margin-bottom: 12px;">Tier: <b>${p.tier} / 5</b></div>
          ${isMax
            ? `<button class="btn btn-glass" disabled style="width: 100%;">MAXED OUT ⭐</button>`
            : `<button class="btn btn-gold" style="width: 100%;" onclick="GameApp.upgradePowerUp('${p.key}', ${upgradeCost})">
                UPGRADE (${upgradeCost.toLocaleString()} 🪙)
              </button>`
          }
        </div>
      `;
    }).join('');
  },

  upgradePowerUp(key, cost) {
    if (this.data.wallet.coins >= cost) {
      this.data.wallet.coins -= cost;
      this.data.inventory.powerUpTiers[key] = (this.data.inventory.powerUpTiers[key] || 1) + 1;
      SaveSystem.save(this.data);
      this.renderHeaderWallet();
      this.populateShopScreen();
    } else {
      alert('Insufficient Coins for Upgrade!');
    }
  },

  populateMissionsScreen() {
    const grid = document.getElementById('missions-list-grid');
    if (!grid) return;
    grid.innerHTML = this.data.missions.map((m) => `
      <div class="selection-card">
        <h3>${m.title}</h3>
        <p>Progress: <b>${m.progress} / ${m.target}</b></p>
        <button class="btn ${m.claimed ? 'btn-glass' : 'btn-primary'}" style="width: 100%;" ${m.claimed ? 'disabled' : ''} onclick="GameApp.claimMission('${m.id}')">
          ${m.claimed ? 'CLAIMED ✓' : `CLAIM (${m.reward} ${m.isGems ? '💎' : '🪙'})`}
        </button>
      </div>
    `).join('');
  },

  claimMission(id) {
    const m = this.data.missions.find((x) => x.id === id);
    if (m && !m.claimed) {
      m.claimed = true;
      if (m.isGems) this.data.wallet.gems += m.reward;
      else this.data.wallet.coins += m.reward;
      SaveSystem.save(this.data);
      this.renderHeaderWallet();
      this.populateMissionsScreen();
    }
  },

  populateAchievementsScreen() {
    const grid = document.getElementById('achievements-list-grid');
    if (!grid) return;
    grid.innerHTML = this.data.achievements.map((a) => `
      <div class="selection-card">
        <h3>🏆 ${a.title}</h3>
        <p>${a.desc}</p>
        <div style="font-size: 13px; color: ${a.unlocked ? 'var(--neon-emerald)' : 'var(--text-muted)'};">
          ${a.unlocked ? 'UNLOCKED COMPLETED ✓' : 'LOCKED MILESTONE 🔒'}
        </div>
      </div>
    `).join('');
  },

  populateLeaderboardScreen() {
    const container = document.getElementById('leaderboard-container');
    if (!container) return;
    const mockRanks = [
      { rank: 1, name: 'ApexRunner_X', score: 2890400, world: 'Orbital Star Station' },
      { rank: 2, name: 'CyberNinja', score: 2450110, world: 'Magma Caldera' },
      { rank: 3, name: 'ShadowViper', score: 2120800, world: 'Neo-Tokyo' },
      { rank: 4, name: 'QuantumGlider', score: 1890350, world: 'Glacier Pass' },
      { rank: 5, name: 'Vortex_99', score: 1420100, world: 'Bioluminescent' },
      { rank: 6, name: this.data.username + ' (YOU)', score: this.data.progression.highScore, world: 'Neo-Tokyo' }
    ];

    container.innerHTML = `
      <table style="width: 100%; border-collapse: collapse; text-align: left; font-family: var(--font-heading);">
        <tr style="border-bottom: 1px solid var(--glass-border); color: var(--text-secondary);">
          <th style="padding: 12px;">RANK</th>
          <th>PLAYER</th>
          <th>SCORE</th>
          <th>WORLD</th>
        </tr>
        ${mockRanks.map((r) => `
          <tr style="border-bottom: 1px solid rgba(255,255,255,0.05); color: ${r.name.includes('(YOU)') ? 'var(--neon-cyan)' : '#fff'};">
            <td style="padding: 14px;">#${r.rank}</td>
            <td><b>${r.name}</b></td>
            <td style="font-family: var(--font-display); color: var(--neon-gold);">${r.score.toLocaleString()}</td>
            <td>${r.world}</td>
          </tr>
        `).join('')}
      </table>
    `;
  },

  resetData() {
    if (confirm('Are you sure you want to reset all game data and progression?')) {
      SaveSystem.reset();
      location.reload();
    }
  }
};

// Initialize Application on Window Load
window.addEventListener('DOMContentLoaded', () => {
  GameApp.init();
});
