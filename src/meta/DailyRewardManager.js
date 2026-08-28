/**
 * ADVANCED ENDLESS RUNNER — 7-DAY DAILY STREAK & LOGIN REWARD MANAGER
 * Manages 7-day reward calendar, streak multipliers, consecutive claim validation, and day-7 grand chest.
 */

export class DailyRewardManager {
  static CALENDAR = [
    { day: 1, type: 'coins', amount: 500, label: '500 Coins', icon: '🪙' },
    { day: 2, type: 'gems', amount: 10, label: '10 Gems', icon: '💎' },
    { day: 3, type: 'coins_token', coins: 1200, tokens: 1, label: '1,200 Coins + 1 Revive', icon: '❤️' },
    { day: 4, type: 'gems', amount: 20, label: '20 Gems', icon: '💎' },
    { day: 5, type: 'coins_booster', coins: 2500, label: '2,500 Coins + Magnet Boost', icon: '🧲' },
    { day: 6, type: 'gems', amount: 50, label: '50 Gems', icon: '💎' },
    { day: 7, type: 'grand_chest', coins: 5000, gems: 100, skin: 'chrono_glider', label: '👑 MEGA CHEST: 5K Coins + 100 Gems + Skin!', icon: '🎁' }
  ];

  constructor(saveData, economyManager) {
    this.saveData = saveData;
    this.economy = economyManager;
    if (!this.saveData.dailyStreak) {
      this.saveData.dailyStreak = {
        currentStreak: 1,
        lastLoginDate: new Date().toISOString().split('T')[0],
        claimedToday: false,
        history: []
      };
    }
  }

  getStreakMultiplier() {
    // Formula: 1.0 + (streak * 0.1)
    const streak = this.saveData.dailyStreak.currentStreak || 1;
    return Math.min(2.0, 1.0 + (streak * 0.1));
  }

  checkDailyStatus() {
    const today = new Date().toISOString().split('T')[0];
    const streakData = this.saveData.dailyStreak;

    if (streakData.lastLoginDate !== today) {
      // Check if consecutive or broken streak
      const lastDate = new Date(streakData.lastLoginDate);
      const currentDate = new Date(today);
      const diffDays = Math.floor((currentDate - lastDate) / (1000 * 60 * 60 * 24));

      if (diffDays === 1) {
        // Consecutive day
        if (streakData.claimedToday) {
          streakData.currentStreak = (streakData.currentStreak % 7) + 1;
          streakData.claimedToday = false;
        }
      } else if (diffDays > 1) {
        // Streak broken
        streakData.currentStreak = 1;
        streakData.claimedToday = false;
        streakData.history = [];
      }

      streakData.lastLoginDate = today;
    }

    return {
      currentDay: streakData.currentStreak,
      claimedToday: streakData.claimedToday,
      multiplier: this.getStreakMultiplier(),
      calendar: DailyRewardManager.CALENDAR
    };
  }

  claimDailyReward() {
    const status = this.checkDailyStatus();
    if (status.claimedToday) {
      return { success: false, reason: 'ALREADY_CLAIMED_TODAY' };
    }

    const dayReward = DailyRewardManager.CALENDAR.find(r => r.day === status.currentDay);
    if (!dayReward) return { success: false, reason: 'INVALID_DAY' };

    const multiplier = this.getStreakMultiplier();

    if (dayReward.type === 'coins') {
      const awarded = Math.floor(dayReward.amount * multiplier);
      this.economy.addCoins(awarded);
    } else if (dayReward.type === 'gems') {
      this.economy.addGems(dayReward.amount);
    } else if (dayReward.type === 'coins_token') {
      const awarded = Math.floor(dayReward.coins * multiplier);
      this.economy.addCoins(awarded);
      this.saveData.wallet.reviveTokens = (this.saveData.wallet.reviveTokens || 0) + dayReward.tokens;
    } else if (dayReward.type === 'coins_booster') {
      const awarded = Math.floor(dayReward.coins * multiplier);
      this.economy.addCoins(awarded);
    } else if (dayReward.type === 'grand_chest') {
      this.economy.addCoins(Math.floor(dayReward.coins * multiplier));
      this.economy.addGems(dayReward.gems);
      if (!this.saveData.inventory.unlockedHeroes.includes(dayReward.skin)) {
        this.saveData.inventory.unlockedHeroes.push(dayReward.skin);
      }
    }

    this.saveData.dailyStreak.claimedToday = true;
    if (!this.saveData.dailyStreak.history.includes(status.currentDay)) {
      this.saveData.dailyStreak.history.push(status.currentDay);
    }

    return {
      success: true,
      day: status.currentDay,
      reward: dayReward,
      multiplier
    };
  }
}
