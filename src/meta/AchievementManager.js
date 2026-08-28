/**
 * ADVANCED ENDLESS RUNNER — ACHIEVEMENT MANAGER (EPIC 6)
 * 20+ achievements across distance, score, economy, and social categories.
 * Event-driven unlock system with economy reward integration.
 */

export class AchievementManager {

  static ACHIEVEMENTS = [
    // ── Distance Milestones ──────────────────────────────────────────────────
    { id: 'ACH_DIST_01', category: 'distance', icon: '🏃', title: 'First Steps',       desc: 'Run 500m in a single run',             target: 500,    type: 'maxDistance',  reward: { coins: 500,   gems: 0  } },
    { id: 'ACH_DIST_02', category: 'distance', icon: '🚀', title: 'Speed Demon',        desc: 'Run 2,500m in a single run',           target: 2500,   type: 'maxDistance',  reward: { coins: 1500,  gems: 5  } },
    { id: 'ACH_DIST_03', category: 'distance', icon: '🌌', title: 'Cosmic Voyager',     desc: 'Run 10,000m in a single run',          target: 10000,  type: 'maxDistance',  reward: { coins: 5000,  gems: 20 } },
    { id: 'ACH_DIST_04', category: 'distance', icon: '👑', title: 'Apex Runner',        desc: 'Run 50,000m in a single run',          target: 50000,  type: 'maxDistance',  reward: { coins: 25000, gems: 100} },

    // ── Score Milestones ─────────────────────────────────────────────────────
    { id: 'ACH_SCR_01',  category: 'score',    icon: '⭐', title: 'Rookie',             desc: 'Achieve a score of 10,000',            target: 10000,  type: 'highScore',    reward: { coins: 750,   gems: 0  } },
    { id: 'ACH_SCR_02',  category: 'score',    icon: '💫', title: 'High Flyer',         desc: 'Achieve a score of 100,000',           target: 100000, type: 'highScore',    reward: { coins: 3000,  gems: 10 } },
    { id: 'ACH_SCR_03',  category: 'score',    icon: '🔥', title: 'Score Titan',        desc: 'Achieve a score of 500,000',           target: 500000, type: 'highScore',    reward: { coins: 10000, gems: 50 } },
    { id: 'ACH_SCR_04',  category: 'score',    icon: '💎', title: 'Legendary Score',    desc: 'Achieve a score of 1,000,000',         target: 1000000,type: 'highScore',    reward: { coins: 50000, gems: 200} },

    // ── Economy Milestones ───────────────────────────────────────────────────
    { id: 'ACH_ECO_01',  category: 'economy',  icon: '🪙', title: 'Coin Collector',     desc: 'Accumulate 10,000 total coins earned', target: 10000,  type: 'totalCoins',   reward: { coins: 1000,  gems: 5  } },
    { id: 'ACH_ECO_02',  category: 'economy',  icon: '💰', title: 'Coin Hoarder',       desc: 'Accumulate 100,000 total coins',       target: 100000, type: 'totalCoins',   reward: { coins: 5000,  gems: 15 } },
    { id: 'ACH_ECO_03',  category: 'economy',  icon: '🏦', title: 'Crypto Whale',       desc: 'Accumulate 1,000,000 total coins',     target: 1000000,type: 'totalCoins',   reward: { coins: 25000, gems: 75 } },

    // ── Gameplay Milestones ──────────────────────────────────────────────────
    { id: 'ACH_GAM_01',  category: 'gameplay', icon: '🎯', title: 'Near Miss Pro',      desc: 'Dodge 50 near-miss hazards total',     target: 50,     type: 'totalNearMiss',reward: { coins: 2000,  gems: 10 } },
    { id: 'ACH_GAM_02',  category: 'gameplay', icon: '🧲', title: 'Coin Magnet',        desc: 'Collect 500 coins in a single run',    target: 500,    type: 'coinsPerRun',  reward: { coins: 2500,  gems: 0  } },
    { id: 'ACH_GAM_03',  category: 'gameplay', icon: '🛡️', title: 'Untouchable',        desc: 'Complete a run with zero hits',        target: 1,      type: 'perfectRuns',  reward: { coins: 3000,  gems: 20 } },
    { id: 'ACH_GAM_04',  category: 'gameplay', icon: '⚡', title: 'Hyper Survivor',     desc: 'Survive 60s with Hyper Boost active',  target: 60,     type: 'boostSeconds', reward: { coins: 4000,  gems: 15 } },

    // ── Progression Milestones ───────────────────────────────────────────────
    { id: 'ACH_PRG_01',  category: 'progress', icon: '📈', title: 'Level 10',           desc: 'Reach Player Level 10',                target: 10,     type: 'playerLevel',  reward: { coins: 5000,  gems: 25 } },
    { id: 'ACH_PRG_02',  category: 'progress', icon: '🏆', title: 'Level 25',           desc: 'Reach Player Level 25',                target: 25,     type: 'playerLevel',  reward: { coins: 15000, gems: 75 } },
    { id: 'ACH_PRG_03',  category: 'progress', icon: '🌟', title: 'Max Upgrade',        desc: 'Upgrade any Power-Up to MAX (Tier 5)', target: 5,      type: 'maxPowerUp',   reward: { coins: 8000,  gems: 30 } },

    // ── Social / Meta Milestones ─────────────────────────────────────────────
    { id: 'ACH_SOC_01',  category: 'social',   icon: '🎁', title: 'Crate Opener',       desc: 'Open 5 Loot Crates total',             target: 5,      type: 'cratesOpened', reward: { coins: 2000,  gems: 10 } },
    { id: 'ACH_SOC_02',  category: 'social',   icon: '🔥', title: 'Daily Streak x7',    desc: 'Log in 7 consecutive days',            target: 7,      type: 'loginStreak',  reward: { coins: 7000,  gems: 30 } },
  ];

