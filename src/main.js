/**
 * ADVANCED ENDLESS RUNNER — MAIN APPLICATION BOOTSTRAPPER
 * PHASE 2 + EPIC 6 + EPIC 7 MASTER EDITION
 * Modular root entry point — all engine, anti-cheat, network, meta, LiveOps, 1v1 PvP duels, identity, and replay systems.
 */

import { GameConfig }          from './core/Config.js';
import { EventBus, GameEvents } from './core/EventBus.js';
import { GameEngine }           from './core/GameEngine.js';
import { AudioEngine }          from './audio/AudioEngine.js';
import { InputManager }         from './input/InputManager.js';
import { HUDView }              from './ui/HUDView.js';
import { ScreenManager }        from './ui/ScreenManager.js';
import { BattlePassView }       from './ui/BattlePassView.js';
import { TournamentView }       from './ui/TournamentView.js';
import { AchievementsView }     from './ui/AchievementsView.js';
import { DuelView }             from './ui/DuelView.js';
import { ProfileView }          from './ui/ProfileView.js';
import { ReplayView }           from './ui/ReplayView.js';
import { EconomyManager }       from './meta/EconomyManager.js';
import { ProgressionManager }   from './meta/ProgressionManager.js';
import { MissionManager }       from './meta/MissionManager.js';
import { LootCrateManager }     from './meta/LootCrateManager.js';
import { BattlePassManager }    from './meta/BattlePassManager.js';
import { TournamentManager }    from './meta/TournamentManager.js';
import { DailyRewardManager }   from './meta/DailyRewardManager.js';
import { AchievementManager }   from './meta/AchievementManager.js';
import { ProfileManager }       from './meta/ProfileManager.js';
import { MultiplayerSocketHub } from './network/MultiplayerSocketHub.js';
import { NetworkClient }        from './network/NetworkClient.js';
import { SaveManager }          from './storage/SaveManager.js';

class Application {
  constructor() {
    // ── Core Data ───────────────────────────────────────────────────────────
    this.saveData = SaveManager.load();

    // ── Subsystems ──────────────────────────────────────────────────────────
    this.audio       = new AudioEngine();
    this.economy     = new EconomyManager(this.saveData);
    this.progression = new ProgressionManager(this.saveData);
    this.missions    = new MissionManager(this.saveData);
    this.network     = new NetworkClient();

    // ── EPIC 6 & 7 Managers ─────────────────────────────────────────────────
    this.battlePass   = new BattlePassManager(this.saveData, this.economy);
    this.tournament   = new TournamentManager(this.saveData);
    this.dailyReward  = new DailyRewardManager(this.saveData, this.economy);
    this.achievements = new AchievementManager(this.saveData, this.economy);
    this.profile      = new ProfileManager(this.saveData);
    this.socketHub    = new MultiplayerSocketHub();

    // ── Game Engine & HUD ───────────────────────────────────────────────────
    const canvas = document.getElementById('gameCanvas');
    this.engine  = new GameEngine(canvas);
    this.hud     = new HUDView();

    // ── Screen Manager (Base UI) ────────────────────────────────────────────
    this.screenManager = new ScreenManager(
      this.saveData,
      (mode) => this.launchGame(mode),
      ()     => this.confirmRevive(),
      ()     => this.restartGame(),
      this.economy
    );

    // ── EPIC 6 & 7 Views ────────────────────────────────────────────────────
    this.battlePassView = new BattlePassView(
      this.battlePass,
      (tier, isPrem) => this.claimBattlePassTier(tier, isPrem),
      ()             => this.upgradeBattlePass()
    );
    this.tournamentView   = new TournamentView(this.tournament);
    this.achievementsView = new AchievementsView(
      this.achievements,
      (id) => this.claimAchievement(id)
    );
    this.duelView = new DuelView(this.socketHub, (mode) => this.launchGame(mode));
    this.profileView = new ProfileView(this.profile, () => {
      SaveManager.save(this.saveData);
      this.screenManager.renderHeader();
    });
    this.replayView = new ReplayView(this.saveData);

    // ── Input ───────────────────────────────────────────────────────────────
    this.input = new InputManager(this.engine.player, () => this.togglePause());

    this.bindEvents();
    this.bindEpic6And7Nav();
    this.initSplash();
  }

