/**
 * ADVANCED ENDLESS RUNNER — MYSTERY LOOT CRATE & GACHA MANAGER
 * Handles weighted drop rate probabilities, reward unboxing, and transaction validation.
 */

export class LootCrateManager {
  static CRATE_COST_COINS = 1500;
  static CRATE_COST_GEMS = 5;

  static DROP_TABLE = [
    { type: 'COINS_SMALL', weight: 40, name: '1,000 Cyber Coins', reward: { coins: 1000 }, rarity: 'Common', color: '#94a3b8' },
    { type: 'COINS_MEDIUM', weight: 25, name: '3,500 Cyber Coins', reward: { coins: 3500 }, rarity: 'Rare', color: '#00f2fe' },
    { type: 'GEMS_PACK', weight: 15, name: '10 Quantum Gems', reward: { gems: 10 }, rarity: 'Epic', color: '#f72585' },
    { type: 'BOOSTER_SHIELD', weight: 12, name: 'Energy Shield Max Booster', reward: { powerUpBoost: 'shield' }, rarity: 'Rare', color: '#06d6a0' },
    { type: 'LEGENDARY_GEMS', weight: 6, name: '50 Quantum Gems Vault', reward: { gems: 50 }, rarity: 'Legendary', color: '#ffd166' },
    { type: 'JACKPOT_COINS', weight: 2, name: '25,000 Mega Jackpot', reward: { coins: 25000 }, rarity: 'Mythic', color: '#7209b7' }
  ];

  static openCrate(economyManager) {
    // Check if player has sufficient currency (Prefer coins, fallback to gems)
    let paidWith = null;
    if (economyManager.deductCoins(LootCrateManager.CRATE_COST_COINS)) {
      paidWith = 'COINS';
    } else if (economyManager.deductGems(LootCrateManager.CRATE_COST_GEMS)) {
      paidWith = 'GEMS';
    } else {
      return { success: false, reason: 'INSUFFICIENT_FUNDS' };
    }

    // Weighted Random Roll
    const totalWeight = LootCrateManager.DROP_TABLE.reduce((sum, item) => sum + item.weight, 0);
    let roll = Math.random() * totalWeight;
    let selectedDrop = LootCrateManager.DROP_TABLE[0];

    for (const item of LootCrateManager.DROP_TABLE) {
      if (roll < item.weight) {
        selectedDrop = item;
        break;
      }
      roll -= item.weight;
    }

    // Apply Reward
    if (selectedDrop.reward.coins) {
      economyManager.addCoins(selectedDrop.reward.coins);
    }
    if (selectedDrop.reward.gems) {
      economyManager.addGems(selectedDrop.reward.gems);
    }

    return {
      success: true,
      paidWith,
      drop: selectedDrop
    };
  }
}