  constructor(saveData, economyManager) {
    this.saveData = saveData;
    this.economy  = economyManager;

    // Initialize achievement state if not present
    if (!this.saveData.achievements) {
      this.saveData.achievements = {
        unlocked : [],   // achievement IDs that are unlocked (condition met)
        claimed  : [],   // achievement IDs that have been claimed (reward taken)
        stats    : {     // cumulative stats tracked for achievement progress
          maxDistance   : 0,
          highScore     : 0,
          totalCoins    : 0,
          totalNearMiss : 0,
          coinsPerRun   : 0,
          perfectRuns   : 0,
          boostSeconds  : 0,
          playerLevel   : 1,
          maxPowerUp    : 1,
          cratesOpened  : 0,
          loginStreak   : 0,
        }
      };
    }
  }

  /** Returns all achievement definitions with current progress & status */
  getAllWithStatus() {
    const stats   = this.saveData.achievements.stats;
    const unlocked = this.saveData.achievements.unlocked;
    const claimed  = this.saveData.achievements.claimed;

    return AchievementManager.ACHIEVEMENTS.map(ach => {
      const progress  = Math.min(stats[ach.type] || 0, ach.target);
      const isUnlocked = unlocked.includes(ach.id);
      const isClaimed  = claimed.includes(ach.id);
      return { ...ach, progress, isUnlocked, isClaimed };
    });
  }

  /**
   * Update a stat and automatically unlock matching achievements.
   * @param {string} statKey - e.g. 'maxDistance', 'highScore'
   * @param {number} value   - New absolute value (for max-type) or increment amount
   * @param {boolean} isIncrement - If true, add value to existing stat
   * @returns {Array} Newly unlocked achievement IDs
   */
  updateStat(statKey, value, isIncrement = false) {
    const stats = this.saveData.achievements.stats;

    if (isIncrement) {
      stats[statKey] = (stats[statKey] || 0) + value;
    } else {
      // For max-type stats keep the highest value
      stats[statKey] = Math.max(stats[statKey] || 0, value);
    }

    return this._checkUnlocks();
  }

  /** Evaluate all achievements and unlock newly met ones */
  _checkUnlocks() {
    const stats    = this.saveData.achievements.stats;
    const unlocked = this.saveData.achievements.unlocked;
    const newlyUnlocked = [];

    for (const ach of AchievementManager.ACHIEVEMENTS) {
      if (!unlocked.includes(ach.id)) {
        const progress = stats[ach.type] || 0;
        if (progress >= ach.target) {
          unlocked.push(ach.id);
          newlyUnlocked.push(ach.id);
        }
      }
    }

    return newlyUnlocked;
  }

  /**
   * Claim reward for an unlocked, unclaimed achievement.
   * @returns {{ success: boolean, reason?: string, reward?: object }}
   */
  claimReward(achId) {
    const { unlocked, claimed } = this.saveData.achievements;

    if (!unlocked.includes(achId)) {
      return { success: false, reason: 'NOT_UNLOCKED' };
    }
    if (claimed.includes(achId)) {
      return { success: false, reason: 'ALREADY_CLAIMED' };
    }

    const ach = AchievementManager.ACHIEVEMENTS.find(a => a.id === achId);
    if (!ach) return { success: false, reason: 'INVALID_ID' };

    if (ach.reward.coins > 0) this.economy.addCoins(ach.reward.coins);
    if (ach.reward.gems  > 0) this.economy.addGems(ach.reward.gems);

    claimed.push(achId);
    return { success: true, reward: ach.reward };
  }

  /** Count unlocked achievements */
  getUnlockedCount() {
    return this.saveData.achievements.unlocked.length;
  }

  /** Called after each run to update relevant stats */
  processRunResult({ distance, score, coinsEarned, nearMisses, isNoDamage, level }) {
    const newlyUnlocked = [];

    newlyUnlocked.push(...this.updateStat('maxDistance',   distance,    false));
    newlyUnlocked.push(...this.updateStat('highScore',     score,       false));
    newlyUnlocked.push(...this.updateStat('totalCoins',    coinsEarned, true));
    newlyUnlocked.push(...this.updateStat('totalNearMiss', nearMisses,  true));
    newlyUnlocked.push(...this.updateStat('coinsPerRun',   coinsEarned, false));
    newlyUnlocked.push(...this.updateStat('playerLevel',   level,       false));

    if (isNoDamage) {
      newlyUnlocked.push(...this.updateStat('perfectRuns', 1, true));
    }

    return newlyUnlocked;
  }
}