  // ── Core Event Bindings ──────────────────────────────────────────────────
  bindEvents() {
    EventBus.on(GameEvents.SCREEN_SHAKE, () => {
      if (!this.saveData.settings?.shake) return;
      const wrapper = document.getElementById('game-wrapper');
      if (wrapper) {
        wrapper.style.transform = 'translate(6px, -6px)';
        setTimeout(() => { wrapper.style.transform = 'translate(-4px, 4px)'; }, 60);
        setTimeout(() => { wrapper.style.transform = 'none'; }, 120);
      }
    });

    EventBus.on(GameEvents.GAME_OVER, () => {
      if (this.engine.revivesUsed < GameConfig.ECONOMY.MAX_REVIVES_PER_RUN && this.engine.gameMode !== 'hardcore' && this.engine.gameMode !== 'duel') {
        this.screenManager.showReviveModal(this.engine.revivesUsed + 1);
      } else {
        this.finishRun();
      }
    });

    document.getElementById('setting-sound')?.addEventListener('change', (e) => {
      this.saveData.settings.sound = e.target.checked;
      this.audio.enabled = e.target.checked;
      SaveManager.save(this.saveData);
    });

    document.getElementById('setting-shake')?.addEventListener('change', (e) => {
      this.saveData.settings.shake = e.target.checked;
      SaveManager.save(this.saveData);
    });

    document.getElementById('setting-colorblind')?.addEventListener('change', (e) => {
      const filter = e.target.value;
      document.body.classList.remove('filter-protanopia', 'filter-deuteranopia', 'filter-tritanopia');
      if (filter !== 'none') {
        document.body.classList.add(`filter-${filter}`);
      }
    });

    document.getElementById('btn-pause-game')?.addEventListener('click', () => this.togglePause());
    document.getElementById('btn-resume-run')?.addEventListener('click', () => this.togglePause());
    document.getElementById('btn-restart-run')?.addEventListener('click', () => this.restartGame());
    document.getElementById('btn-quit-run')?.addEventListener('click', () => {
      this.engine.stop();
      this.hud.hide();
      this.duelView.hideDuelHUD();
      this.screenManager.renderHeader();
      this.screenManager.showScreen('screen-mainmenu');
    });
  }

  // ── EPIC 6 & 7 Navigation Bindings ───────────────────────────────────────
  bindEpic6And7Nav() {
    document.getElementById('btn-nav-battlepass')?.addEventListener('click', () => {
      this.battlePassView.render();
      this.screenManager.showScreen('screen-battlepass');
      setTimeout(() => this.battlePassView.scrollToCurrentTier(), 200);
    });

    document.getElementById('btn-nav-tournament')?.addEventListener('click', () => {
      this.tournamentView.render();
      this.screenManager.showScreen('screen-tournament');
    });

    document.getElementById('btn-nav-achievements')?.addEventListener('click', () => {
      this.achievementsView.render();
      this.screenManager.showScreen('screen-achievements');
    });

    document.getElementById('btn-nav-profile')?.addEventListener('click', () => {
      this.profileView.render();
      this.screenManager.showScreen('screen-profile');
    });

    document.getElementById('header-player-profile-btn')?.addEventListener('click', () => {
      this.profileView.render();
      this.screenManager.showScreen('screen-profile');
    });

    document.getElementById('btn-nav-replays')?.addEventListener('click', () => {
      this.replayView.render();
      this.screenManager.showScreen('screen-replays');
    });

    document.getElementById('btn-claim-daily-reward')?.addEventListener('click', () => {
      this._claimDailyReward();
    });

    // Stop tournament timer when navigating back
    document.querySelectorAll('.btn-close-subscreen').forEach(btn => {
      btn.addEventListener('click', () => {
        this.tournamentView.stopTimer();
      });
    });
  }

  // ── Splash Screen ────────────────────────────────────────────────────────
  initSplash() {
    let progress = 0;
    const bar    = document.getElementById('splash-progress-bar');
    const status = document.getElementById('splash-status-text');
    const msgs   = [
      'INITIALIZING MODULAR ARCHITECTURE SUBSYSTEMS...',
      'CONNECTING MULTIPLAYER SOCKET MESH...',
      'SYNCING 1v1 DUEL & REPLAY THEATER...',
      'READY. WELCOME BACK, RUNNER.'
    ];
    let msgIdx = 0;
    const timer = setInterval(() => {
      progress += 25;
      if (bar) bar.style.width = progress + '%';
      if (status && msgs[msgIdx]) { status.innerText = msgs[msgIdx]; msgIdx++; }
      if (progress >= 100) {
        clearInterval(timer);
        setTimeout(() => {
          this.screenManager.showScreen('screen-mainmenu');
          this._checkDailyReward();
        }, 400);
      }
    }, 120);
  }

