/**
 * ADVANCED ENDLESS RUNNER — PHASE 2 AUTOMATED TEST SUITE
 * Tests Anti-Cheat HMAC verification, Ghost Replays, Gacha Loot Crates, Chrono Warp, and Weather Layers.
 */

import { AntiCheatEngine } from '../src/network/AntiCheat.js';
import { ReplayRecorder } from '../src/core/ReplayRecorder.js';
import { LootCrateManager } from '../src/meta/LootCrateManager.js';
import { EconomyManager } from '../src/meta/EconomyManager.js';
import { BiomeRegistry } from '../src/world/BiomeRegistry.js';
import { GameConfig } from '../src/core/Config.js';

export function registerPhase2Tests(runner) {
  // =========================================================================
  // 1. CRYPTOGRAPHIC ANTI-CHEAT & HMAC-SHA256 VERIFICATION
  // =========================================================================
  runner.test('PHASE-2-SEC', 'HMAC-SHA256 Run Signature Generation & Validation', (t) => {
    const antiCheat = new AntiCheatEngine('TEST_SECRET_KEY');
    // Realistic physical run parameters: Distance 4000m, Coins 200, Score 45000
    const validRun = { runId: 'run_123', score: 45000, distance: 4000, coins: 200, seed: 948172 };

    const signature = antiCheat.generateSignature(validRun);
    t.assert(typeof signature === 'string' && signature.length === 64, 'SHA-256 hash must be 64 hexadecimal characters');

    const result = antiCheat.verifyRun(validRun, signature);
    t.assert(result.valid, 'Legitimate run signature successfully verified');

    // Tampered Score Attack Simulation
    const tamperedRun = { ...validRun, score: 99999999 };
    const tamperedResult = antiCheat.verifyRun(tamperedRun, signature);
    t.assert(!tamperedResult.valid, 'Tampered score rejected due to signature mismatch');
  });

  runner.test('PHASE-2-SEC', 'Physical Kinematic Invariant Score Violation Rejection', (t) => {
    const antiCheat = new AntiCheatEngine('TEST_SECRET_KEY');
    // Attempting impossible score for a 100m run
    const impossibleRun = { runId: 'run_cheat', score: 5000000, distance: 100, coins: 5, seed: 1234 };
    const signature = antiCheat.generateSignature(impossibleRun);

    const result = antiCheat.verifyRun(impossibleRun, signature);
    t.assert(!result.valid && result.reason === 'KINEMATIC_SCORE_OVERFLOW', 'Kinematically impossible run score rejected');
  });

  // =========================================================================
  // 2. REPLAY RECORDER & GHOST RUNNER INTERPOLATION
  // =========================================================================
  runner.test('PHASE-2-REPLAY', 'Frame-Accurate Replay Recording & Ghost Playback', (t) => {
    const replay = new ReplayRecorder();
    replay.startRecording();

    replay.recordFrame(100, 0, 0, false, false);
    replay.recordFrame(250, -140, 50, true, false);
    replay.recordFrame(500, 140, 0, false, true);

    const frames = replay.stopRecording();
    t.assertEqual(frames.length, 3, 'Recorded exactly 3 frames');

    replay.loadGhost(frames);
    const ghostAt300m = replay.getGhostPositionAtDistance(300);
    t.assert(ghostAt300m !== null, 'Ghost position retrieved');
    t.assertEqual(ghostAt300m.d, 500, 'Ghost interpolates to nearest distance frame');
  });

  // =========================================================================
  // 3. MYSTERY LOOT CRATE & GACHA PROBABILITY ENGINE
  // =========================================================================
  runner.test('PHASE-2-GACHA', 'Mystery Loot Crate Drop Table & Transaction Execution', (t) => {
    const mockSave = { wallet: { coins: 5000, gems: 20 } };
    const economy = new EconomyManager(mockSave);

    const outcome = LootCrateManager.openCrate(economy);
    t.assert(outcome.success, 'Crate opened successfully with sufficient coins');
    const expectedCoins = 5000 - LootCrateManager.CRATE_COST_COINS + (outcome.drop.reward.coins || 0);
    t.assertEqual(mockSave.wallet.coins, expectedCoins, 'Exact crate cost deducted and reward credited');
    t.assert(outcome.drop !== undefined, 'Loot drop received from weighted drop table');
    t.assert(['Common', 'Rare', 'Epic', 'Legendary', 'Mythic'].includes(outcome.drop.rarity), 'Valid rarity tier received');
  });

  // =========================================================================
  // 4. CHRONO WARP (TIME DILATION) POWER-UP CONFIGURATION
  // =========================================================================
  runner.test('PHASE-2-POWERUP', 'Chrono Warp Power-Up Integrity & Properties', (t) => {
    const chrono = GameConfig.POWERUPS.chrono;
    t.assert(chrono !== undefined, 'Chrono Warp defined in Power-Up Registry');
    t.assertEqual(chrono.id, 'chrono', 'Chrono Warp id is correct');
    t.assertEqual(chrono.duration, 10, 'Base duration is 10 seconds');
  });

  // =========================================================================
  // 5. DYNAMIC ATMOSPHERIC BIOME WEATHERS
  // =========================================================================
  runner.test('PHASE-2-BIOMES', '6 Biome Weather Association Integrity', (t) => {
    const biomes = BiomeRegistry.getAllBiomes();
    t.assertEqual(biomes.length, 6, 'All 6 Biomes registered');

    const weatherTypes = biomes.map((b) => b.weather);
    t.assert(weatherTypes.includes('neon_rain'), 'Neo-Tokyo has neon rain weather');
    t.assert(weatherTypes.includes('spores'), 'Forest has spores weather');
    t.assert(weatherTypes.includes('sandstorm'), 'Desert has sandstorm weather');
    t.assert(weatherTypes.includes('blizzard'), 'Glacier has blizzard weather');
    t.assert(weatherTypes.includes('embers'), 'Volcano has embers weather');
    t.assert(weatherTypes.includes('starfield'), 'Space has starfield weather');
  });
}
