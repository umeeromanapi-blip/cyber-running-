/**
 * ADVANCED ENDLESS RUNNER — 30-TIER CYBER BATTLE PASS MANAGER
 * Manages Free & Cyber-Elite seasonal reward tracks, tier unlocks, and reward claim states.
 */

export class BattlePassManager {
  static XP_PER_TIER = 500;
  static MAX_TIERS = 30;
  static PREMIUM_UPGRADE_COST_GEMS = 150;

  static TIER_REWARDS = [
    { tier: 1, free: { type: 'coins', amount: 1000, label: '1,000 Coins' }, premium: { type: 'gems', amount: 20, label: '20 Gems' } },
    { tier: 2, free: { type: 'tokens', amount: 1, label: '1 Revive Token' }, premium: { type: 'coins', amount: 5000, label: '5,000 Coins' } },
    { tier: 3, free: { type: 'coins', amount: 2500, label: '2,500 Coins' }, premium: { type: 'booster', name: 'Magnet Aura x3', label: 'Magnet Boost x3' } },
    { tier: 4, free: { type: 'gems', amount: 5, label: '5 Gems' }, premium: { type: 'coins', amount: 7500, label: '7,500 Coins' } },
    { tier: 5, free: { type: 'crate', name: 'Rare Crate', label: 'Rare Loot Crate' }, premium: { type: 'skin', name: 'kael_neon', label: 'Neon Kael Skin' } },
    { tier: 6, free: { type: 'coins', amount: 3000, label: '3,000 Coins' }, premium: { type: 'gems', amount: 40, label: '40 Gems' } },
    { tier: 7, free: { type: 'tokens', amount: 2, label: '2 Revive Tokens' }, premium: { type: 'coins', amount: 10000, label: '10,000 Coins' } },
    { tier: 8, free: { type: 'coins', amount: 4000, label: '4,000 Coins' }, premium: { type: 'booster', name: 'Shield Charge x3', label: 'Shield Boost x3' } },
    { tier: 9, free: { type: 'gems', amount: 10, label: '10 Gems' }, premium: { type: 'coins', amount: 12000, label: '12,000 Coins' } },
    { tier: 10, free: { type: 'crate', name: 'Epic Crate', label: 'Epic Loot Crate' }, premium: { type: 'trail', name: 'plasma_trail', label: 'Plasma Jet Trail' } },
    { tier: 11, free: { type: 'coins', amount: 5000, label: '5,000 Coins' }, premium: { type: 'gems', amount: 60, label: '60 Gems' } },
    { tier: 12, free: { type: 'tokens', amount: 3, label: '3 Revive Tokens' }, premium: { type: 'coins', amount: 15000, label: '15,000 Coins' } },
    { tier: 13, free: { type: 'coins', amount: 6000, label: '6,000 Coins' }, premium: { type: 'booster', name: 'Chrono Warp x3', label: 'Chrono Boost x3' } },
    { tier: 14, free: { type: 'gems', amount: 15, label: '15 Gems' }, premium: { type: 'coins', amount: 18000, label: '18,000 Coins' } },
    { tier: 15, free: { type: 'skin', name: 'vanguard_gold', label: 'Golden Vanguard' }, premium: { type: 'crate', name: 'Mythic Crate', label: 'Mythic Loot Crate' } },
    { tier: 16, free: { type: 'coins', amount: 7000, label: '7,000 Coins' }, premium: { type: 'gems', amount: 80, label: '80 Gems' } },
    { tier: 17, free: { type: 'tokens', amount: 4, label: '4 Revive Tokens' }, premium: { type: 'coins', amount: 20000, label: '20,000 Coins' } },
    { tier: 18, free: { type: 'coins', amount: 8000, label: '8,000 Coins' }, premium: { type: 'booster', name: '2x Multiplier x5', label: 'Multiplier x5' } },
    { tier: 19, free: { type: 'gems', amount: 20, label: '20 Gems' }, premium: { type: 'coins', amount: 25000, label: '25,000 Coins' } },
    { tier: 20, free: { type: 'crate', name: 'Legendary Crate', label: 'Legendary Crate' }, premium: { type: 'skin', name: 'aria_cyberpunk', label: 'Cyberpunk Aria' } },
    { tier: 21, free: { type: 'coins', amount: 9000, label: '9,000 Coins' }, premium: { type: 'gems', amount: 100, label: '100 Gems' } },
    { tier: 22, free: { type: 'tokens', amount: 5, label: '5 Revive Tokens' }, premium: { type: 'coins', amount: 30000, label: '30,000 Coins' } },
    { tier: 23, free: { type: 'coins', amount: 10000, label: '10,000 Coins' }, premium: { type: 'booster', name: 'Hyper Boost x5', label: 'Hyper Boost x5' } },
    { tier: 24, free: { type: 'gems', amount: 25, label: '25 Gems' }, premium: { type: 'coins', amount: 35000, label: '35,000 Coins' } },
    { tier: 25, free: { type: 'crate', name: 'Epic Crate', label: 'Epic Loot Crate' }, premium: { type: 'trail', name: 'neon_lightning', label: 'Neon Lightning Trail' } },
    { tier: 26, free: { type: 'coins', amount: 12000, label: '12,000 Coins' }, premium: { type: 'gems', amount: 120, label: '120 Gems' } },
    { tier: 27, free: { type: 'tokens', amount: 6, label: '6 Revive Tokens' }, premium: { type: 'coins', amount: 40000, label: '40,000 Coins' } },
    { tier: 28, free: { type: 'coins', amount: 15000, label: '15,000 Coins' }, premium: { type: 'gems', amount: 150, label: '150 Gems' } },
    { tier: 29, free: { type: 'gems', amount: 50, label: '50 Gems' }, premium: { type: 'coins', amount: 50000, label: '50,000 Coins' } },
    { tier: 30, free: { type: 'crate', name: 'Mythic Crate', label: 'Mythic Crate' }, premium: { type: 'skin', name: 'apex_nyx_legend', label: '👑 APEX NYX LEGEND' } }
  ];

