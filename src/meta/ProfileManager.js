/**
 * ADVANCED ENDLESS RUNNER — PROFILE & CLOUD IDENTITY MANAGER (EPIC 7)
 * Handles player identity, avatars, titles, career lifetime statistics, and cloud sync states.
 */

export class ProfileManager {
  static AVATARS = [
    { id: 'avatar_aria', name: 'Aria Pulse', icon: '👩‍🎤', rarity: 'common' },
    { id: 'avatar_kael', name: 'Kael Stryker', icon: '🥷', rarity: 'common' },
    { id: 'avatar_nyx', name: 'Nyx Shadow', icon: '🦹‍♀️', rarity: 'rare' },
    { id: 'avatar_vanguard', name: 'Vanguard Titan', icon: '🤖', rarity: 'rare' },
    { id: 'avatar_cyberpunk', name: 'Cyber Neon', icon: '👑', rarity: 'epic' },
    { id: 'avatar_apex', name: 'Apex Overlord', icon: '💎', rarity: 'legendary' }
  ];

  static TITLES = [
    { id: 'title_novice', title: 'Speed Novice', reqLevel: 1, color: '#94a3b8' },
    { id: 'title_runner', title: 'Neon Runner', reqLevel: 5, color: '#00f2fe' },
    { id: 'title_phantom', title: 'Grid Phantom', reqLevel: 10, color: '#4facfe' },
    { id: 'title_hyper', title: 'Hyper Velocity', reqLevel: 20, color: '#f72585' },
    { id: 'title_apex', title: 'Apex Legend', reqLevel: 30, color: '#ffd166' }
  ];

  constructor(saveData) {
    this.saveData = saveData;
    if (!this.saveData.profile) {
      this.saveData.profile = {
        avatar: 'avatar_aria',
        title: 'title_novice',
        bio: 'Running across the Neon Grid at lightspeed.',
        accountType: 'GUEST', // 'GUEST', 'CLOUD_SYNCED'
        cloudEmail: null,
        joinedTimestamp: Date.now(),
        careerStats: {
          totalRuns: 0,
          totalDistance: 0,
          totalCoinsCollected: 0,
          totalNearMisses: 0,
          duelsWon: 0,
          duelsLost: 0,
          perfectRuns: 0
        }
      };
    }
  }

  getProfileData() {
    return this.saveData.profile;
  }

  updateUsername(newUsername) {
    if (!newUsername || newUsername.trim().length < 3) {
      return { success: false, reason: 'NAME_TOO_SHORT' };
    }
    this.saveData.username = newUsername.trim().substring(0, 16);
    return { success: true, username: this.saveData.username };
  }

  setAvatar(avatarId) {
    const avatar = ProfileManager.AVATARS.find(a => a.id === avatarId);
    if (!avatar) return { success: false, reason: 'INVALID_AVATAR' };
    this.saveData.profile.avatar = avatarId;
    return { success: true, avatar };
  }

  setTitle(titleId) {
    const titleObj = ProfileManager.TITLES.find(t => t.id === titleId);
    if (!titleObj) return { success: false, reason: 'INVALID_TITLE' };
    const playerLevel = this.saveData.progression?.level || 1;
    if (playerLevel < titleObj.reqLevel) {
      return { success: false, reason: 'LEVEL_LOCKED', reqLevel: titleObj.reqLevel };
    }
    this.saveData.profile.title = titleId;
    return { success: true, title: titleObj };
  }

  recordCareerRunStats({ distance, coins, nearMisses, isPerfect }) {
    const stats = this.saveData.profile.careerStats;
    stats.totalRuns++;
    stats.totalDistance += Math.floor(distance);
    stats.totalCoinsCollected += coins;
    stats.totalNearMisses += nearMisses || 0;
    if (isPerfect) stats.perfectRuns++;
  }

  recordDuelResult(isVictory) {
    const stats = this.saveData.profile.careerStats;
    if (isVictory) stats.duelsWon++;
    else stats.duelsLost++;
  }

  linkCloudAccount(email) {
    if (!email || !email.includes('@')) {
      return { success: false, reason: 'INVALID_EMAIL' };
    }
    this.saveData.profile.accountType = 'CLOUD_SYNCED';
    this.saveData.profile.cloudEmail = email;
    return { success: true, accountType: 'CLOUD_SYNCED', email };
  }
}
