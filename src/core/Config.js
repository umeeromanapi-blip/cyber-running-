/**
 * ADVANCED ENDLESS RUNNER — CORE CONFIGURATION & CONSTANTS
 * Centralized immutable registry for physics, formulas, biomes, and economy.
 */

export const GameConfig = Object.freeze({
  PHYSICS: {
    FIXED_DELTA: 1 / 60, // 60 Hz fixed simulation step
    LANE_WIDTH: 140,     // Lateral lane offset in 2D perspective
    LANE_SWITCH_TIME: 0.150, // 150ms Hermite interpolation
    JUMP_VELOCITY: 620,  // Initial vertical velocity
    GRAVITY: 1400,       // Vertical gravity acceleration
    SLIDE_DURATION: 0.800, // 800ms slide duration
    FAST_DIVE_VELOCITY: -950, // Airborne dive downward speed
    NEAR_MISS_MARGIN: 0.8, // Lateral distance threshold for near-miss evasion bonus
    BASE_SPEED: 420,     // Initial running speed (units/sec)
    SPEED_ACCELERATION: 2.2, // Acceleration per second
  },

  HEROES: {
    kael: {
      id: 'kael',
      name: 'KAEL',
      title: 'Street Runner',
      speedMod: 1.0,
      jumpMod: 1.0,
      ability: 'Quick Recovery (-20% Stumble)',
      color: '#00f2fe',
      unlocked: true,
      cost: 0,
      isGems: false
    },
    aria: {
      id: 'aria',
      name: 'ARIA',
      title: 'The Cyberblade',
      speedMod: 1.1,
      jumpMod: 1.15,
      ability: 'Double Jump & Air Glide',
      color: '#f72585',
      unlocked: true,
      cost: 10000,
      isGems: false
    },
    vanguard: {
      id: 'vanguard',
      name: 'VANGUARD-9',
      title: 'Heavy Mech',
      speedMod: 0.95,
      jumpMod: 0.9,
      ability: 'Passive Start Energy Shield',
      color: '#ffd166',
      unlocked: true,
      cost: 25000,
      isGems: false
    },
    zephyr: {
      id: 'zephyr',
      name: 'ZEPHYR',
      title: 'Wind Walker',
      speedMod: 1.15,
      jumpMod: 1.1,
      ability: 'Coin Vortex Auto-Magnet',
      color: '#06d6a0',
      unlocked: false,
      cost: 50000,
      isGems: false
    },
    nyx: {
      id: 'nyx',
      name: 'NYX',
      title: 'Void Stalker',
      speedMod: 1.25,
      jumpMod: 1.2,
      ability: 'Phase Shift Invulnerability',
      color: '#7209b7',
      unlocked: false,
      cost: 100,
      isGems: true
    }
  },

  WORLDS: {
    neotokyo: {
      id: 'neotokyo',
      name: 'Neo-Tokyo Cyber City',
      color: '#00f2fe',
      bgGrad: ['#091124', '#040711'],
      gridColor: '#00f2fe',
      weather: 'neon_rain',
      speedMod: 1.0,
      unlocked: true,
      cost: 0,
      isGems: false
    },
    forest: {
      id: 'forest',
      name: 'Bioluminescent Forest',
      color: '#06d6a0',
      bgGrad: ['#0b231a', '#030c08'],
      gridColor: '#06d6a0',
      weather: 'spores',
      speedMod: 1.05,
      unlocked: true,
      cost: 5000,
      isGems: false
    },
    desert: {
      id: 'desert',
      name: 'Sunken Dune Ruins',
      color: '#f4a261',
      bgGrad: ['#28180e', '#0f0804'],
      gridColor: '#f4a261',
      weather: 'sandstorm',
      speedMod: 1.10,
      unlocked: true,
      cost: 15000,
      isGems: false
    },
    glacier: {
      id: 'glacier',
      name: 'Sub-Zero Glacier Pass',
      color: '#caf0f8',
      bgGrad: ['#0f2233', '#060e17'],
      gridColor: '#48cae4',
      weather: 'blizzard',
      speedMod: 1.15,
      unlocked: false,
      cost: 30000,
      isGems: false
    },
    volcano: {
      id: 'volcano',
      name: 'Magma Obsidian Caldera',
      color: '#ff3366',
      bgGrad: ['#2b080c', '#0f0204'],
      gridColor: '#ff5400',
      weather: 'embers',
      speedMod: 1.20,
      unlocked: false,
      cost: 50000,
      isGems: false
    },
    space: {
      id: 'space',
      name: 'Orbital Star Station',
      color: '#9d4edd',
      bgGrad: ['#120824', '#05020c'],
      gridColor: '#7209b7',
      weather: 'starfield',
      speedMod: 1.25,
      unlocked: false,
      cost: 50,
      isGems: true
    }
  },

  POWERUPS: {
    shield: { id: 'shield', name: 'ENERGY SHIELD', icon: '🛡️', duration: 15, color: '#06d6a0' },
    magnet: { id: 'magnet', name: 'COIN MAGNET', icon: '🧲', duration: 12, color: '#00f2fe' },
    multiplier: { id: 'multiplier', name: 'SCORE MULTIPLIER', icon: '⚡', duration: 12, color: '#ffd166' },
    boost: { id: 'boost', name: 'HYPER BOOST', icon: '🚀', duration: 8, color: '#f72585' },
    chrono: { id: 'chrono', name: 'CHRONO WARP', icon: '⏳', duration: 10, color: '#9d4edd' }
  },

  ECONOMY: {
    REVIVE_COSTS: [500, 1500, 4000],
    MAX_REVIVES_PER_RUN: 3,
    COIN_SCORE_VALUE: 10,
    NEAR_MISS_SCORE_VALUE: 50
  }
});
