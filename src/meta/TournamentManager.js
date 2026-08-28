/**
 * ADVANCED ENDLESS RUNNER — TOURNAMENTS & COMPETITIVE LEAGUES MANAGER
 * Manages weekly brackets, trophy calculations, league promotions/demotions, and tournament payouts.
 */

export class TournamentManager {
  static LEAGUES = [
    { id: 'Bronze', minTrophies: 0, maxTrophies: 299, badge: '🥉', color: '#cd7f32', rewardCoins: 2000, rewardGems: 10 },
    { id: 'Silver', minTrophies: 300, maxTrophies: 599, badge: '🥈', color: '#c0c0c0', rewardCoins: 5000, rewardGems: 25 },
    { id: 'Gold', minTrophies: 600, maxTrophies: 999, badge: '🥇', color: '#ffd700', rewardCoins: 10000, rewardGems: 50 },
    { id: 'Platinum', minTrophies: 1000, maxTrophies: 1499, badge: '💎', color: '#00f2fe', rewardCoins: 20000, rewardGems: 100 },
    { id: 'Diamond', minTrophies: 1500, maxTrophies: 2199, badge: '💠', color: '#b5179e', rewardCoins: 35000, rewardGems: 200 },
    { id: 'Apex Legend', minTrophies: 2200, maxTrophies: 99999, badge: '👑', color: '#f72585', rewardCoins: 75000, rewardGems: 500 }
  ];

  constructor(saveData) {
    this.saveData = saveData;
    if (!this.saveData.tournament) {
      this.saveData.tournament = {
        league: 'Silver',
        rank: 14,
        score: 184900,
        trophies: 450,
        seasonEndsInSec: 172800
      };
    }
  }

  getCurrentLeague() {
    const trophies = this.saveData.tournament.trophies;
    for (let i = TournamentManager.LEAGUES.length - 1; i >= 0; i--) {
      if (trophies >= TournamentManager.LEAGUES[i].minTrophies) {
        return TournamentManager.LEAGUES[i];
      }
    }
    return TournamentManager.LEAGUES[0];
  }

  recordTournamentRun(score, distance) {
    if (score > this.saveData.tournament.score) {
      this.saveData.tournament.score = score;
    }

    // Trophy calculation formula: +10 base + 1 per 25k score + 1 per 500m
    const trophiesEarned = Math.floor(10 + (score / 25000) + (distance / 500));
    this.saveData.tournament.trophies += trophiesEarned;

    // Check league promotion / demotion
    const newLeague = this.getCurrentLeague();
    const promoted = newLeague.id !== this.saveData.tournament.league;
    this.saveData.tournament.league = newLeague.id;

    // Update rank based on score
    this.saveData.tournament.rank = Math.max(1, Math.min(50, 50 - Math.floor(score / 20000)));

    return {
      trophiesEarned,
      currentTrophies: this.saveData.tournament.trophies,
      newLeague: newLeague.id,
      promoted,
      rank: this.saveData.tournament.rank
    };
  }

  getBracketLeaderboard() {
    const currentLeague = this.getCurrentLeague();
    const competitors = [
      { rank: 1, name: 'Vortex_Apex', score: 980500, character: 'nyx', badge: '👑' },
      { rank: 2, name: 'CyberPulse_99', score: 875200, character: 'aria', badge: '💎' },
      { rank: 3, name: 'NeonPhantom', score: 790400, character: 'kael', badge: '💎' },
      { rank: 4, name: 'QuantumStrike', score: 650000, character: 'vanguard', badge: '🥇' },
      { rank: 5, name: 'MatrixSurfer', score: 540200, character: 'aria', badge: '🥇' },
      { rank: 6, name: 'AeroZero', score: 480100, character: 'nyx', badge: '🥇' },
      { rank: 7, name: 'SynthBlade', score: 420900, character: 'kael', badge: '🥇' },
      { rank: 8, name: 'GlitchRunner', score: 390000, character: 'vanguard', badge: '🥈' },
      { rank: 9, name: 'HyperDrive_X', score: 340500, character: 'aria', badge: '🥈' },
      { rank: 10, name: 'EchoVolt', score: 295000, character: 'kael', badge: '🥈' }
    ];

    // Insert user into bracket
    const userRank = this.saveData.tournament.rank || 14;
    const userEntry = {
      rank: userRank,
      name: this.saveData.username + ' (YOU)',
      score: this.saveData.tournament.score,
      character: this.saveData.inventory?.activeHero || 'aria',
      badge: currentLeague.badge,
      isPlayer: true
    };

    return {
      league: currentLeague,
      bracket: competitors,
      userEntry,
      timeRemaining: '1d 23h 42m'
    };
  }
}