  constructor(saveData, economyManager) {
    this.saveData = saveData;
    this.economy = economyManager;
    if (!this.saveData.battlePass) {
      this.saveData.battlePass = {
        season: 1,
        tier: 1,
        tierXP: 0,
        isPremium: false,
        claimedFreeTiers: [],
        claimedPremiumTiers: []
      };
    }
  }

  getPassState() {
    return this.saveData.battlePass;
  }

  addBattlePassXP(xpAmount) {
    const pass = this.saveData.battlePass;
    if (pass.tier >= BattlePassManager.MAX_TIERS) return { tierUp: false, currentTier: pass.tier };

    pass.tierXP += xpAmount;
    let tierUp = false;

    while (pass.tierXP >= BattlePassManager.XP_PER_TIER && pass.tier < BattlePassManager.MAX_TIERS) {
      pass.tierXP -= BattlePassManager.XP_PER_TIER;
      pass.tier++;
      tierUp = true;
    }

    if (pass.tier >= BattlePassManager.MAX_TIERS) {
      pass.tierXP = BattlePassManager.XP_PER_TIER;
    }

    return { tierUp, currentTier: pass.tier, currentXP: pass.tierXP };
  }

  upgradeToPremium() {
    const pass = this.saveData.battlePass;
    if (pass.isPremium) return { success: false, reason: 'ALREADY_PREMIUM' };

    if (!this.economy.deductGems(BattlePassManager.PREMIUM_UPGRADE_COST_GEMS)) {
      return { success: false, reason: 'INSUFFICIENT_GEMS' };
    }

    pass.isPremium = true;
    return { success: true };
  }

  claimTierReward(tierNum, isPremiumTrack) {
    const pass = this.saveData.battlePass;
    if (tierNum > pass.tier) return { success: false, reason: 'TIER_LOCKED' };

    const claimedList = isPremiumTrack ? pass.claimedPremiumTiers : pass.claimedFreeTiers;
    if (claimedList.includes(tierNum)) {
      return { success: false, reason: 'ALREADY_CLAIMED' };
    }

    if (isPremiumTrack && !pass.isPremium) {
      return { success: false, reason: 'PREMIUM_REQUIRED' };
    }

    const tierDef = BattlePassManager.TIER_REWARDS.find(t => t.tier === tierNum);
    if (!tierDef) return { success: false, reason: 'INVALID_TIER' };

    const reward = isPremiumTrack ? tierDef.premium : tierDef.free;

    // Credit reward to player
    if (reward.type === 'coins') {
      this.economy.addCoins(reward.amount);
    } else if (reward.type === 'gems') {
      this.economy.addGems(reward.amount);
    } else if (reward.type === 'tokens') {
      this.saveData.wallet.reviveTokens = (this.saveData.wallet.reviveTokens || 0) + reward.amount;
    } else if (reward.type === 'skin') {
      if (!this.saveData.inventory.unlockedHeroes.includes(reward.name)) {
        this.saveData.inventory.unlockedHeroes.push(reward.name);
      }
    }

    claimedList.push(tierNum);
    return { success: true, reward };
  }
}
