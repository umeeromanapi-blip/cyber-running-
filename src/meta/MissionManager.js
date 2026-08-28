/**
 * ADVANCED ENDLESS RUNNER — MISSION & ACHIEVEMENT MANAGER
 * Tracks daily challenges, milestones, and reward claims.
 */

export class MissionManager {
  constructor(saveData) {
    this.saveData = saveData;
  }

  getMissions() {
    return this.saveData.missions || [];
  }

  getAchievements() {
    return this.saveData.achievements || [];
  }

  claimMission(id, economyManager) {
    const mission = this.saveData.missions.find((m) => m.id === id);
    if (mission && !mission.claimed && mission.progress >= mission.target) {
      mission.claimed = true;
      if (mission.isGems) {
        economyManager.addGems(mission.reward);
      } else {
        economyManager.addCoins(mission.reward);
      }
      return true;
    }
    return false;
  }
}
