/**
 * ADVANCED ENDLESS RUNNER — BIOME REGISTRY
 * Defines environmental themes, shaders, and speed modifiers for all 6 worlds.
 */

import { GameConfig } from '../core/Config.js';

export class BiomeRegistry {
  static getBiome(worldKey) {
    return GameConfig.WORLDS[worldKey] || GameConfig.WORLDS.neotokyo;
  }

  static getAllBiomes() {
    return Object.values(GameConfig.WORLDS);
  }
}