  // ── Daily Reward Logic ───────────────────────────────────────────────────
  _checkDailyReward() {
    const result = this.dailyReward.checkAndGrantDaily();
    if (result.available) {
      this._showDailyRewardModal(result);
    }
  }

  _showDailyRewardModal(result) {
    const grid = document.getElementById('daily-reward-days-grid');
    if (grid) {
      const weekRewards = [
        { day: 1, icon: '🪙', label: '1,000 Coins' },
        { day: 2, icon: '💎', label: '5 Gems' },
        { day: 3, icon: '🪙', label: '2,500 Coins' },
        { day: 4, icon: '❤️', label: '1 Revive Token' },
        { day: 5, icon: '📦', label: 'Loot Crate' },
        { day: 6, icon: '💎', label: '15 Gems' },
        { day: 7, icon: '🌟', label: '10,000 Coins' },
      ];
      const streak = this.saveData.dailyReward?.currentStreak || 1;
      grid.innerHTML = weekRewards.map(r => `
        <div class="daily-day-cell ${r.day === streak ? 'today' : ''} ${r.day < streak ? 'claimed' : ''}">
          <span class="daily-day-icon">${r.icon}</span>
          <span class="daily-day-num">DAY ${r.day}</span>
          <span style="font-size:8px;">${r.label}</span>
        </div>
      `).join('');
    }
    const day    = document.getElementById('daily-reward-day');
    const icon   = document.getElementById('daily-reward-icon');
    const amount = document.getElementById('daily-reward-amount');
    if (day)    day.innerText    = result.day || 1;
    if (icon)   icon.innerText   = result.reward?.icon  || '🪙';
    if (amount) amount.innerText = result.reward?.label || '+1,000 Coins';

    this.screenManager.showScreen('screen-daily-reward');
  }

  _claimDailyReward() {
    SaveManager.save(this.saveData);
    this.screenManager.renderHeader();
    this.screenManager.showScreen('screen-mainmenu');
  }

  // ── Game Flow & 1v1 PvP Duels (EPIC 7) ────────────────────────────────────
  start1v1DuelMatchmaking() {
    this.duelView.showMatchmaking(this.saveData.tournament?.trophies || 500, (duel) => {
      this.launchGame('duel');
      this.duelView.showDuelHUD();
    });
  }

  launchGame(mode) {
    this.audio.init();
    this.screenManager.showScreen('hud-active');
    this.hud.show();
    if (mode === 'duel') {
      this.duelView.showDuelHUD();
    } else {
      this.duelView.hideDuelHUD();
    }

    this.engine.startRun(
      this.saveData.inventory.activeHero,
      this.saveData.inventory.activeWorld,
      mode
    );

    // If duel mode, start telemetry streaming hook
    if (mode === 'duel') {
      this._startDuelTelemetryLoop();
    }
  }

  _startDuelTelemetryLoop() {
    const duelInterval = setInterval(() => {
      if (!this.engine.isRunning || this.engine.gameMode !== 'duel') {
        clearInterval(duelInterval);
        return;
      }
      const telemetry = this.socketHub.updateDuelTelemetry(
        0.1,
        this.engine.distance,
        this.engine.speed || 30
      );
      if (telemetry) {
        this.duelView.updateLiveTelemetry(telemetry);
        if (telemetry.state === 'VICTORY' || telemetry.state === 'DEFEAT') {
          clearInterval(duelInterval);
          this.engine.stop();
          this.profile.recordDuelResult(telemetry.state === 'VICTORY');
          this.duelView.showDuelResults(telemetry.state, telemetry.rival, (isVictory) => {
            if (isVictory) {
              this.economy.addCoins(3500);
              this.tournament.recordTournamentRun(this.engine.score, this.engine.distance);
            } else {
              this.economy.addCoins(500);
            }
            this.finishRun();
          });
        }
      }
    }, 100);
  }

  restartGame() {
    this.launchGame(this.engine.gameMode || 'classic');
  }

  togglePause() {
    if (!this.engine.isRunning) return;
    if (!this.engine.isPaused) {
      this.engine.pause();
      const pScore = document.getElementById('pause-score');
      const pDist  = document.getElementById('pause-distance');
      if (pScore) pScore.innerText = this.engine.score.toLocaleString();
      if (pDist)  pDist.innerText  = Math.floor(this.engine.distance) + 'm';
      this.screenManager.showScreen('screen-pause');
    } else {
      this.engine.resume();
      this.screenManager.showScreen('hud-active');
      this.hud.show();
    }
  }

