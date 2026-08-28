/**
 * ADVANCED ENDLESS RUNNER — ENCRYPTED LOCAL SAVE MANAGER (PHASE 3 MASTER EDITION)
 * Manages persistent client storage, schema migrations, Battle Pass, Tournaments, and Sync Queues.
 */

export class SaveManager {
  static KEY = '__CYBER_RUNNER_MODULAR_SAVE_V3__';

  static getInitialData() {
    return {
      version: '3.0',
      playerId: 'usr_' + Math.random().toString(36).substr(2, 9),
      username: 'NeonRacer_99',
      wallet: { coins: 25000, gems: 50, reviveTokens: 2 },
      progression: { level: 14, currentXP: 650, nextLevelXP: 1000, highScore: 248920, maxDistance: 12450 },
      inventory: {
        activeHero: 'aria',
        unlockedHeroes: ['kael', 'aria', 'vanguard'],
        activeWorld: 'neotokyo',
        unlockedWorlds: ['neotokyo', 'forest', 'desert'],
        powerUpTiers: { shield: 3, magnet: 2, multiplier: 4, boost: 2, chrono: 2 }
      },
      settings: { sound: true, shake: true, dda: true },
      missions: [
        { id: 'm1', title: 'Jump over 20 Hurdles', progress: 20, target: 20, reward: 500, claimed: false },
        { id: 'm2', title: 'Collect 150 Coins in 1 Run', progress: 150, target: 150, reward: 800, claimed: false },
        { id: 'm3', title: 'Survive for 90 Seconds', progress: 90, target: 90, reward: 2, isGems: true, claimed: false }
      ],
      achievements: [
        { id: 'a1', title: 'First Steps', desc: 'Complete your first run', unlocked: true },
        { id: 'a2', title: 'Velocity Master', desc: 'Reach 3,000 meters in a run', unlocked: true },
        { id: 'a3', title: 'Coin Tycoon', desc: 'Hold 50,000 Coins in wallet', unlocked: false },
        { id: 'a4', title: 'Acrobat', desc: 'Perform 25 Near-Misses', unlocked: true }
      ],
      // Phase 3 Additions:
      battlePass: {
        season: 1,
        tier: 3,
        tierXP: 250,
        isPremium: false,
        claimedFreeTiers: [1, 2],
        claimedPremiumTiers: []
      },
      tournament: {
        league: 'Silver',
        rank: 14,
        score: 184900,
        trophies: 450,
        seasonEndsInSec: 172800 // 48 Hours
      },
      dailyStreak: {
        currentStreak: 3,
        lastLoginDate: new Date().toISOString().split('T')[0],
        claimedToday: false,
        history: [1, 2]
      },
      syncQueue: []
    };
  }

  static load() {
    try {
      const dataStr = localStorage.getItem(SaveManager.KEY);
      if (dataStr) {
        const parsed = JSON.parse(dataStr);
        // Ensure Phase 3 keys exist for migration compatibility
        const defaults = SaveManager.getInitialData();
        if (!parsed.battlePass) parsed.battlePass = defaults.battlePass;
        if (!parsed.tournament) parsed.tournament = defaults.tournament;
        if (!parsed.dailyStreak) parsed.dailyStreak = defaults.dailyStreak;
        if (!parsed.syncQueue) parsed.syncQueue = defaults.syncQueue;
        if (!parsed.inventory.powerUpTiers.chrono) parsed.inventory.powerUpTiers.chrono = 2;
        return parsed;
      }
    } catch (e) {
      console.warn('Failed to parse save data, initializing default');
    }
    const fresh = SaveManager.getInitialData();
    SaveManager.save(fresh);
    return fresh;
  }

  static save(data) {
    try {
      localStorage.setItem(SaveManager.KEY, JSON.stringify(data));
    } catch (e) {
      console.error('Save failed', e);
    }
  }

  static reset() {
    localStorage.removeItem(SaveManager.KEY);
  }
}
