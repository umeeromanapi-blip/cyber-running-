/**
 * ADVANCED ENDLESS RUNNER — TOURNAMENT VIEW (EPIC 6)
 * Renders weekly league brackets, trophy counts, league badge, and seasonal timer.
 */

import { TournamentManager } from '../meta/TournamentManager.js';

export class TournamentView {
  constructor(tournamentManager) {
    this.tm = tournamentManager;

    this.leagueBadgeEl   = document.getElementById('tourney-league-badge');
    this.leagueNameEl    = document.getElementById('tourney-league-name');
    this.trophiesEl      = document.getElementById('tourney-trophies');
    this.rankEl          = document.getElementById('tourney-rank');
    this.timerEl         = document.getElementById('tourney-timer');
    this.rewardCoinsEl   = document.getElementById('tourney-reward-coins');
    this.rewardGemsEl    = document.getElementById('tourney-reward-gems');
    this.bracketEl       = document.getElementById('tourney-bracket-list');
    this.promotionBanner = document.getElementById('tourney-promotion-banner');

    this._timerInterval  = null;
  }

  render() {
    const data = this.tm.getBracketLeaderboard();
    const { league, bracket, userEntry, timeRemaining } = data;
    const tourney = this.tm.saveData.tournament;

    // League header
    if (this.leagueBadgeEl) {
      this.leagueBadgeEl.innerText = league.badge;
      this.leagueBadgeEl.style.color = league.color;
      this.leagueBadgeEl.style.textShadow = `0 0 20px ${league.color}`;
    }
    if (this.leagueNameEl) {
      this.leagueNameEl.innerText = league.id.toUpperCase() + ' LEAGUE';
      this.leagueNameEl.style.color = league.color;
    }
    if (this.trophiesEl) {
      this.trophiesEl.innerText = tourney.trophies.toLocaleString() + ' 🏆';
    }
    if (this.rankEl) {
      this.rankEl.innerText = '#' + (tourney.rank || 14);
    }
    if (this.timerEl) {
      this.timerEl.innerText = timeRemaining;
    }
    if (this.rewardCoinsEl) {
      this.rewardCoinsEl.innerText = league.rewardCoins.toLocaleString() + ' 🪙';
    }
    if (this.rewardGemsEl) {
      this.rewardGemsEl.innerText = league.rewardGems + ' 💎';
    }

    // Render league progression bar
    this._renderLeagueProgress(league, tourney.trophies);

    // Render bracket
    this._renderBracket(bracket, userEntry);

    // Render all leagues overview
    this._renderLeaguesOverview(league.id);

    // Start countdown timer
    this._startCountdown(tourney.seasonEndsInSec || 172800);
  }

  _renderLeagueProgress(league, trophies) {
    const progressEl = document.getElementById('tourney-league-progress-fill');
    if (!progressEl) return;

    const range = league.maxTrophies - league.minTrophies;
    const earned = trophies - league.minTrophies;
    const pct = Math.min(100, Math.max(0, (earned / range) * 100));
    progressEl.style.width = pct + '%';
    progressEl.style.background = `linear-gradient(90deg, ${league.color}, #fff)`;
  }

  _renderBracket(bracket, userEntry) {
    if (!this.bracketEl) return;

    const allEntries = [...bracket];
    // Insert user entry at correct position
    const userIdx = allEntries.findIndex(e => e.rank >= userEntry.rank);
    if (userIdx >= 0) {
      allEntries.splice(userIdx, 0, userEntry);
    } else {
      allEntries.push(userEntry);
    }

    this.bracketEl.innerHTML = allEntries.slice(0, 12).map((entry, i) => {
      const isPlayer = entry.isPlayer;
      const rankMedal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${entry.rank}`;

      return `
        <div class="tourney-bracket-row ${isPlayer ? 'player-row' : ''}">
          <div class="tourney-rank-cell">${rankMedal}</div>
          <div class="tourney-name-cell">
            <span class="tourney-badge">${entry.badge}</span>
            <b>${entry.name}</b>
          </div>
          <div class="tourney-score-cell">${entry.score.toLocaleString()}</div>
          <div class="tourney-char-cell">${entry.character?.toUpperCase() || 'ARIA'}</div>
        </div>
      `;
    }).join('');
  }

  _renderLeaguesOverview(currentLeagueId) {
    const el = document.getElementById('tourney-leagues-overview');
    if (!el) return;

    el.innerHTML = TournamentManager.LEAGUES.map(lg => `
      <div class="league-pip ${lg.id === currentLeagueId ? 'active-league' : ''}" style="border-color: ${lg.color};">
        <span style="font-size: 20px;">${lg.badge}</span>
        <span style="font-size: 10px; color: ${lg.color};">${lg.id.toUpperCase()}</span>
      </div>
    `).join('');
  }

  _startCountdown(secondsRemaining) {
    if (this._timerInterval) clearInterval(this._timerInterval);

    let remaining = secondsRemaining;
    const update = () => {
      if (remaining <= 0) {
        clearInterval(this._timerInterval);
        if (this.timerEl) this.timerEl.innerText = 'SEASON ENDED';
        return;
      }
      const d = Math.floor(remaining / 86400);
      const h = Math.floor((remaining % 86400) / 3600);
      const m = Math.floor((remaining % 3600) / 60);
      const s = remaining % 60;
      if (this.timerEl) {
        this.timerEl.innerText = `${d}d ${String(h).padStart(2,'0')}h ${String(m).padStart(2,'0')}m ${String(s).padStart(2,'0')}s`;
      }
      remaining--;
    };
    update();
    this._timerInterval = setInterval(update, 1000);
  }

  showPromotionBanner(league, promoted) {
    if (!this.promotionBanner) return;
    this.promotionBanner.style.display = 'flex';
    this.promotionBanner.style.borderColor = league.color;
    this.promotionBanner.innerHTML = promoted
      ? `<span style="color:${league.color};">🎉 PROMOTED TO ${league.id.toUpperCase()} LEAGUE!</span>`
      : `<span style="color:#aaa;">📊 Great Run! Keep climbing!</span>`;
    setTimeout(() => { this.promotionBanner.style.display = 'none'; }, 5000);
  }

  stopTimer() {
    if (this._timerInterval) {
      clearInterval(this._timerInterval);
      this._timerInterval = null;
    }
  }
}
