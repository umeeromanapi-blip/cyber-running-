/**
 * ADVANCED ENDLESS RUNNER — ECONOMY & WALLET MANAGER
 * Manages dual-currency balances (Coins & Gems), upgrades, and transactions.
 */

import { EventBus, GameEvents } from '../core/EventBus.js';

export class EconomyManager {
  constructor(saveData) {
    this.saveData = saveData;
  }

  getWallet() {
    return this.saveData.wallet;
  }

  addCoins(amount) {
    this.saveData.wallet.coins += Math.max(0, amount);
    EventBus.emit(GameEvents.WALLET_UPDATE, this.saveData.wallet);
  }

  deductCoins(amount) {
    if (this.saveData.wallet.coins >= amount) {
      this.saveData.wallet.coins -= amount;
      EventBus.emit(GameEvents.WALLET_UPDATE, this.saveData.wallet);
      return true;
    }
    return false;
  }

  addGems(amount) {
    this.saveData.wallet.gems += Math.max(0, amount);
    EventBus.emit(GameEvents.WALLET_UPDATE, this.saveData.wallet);
  }

  deductGems(amount) {
    if (this.saveData.wallet.gems >= amount) {
      this.saveData.wallet.gems -= amount;
      EventBus.emit(GameEvents.WALLET_UPDATE, this.saveData.wallet);
      return true;
    }
    return false;
  }
}
