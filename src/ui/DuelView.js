/**
 * ADVANCED ENDLESS RUNNER — 1v1 LIVE DUEL VIEW (EPIC 7)
 * Renders Matchmaking Lobby, in-game PvP ghost lead/distance widgets, and victory/defeat splash screens.
 */

export class DuelView {
  constructor(socketHub, onStartDuel) {
    this.socketHub = socketHub;
    this.onStartDuel = onStartDuel;

    this.matchmakingModal = document.getElementById('duel-matchmaking-modal');
    this.searchingSpinner = document.getElementById('duel-searching-spinner');
    this.rivalFoundCard = document.getElementById('duel-rival-found-card');
    this.rivalNameEl = document.getElementById('duel-rival-name');
    this.rivalRatingEl = document.getElementById('duel-rival-rating');
    this.rivalAvatarEl = document.getElementById('duel-rival-avatar');

    // In-game HUD elements for Duel
    this.duelHudWidget = document.getElementById('hud-duel-widget');
    this.duelProgressBar = document.getElementById('hud-duel-player-bar');
    this.duelRivalProgressBar = document.getElementById('hud-duel-rival-bar');
    this.duelDeltaLeadEl = document.getElementById('hud-duel-lead-val');
    this.duelRivalAvatarInHud = document.getElementById('hud-duel-rival-icon');
  }

  showMatchmaking(playerTrophies = 500, onMatched) {
    if (this.matchmakingModal) {
      this.matchmakingModal.style.display = 'flex';
      if (this.searchingSpinner) this.searchingSpinner.style.display = 'block';
      if (this.rivalFoundCard) this.rivalFoundCard.style.display = 'none';
    }

    this.socketHub.findMatch(playerTrophies).then((duel) => {
      if (this.searchingSpinner) this.searchingSpinner.style.display = 'none';
      if (this.rivalFoundCard) {
        this.rivalFoundCard.style.display = 'flex';
        if (this.rivalNameEl) this.rivalNameEl.innerText = duel.rival.name;
        if (this.rivalRatingEl) this.rivalRatingEl.innerText = `ELO: ${duel.rival.rating} ⚡`;
        if (this.rivalAvatarEl) this.rivalAvatarEl.innerText = duel.rival.character === 'aria' ? '👩‍🎤' : duel.rival.character === 'kael' ? '🥷' : '🤖';
      }

      setTimeout(() => {
        if (this.matchmakingModal) this.matchmakingModal.style.display = 'none';
        if (onMatched) onMatched(duel);
      }, 1500);
    });
  }

  showDuelHUD() {
    if (this.duelHudWidget) this.duelHudWidget.style.display = 'flex';
  }

  hideDuelHUD() {
    if (this.duelHudWidget) this.duelHudWidget.style.display = 'none';
  }

  updateLiveTelemetry(telemetry) {
    if (!telemetry || !this.duelHudWidget) return;

    if (this.duelProgressBar) {
      this.duelProgressBar.style.width = Math.min(100, telemetry.playerProgress * 100) + '%';
    }
    if (this.duelRivalProgressBar) {
      this.duelRivalProgressBar.style.width = Math.min(100, telemetry.rivalProgress * 100) + '%';
    }
    if (this.duelDeltaLeadEl) {
      const delta = telemetry.deltaMeters;
      if (delta >= 0) {
        this.duelDeltaLeadEl.style.color = 'var(--neon-emerald)';
        this.duelDeltaLeadEl.innerText = `▲ +${delta}m AHEAD`;
      } else {
        this.duelDeltaLeadEl.style.color = 'var(--neon-magenta)';
        this.duelDeltaLeadEl.innerText = `▼ ${delta}m BEHIND`;
      }
    }
  }

  showDuelResults(state, rival, onContinue) {
    this.hideDuelHUD();
    const modal = document.getElementById('duel-result-modal');
    const titleEl = document.getElementById('duel-result-title');
    const descEl = document.getElementById('duel-result-desc');
    const rewardEl = document.getElementById('duel-result-reward');
    const btn = document.getElementById('btn-duel-result-continue');

    if (modal) {
      modal.style.display = 'flex';
      const isVictory = state === 'VICTORY';
      if (titleEl) {
        titleEl.innerText = isVictory ? '🏆 VICTORY!' : '💀 DEFEAT';
        titleEl.style.color = isVictory ? 'var(--neon-gold)' : 'var(--neon-magenta)';
      }
      if (descEl) {
        descEl.innerText = isVictory
          ? `You outperformed ${rival.name} to the 3,000m sprint mark!`
          : `${rival.name} crossed the finish line ahead of you.`;
      }
      if (rewardEl) {
        rewardEl.innerHTML = isVictory
          ? '<span style="color:var(--neon-gold);">+3,500 Coins</span> & <span style="color:var(--neon-cyan);">+25 Trophies</span> 🏆'
          : '<span style="color:var(--text-muted);">+500 Coins (Consolation)</span>';
      }
      if (btn) {
        btn.onclick = () => {
          modal.style.display = 'none';
          if (onContinue) onContinue(isVictory);
        };
      }
    }
  }
}