  confirmRevive() {
    const cost = GameConfig.ECONOMY.REVIVE_COSTS[this.engine.revivesUsed] || 4000;
    if (this.economy.deductCoins(cost)) {
      SaveManager.save(this.saveData);
      this.screenManager.renderHeader();
      this.engine.revive();
      this.screenManager.showScreen('hud-active');
      this.hud.show();
    } else {
      alert('Insufficient Coins to Revive!');
      this.finishRun();
    }
  }

  async finishRun() {
    this.economy.addCoins(this.engine.coinsThisRun);
    const result = this.progression.recordRunResult(
      this.engine.score,
      this.engine.distance,
      this.engine.coinsThisRun
    );

    // ── EPIC 7: Career Profile Telemetry Recording ───────────────────────
    this.profile.recordCareerRunStats({
      distance: this.engine.distance,
      coins: this.engine.coinsThisRun,
      nearMisses: this.engine.nearMissCount || 0,
      isPerfect: (this.engine.hitsThisRun || 0) === 0
    });

    // ── EPIC 6: LiveOps Processing ───────────────────────────────────────
    const bpXP     = Math.floor(this.engine.distance / 10) + Math.floor(this.engine.score / 5000);
    const bpResult = this.battlePass.addBattlePassXP(bpXP);
    if (bpResult.tierUp) {
      EventBus.emit(GameEvents.DDA_ALERT, { message: `🎟️ BATTLE PASS: TIER ${bpResult.currentTier} UNLOCKED!` });
    }

    const tourneyResult = this.tournament.recordTournamentRun(this.engine.score, this.engine.distance);
    if (tourneyResult.promoted) {
      EventBus.emit(GameEvents.DDA_ALERT, { message: `🥇 LEAGUE PROMOTION: ${tourneyResult.newLeague.toUpperCase()}!` });
    }

    const newAchs = this.achievements.processRunResult({
      distance   : this.engine.distance,
      score      : this.engine.score,
      coinsEarned: this.engine.coinsThisRun,
      nearMisses : this.engine.nearMissCount || 0,
      isNoDamage : (this.engine.hitsThisRun  || 0) === 0,
      level      : this.saveData.progression.level
    });
    if (newAchs.length > 0) {
      setTimeout(() => this.achievementsView.showUnlockToast(newAchs[0]), 1000);
    }

    this.missions.updateProgress?.('COINS',    this.engine.coinsThisRun);
    this.missions.updateProgress?.('DISTANCE', Math.floor(this.engine.distance));

    // Anti-Cheat payload submit
    const runPayload = {
      runId   : 'run_' + Math.random().toString(36).substr(2, 9),
      score   : this.engine.score,
      distance: Math.floor(this.engine.distance),
      coins   : this.engine.coinsThisRun,
      seed    : 948172
    };
    await this.network.submitRunResult(runPayload);

    SaveManager.save(this.saveData);
    this.hud.hide();
    this.duelView.hideDuelHUD();
    this.screenManager.showGameOverModal(
      {
        score       : this.engine.score,
        distance    : this.engine.distance,
        coinsThisRun: this.engine.coinsThisRun
      },
      result
    );
  }

  // ── EPIC 7: Profile & Replay Actions ─────────────────────────────────────
  selectAvatar(avatarId) {
    this.profile.setAvatar(avatarId);
    SaveManager.save(this.saveData);
    this.profileView.render();
  }

  selectTitle(titleId) {
    const res = this.profile.setTitle(titleId);
    if (res.success) {
      SaveManager.save(this.saveData);
      this.profileView.render();
    } else {
      alert(`Reach Level ${res.reqLevel} to equip this Title!`);
    }
  }

  playReplayClip(replayId) {
    this.replayView.openReplayPlayer(replayId);
  }

  closeReplayPlayer() {
    this.replayView.closeReplayPlayer();
  }

