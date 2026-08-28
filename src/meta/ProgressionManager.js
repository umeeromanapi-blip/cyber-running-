/**
 * ADVANCED ENDLESS RUNNER — META PROGRESSION & XP MANAGER
 * Manages experience points, level milestones, high scores, and unlocks.
 */

export class ProgressionManager {
  constructor(saveData) {
    this.saveData = saveData;
  }

  getProgression() {
    return this.saveData.progression;
  }

  addXP(amount) {
    this.saveData.progression.currentXP += amount;
    let leveledUp = false;

    // Check Level Up Threshold: XP_req(L) = 150 * L^1.65 + 250
    while (this.saveData.progression.currentXP >= this.saveData.progression.nextLevelXP) {
      this.saveData.progression.level += 1;
      this.saveData.progression.currentXP -= this.saveData.progression.nextLevelXP;
      this.saveData.progression.nextLevelXP = Math.floor(
        150 * Math.pow(this.saveData.progression.level, 1.65) + 250
      );
      this.saveData.wallet.gems += 5; // Level Up Gem Reward
      leveledUp = true;
    }

    return leveledUp;
  }

  recordRunResult(score, distance, coins) {
    const xpGained = Math.floor(distance * 0.3 + coins * 5);
    const leveledUp = this.addXP(xpGained);

    let isNewHigh = false;
    if (score > this.saveData.progression.highScore) {
      this.saveData.progression.highScore = score;
      isNewHigh = true;
    }

    if (distance > this.saveData.progression.maxDistance) {
      this.saveData.progression.maxDistance = Math.floor(distance);
    }

    return { xpGained, leveledUp, isNewHigh };
  }
}