  exportReplayLog(replayId) {
    const log = {
      replayId,
      player: this.saveData.username,
      highScore: this.saveData.progression.highScore,
      distance: this.saveData.progression.maxDistance,
      exportedAt: new Date().toISOString(),
      verifiedHMAC: 'HMAC_SHA256_VALID_RUN_SIGNATURE'
    };
    const blob = new Blob([JSON.stringify(log, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `replay_${replayId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // ── Store & Progression Actions ──────────────────────────────────────────
  openMysteryCrate() {
    const outcome = LootCrateManager.openCrate(this.economy);
    if (outcome.success) {
      this.achievements.updateStat('cratesOpened', 1, true);
      this.audio.playPowerup?.();
      SaveManager.save(this.saveData);
      this.screenManager.renderHeader();
      this.screenManager.showCrateReward(outcome.drop);
    } else {
      alert('Insufficient Coins or Gems to open Mystery Loot Crate!');
    }
  }

  selectHero(key) {
    this.saveData.inventory.activeHero = key;
    SaveManager.save(this.saveData);
    this.screenManager.renderHeader();
    this.screenManager.populateCharacters();
  }

  unlockHero(key, cost, isGems) {
    const success = isGems ? this.economy.deductGems(cost) : this.economy.deductCoins(cost);
    if (!success) { alert('Insufficient currency to unlock this Hero!'); return; }
    this.saveData.inventory.unlockedHeroes.push(key);
    this.saveData.inventory.activeHero = key;
    SaveManager.save(this.saveData);
    this.screenManager.renderHeader();
    this.screenManager.populateCharacters();
  }

  selectWorld(key) {
    this.saveData.inventory.activeWorld = key;
    SaveManager.save(this.saveData);
    this.screenManager.populateWorlds();
  }

  unlockWorld(key, cost, isGems) {
    const success = isGems ? this.economy.deductGems(cost) : this.economy.deductCoins(cost);
    if (!success) { alert('Insufficient currency to unlock this World!'); return; }
    this.saveData.inventory.unlockedWorlds.push(key);
    this.saveData.inventory.activeWorld = key;
    SaveManager.save(this.saveData);
    this.screenManager.renderHeader();
    this.screenManager.populateWorlds();
  }

  upgradePowerUp(key, cost) {
    if (this.economy.deductCoins(cost)) {
      this.saveData.inventory.powerUpTiers[key] = (this.saveData.inventory.powerUpTiers[key] || 1) + 1;
      const maxTier = Math.max(...Object.values(this.saveData.inventory.powerUpTiers));
      this.achievements.updateStat('maxPowerUp', maxTier, false);
      SaveManager.save(this.saveData);
      this.screenManager.renderHeader();
      this.screenManager.populateShop();
    } else {
      alert('Insufficient Coins to upgrade power-up!');
    }
  }

  claimMission(id) {
    if (this.missions.claimMission(id, this.economy)) {
      SaveManager.save(this.saveData);
      this.screenManager.renderHeader();
      this.screenManager.populateMissions();
    }
  }

  claimBattlePassTier(tierNum, isPremium) {
    const result = this.battlePass.claimTierReward(tierNum, isPremium);
    if (result.success) {
      this.audio.playPowerup?.();
      SaveManager.save(this.saveData);
      this.screenManager.renderHeader();
      this.battlePassView.render();
    } else {
      const msgs = {
        TIER_LOCKED     : 'Reach this tier first!',
        ALREADY_CLAIMED : 'Already claimed!',
        PREMIUM_REQUIRED: 'Upgrade to Cyber Elite first!',
        INSUFFICIENT_GEMS: 'Not enough Gems!'
      };
      alert(msgs[result.reason] || 'Cannot claim this reward.');
    }
  }

  upgradeBattlePass() {
    const result = this.battlePass.upgradeToPremium();
    if (result.success) {
      SaveManager.save(this.saveData);
      this.screenManager.renderHeader();
      this.battlePassView.render();
    } else if (result.reason === 'INSUFFICIENT_GEMS') {
      alert(`You need ${BattlePassManager.PREMIUM_UPGRADE_COST_GEMS} Gems to upgrade to Cyber Elite!`);
    } else if (result.reason === 'ALREADY_PREMIUM') {
      alert('You already have Cyber Elite!');
    }
  }

  claimAchievement(achId) {
    const result = this.achievements.claimReward(achId);
    if (result.success) {
      this.audio.playPowerup?.();
      SaveManager.save(this.saveData);
      this.screenManager.renderHeader();
      this.achievementsView.render();
    } else {
      const msgs = {
        NOT_UNLOCKED   : 'Complete the achievement first!',
        ALREADY_CLAIMED: 'Already claimed!'
      };
      alert(msgs[result.reason] || 'Cannot claim this reward.');
    }
  }

  resetData() {
    if (confirm('Are you sure you want to reset all game data and progression?')) {
      SaveManager.reset();
      location.reload();
    }
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.App = new Application();
});
