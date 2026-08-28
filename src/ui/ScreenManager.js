/**
 * ADVANCED ENDLESS RUNNER — SCREEN ROUTER & MANAGER (PHASE 2 MASTER EDITION)
 * Controls navigation, Loot Crate unboxing animations, and modal dialogs.
 */

import { GameConfig } from '../core/Config.js';
import { LootCrateManager } from '../meta/LootCrateManager.js';

export class ScreenManager {
  constructor(saveData, onLaunchMode, onReviveConfirm, onRestart, economyManager) {
    this.saveData = saveData;
    this.onLaunchMode = onLaunchMode;
    this.onReviveConfirm = onReviveConfirm;
    this.onRestart = onRestart;
    this.economy = economyManager;

    this.bindStaticButtons();
    this.renderHeader();
  }

  showScreen(screenId) {
    document.querySelectorAll('.ui-screen').forEach((s) => s.classList.remove('active'));
    const target = document.getElementById(screenId);
    if (target) target.classList.add('active');

    const header = document.getElementById('global-header');
    if (header) {
      header.style.display = (screenId === 'screen-splash') ? 'none' : 'flex';
    }
  }

  renderHeader() {
    const avatar = document.getElementById('header-level-avatar');
    const user = document.getElementById('header-username');
    const coins = document.getElementById('header-coins-val');
    const gems = document.getElementById('header-gems-val');
    const xpFill = document.getElementById('header-xp-fill');

    if (avatar) avatar.innerText = this.saveData.progression.level;
    if (user) user.innerText = this.saveData.username;
    if (coins) coins.innerText = this.saveData.wallet.coins.toLocaleString();
    if (gems) gems.innerText = this.saveData.wallet.gems.toLocaleString();

    if (xpFill) {
      const ratio = (this.saveData.progression.currentXP / this.saveData.progression.nextLevelXP) * 100;
      xpFill.style.width = Math.min(100, ratio) + '%';
    }

    const heroEl = document.getElementById('mainmenu-hero-name');
    const hsEl = document.getElementById('mainmenu-highscore');
    const distEl = document.getElementById('mainmenu-distance');

    if (heroEl) heroEl.innerText = GameConfig.HEROES[this.saveData.inventory.activeHero]?.name || 'ARIA';
    if (hsEl) hsEl.innerText = this.saveData.progression.highScore.toLocaleString();
    if (distEl) distEl.innerText = this.saveData.progression.maxDistance.toLocaleString() + 'm';
  }

  bindStaticButtons() {
    document.getElementById('btn-nav-characters')?.addEventListener('click', () => {
      this.populateCharacters();
      this.showScreen('screen-characters');
    });

    document.getElementById('btn-nav-worlds')?.addEventListener('click', () => {
      this.populateWorlds();
      this.showScreen('screen-worlds');
    });

    document.getElementById('btn-nav-modes')?.addEventListener('click', () => {
      this.showScreen('screen-modes');
    });

    document.getElementById('btn-nav-shop')?.addEventListener('click', () => {
      this.populateShop();
      this.showScreen('screen-shop');
    });

    document.getElementById('btn-nav-missions')?.addEventListener('click', () => {
      this.populateMissions();
      this.showScreen('screen-missions');
    });

    document.getElementById('btn-nav-ranks')?.addEventListener('click', () => {
      this.populateLeaderboards();
      this.showScreen('screen-leaderboard');
    });

    document.getElementById('btn-open-settings')?.addEventListener('click', () => {
      this.showScreen('screen-settings');
    });

    document.getElementById('btn-start-game-flow')?.addEventListener('click', () => {
      this.showScreen('screen-modes');
    });

    document.querySelectorAll('.btn-close-subscreen').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.renderHeader();
        this.showScreen('screen-mainmenu');
      });
    });

    document.getElementById('btn-trigger-revive')?.addEventListener('click', () => {
      if (this.onReviveConfirm) this.onReviveConfirm();
    });

    document.getElementById('btn-skip-revive')?.addEventListener('click', () => {
      this.showScreen('screen-gameover');
    });

    document.getElementById('btn-results-playagain')?.addEventListener('click', () => {
      if (this.onRestart) this.onRestart();
    });

    document.getElementById('btn-results-mainmenu')?.addEventListener('click', () => {
      this.renderHeader();
      this.showScreen('screen-mainmenu');
    });
  }

  populateCharacters() {
    const grid = document.getElementById('characters-grid');
    if (!grid) return;

    grid.innerHTML = Object.entries(GameConfig.HEROES).map(([key, hero]) => {
      const isSelected = this.saveData.inventory.activeHero === key;
      const isUnlocked = this.saveData.inventory.unlockedHeroes.includes(key);

      return `
        <div class="selection-card ${isSelected ? 'selected' : ''}" style="border-color: ${hero.color};">
          <h3>${hero.name}</h3>
          <div style="font-size: 12px; color: ${hero.color}; margin-bottom: 8px;">${hero.title}</div>
          <p>${hero.ability}</p>
          <div style="margin-bottom: 12px; font-size: 13px;">
            Speed: <b>${Math.round(hero.speedMod * 100)}%</b> | Jump: <b>${Math.round(hero.jumpMod * 100)}%</b>
          </div>
          ${isUnlocked
            ? `<button class="btn ${isSelected ? 'btn-primary' : 'btn-glass'}" style="width: 100%;" onclick="window.App.selectHero('${key}')">
                ${isSelected ? 'EQUIPPED ✓' : 'EQUIP'}
              </button>`
            : `<button class="btn btn-gold" style="width: 100%;" onclick="window.App.unlockHero('${key}', ${hero.cost}, ${hero.isGems})">
                UNLOCK (${hero.cost} ${hero.isGems ? '💎' : '🪙'})
              </button>`
          }
        </div>
      `;
    }).join('');
  }

  populateWorlds() {
    const grid = document.getElementById('worlds-grid');
    if (!grid) return;

    grid.innerHTML = Object.entries(GameConfig.WORLDS).map(([key, w]) => {
      const isSelected = this.saveData.inventory.activeWorld === key;
      const isUnlocked = this.saveData.inventory.unlockedWorlds.includes(key);

      return `
        <div class="selection-card ${isSelected ? 'selected' : ''}" style="border-color: ${w.color};">
          <h3>${w.name}</h3>
          <p>Velocity Multiplier: <b>${w.speedMod}x</b> | Weather: <b style="text-transform: capitalize;">${w.weather}</b></p>
          ${isUnlocked
            ? `<button class="btn ${isSelected ? 'btn-primary' : 'btn-glass'}" style="width: 100%;" onclick="window.App.selectWorld('${key}')">
                ${isSelected ? 'SELECTED BIOME ✓' : 'SELECT BIOME'}
              </button>`
            : `<button class="btn btn-gold" style="width: 100%;" onclick="window.App.unlockWorld('${key}', ${w.cost}, ${w.isGems})">
                UNLOCK (${w.cost} ${w.isGems ? '💎' : '🪙'})
              </button>`
          }
        </div>
      `;
    }).join('');
  }

  populateShop() {
    const grid = document.getElementById('shop-items-grid');
    if (!grid) return;

    const powerUps = [
      { key: 'shield', name: 'ENERGY SHIELD', desc: 'Absorbs fatal collisions', tier: this.saveData.inventory.powerUpTiers.shield || 1 },
      { key: 'magnet', name: 'COIN MAGNET', desc: 'Attracts all nearby coins automatically', tier: this.saveData.inventory.powerUpTiers.magnet || 1 },
      { key: 'multiplier', name: 'SCORE MULTIPLIER', desc: 'Multiplies score accumulation rate', tier: this.saveData.inventory.powerUpTiers.multiplier || 1 },
      { key: 'boost', name: 'HYPER BOOST', desc: 'Supersonic flight and obstacle destruction', tier: this.saveData.inventory.powerUpTiers.boost || 1 },
      { key: 'chrono', name: 'CHRONO WARP', desc: 'Slow-motion time dilation + 5x near miss bonus', tier: this.saveData.inventory.powerUpTiers.chrono || 1 }
    ];

    grid.innerHTML = `
      <!-- Mystery Loot Crate Card -->
      <div class="selection-card" style="border-color: var(--neon-gold); background: rgba(255, 209, 102, 0.08); grid-column: 1 / -1;">
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <div>
            <h3 style="color: var(--neon-gold);">📦 QUANTUM MYSTERY LOOT CRATE</h3>
            <p>Open for guaranteed Cyber Coins, Gems, Boosters, or Mythic Jackpots!</p>
          </div>
          <button class="btn btn-gold" onclick="window.App.openMysteryCrate()">
            OPEN CRATE (1,500 🪙 / 5 💎)
          </button>
        </div>
        <div id="crate-reward-alert" style="margin-top: 10px; font-weight: 700; display: none;"></div>
      </div>
    ` + powerUps.map((p) => {
      const upgradeCost = p.tier * 2500;
      const isMax = p.tier >= 5;
      return `
        <div class="selection-card">
          <h3>${p.name}</h3>
          <p>${p.desc}</p>
          <div style="font-size: 14px; margin-bottom: 12px;">Tier: <b>${p.tier} / 5</b></div>
          ${isMax
            ? `<button class="btn btn-glass" disabled style="width: 100%;">MAXED OUT ⭐</button>`
            : `<button class="btn btn-gold" style="width: 100%;" onclick="window.App.upgradePowerUp('${p.key}', ${upgradeCost})">
                UPGRADE (${upgradeCost.toLocaleString()} 🪙)
              </button>`
          }
        </div>
      `;
    }).join('');
  }

  showCrateReward(drop) {
    const alertEl = document.getElementById('crate-reward-alert');
    if (alertEl) {
      alertEl.style.display = 'block';
      alertEl.style.color = drop.color;
      alertEl.innerHTML = `🎉 UNBOXED: <span style="text-shadow: 0 0 10px ${drop.color};">${drop.rarity.toUpperCase()} — ${drop.name}</span>!`;
      setTimeout(() => { alertEl.style.display = 'none'; }, 4000);
    }
  }

  populateMissions() {
    const grid = document.getElementById('missions-list-grid');
    if (!grid) return;

    grid.innerHTML = this.saveData.missions.map((m) => `
      <div class="selection-card">
        <h3>${m.title}</h3>
        <p>Progress: <b>${m.progress} / ${m.target}</b></p>
        <button class="btn ${m.claimed ? 'btn-glass' : 'btn-primary'}" style="width: 100%;" ${m.claimed ? 'disabled' : ''} onclick="window.App.claimMission('${m.id}')">
          ${m.claimed ? 'CLAIMED ✓' : `CLAIM (${m.reward} ${m.isGems ? '💎' : '🪙'})`}
        </button>
      </div>
    `).join('');
  }

  populateLeaderboards() {
    const container = document.getElementById('leaderboard-container');
    if (!container) return;

    const mockRanks = [
      { rank: 1, name: 'ApexRunner_X', score: 2890400, world: 'Orbital Star Station', status: 'VERIFIED 🔒' },
      { rank: 2, name: 'CyberNinja', score: 2450110, world: 'Magma Caldera', status: 'VERIFIED 🔒' },
      { rank: 3, name: 'ShadowViper', score: 2120800, world: 'Neo-Tokyo', status: 'VERIFIED 🔒' },
      { rank: 4, name: 'QuantumGlider', score: 1890350, world: 'Glacier Pass', status: 'VERIFIED 🔒' },
      { rank: 5, name: 'Vortex_99', score: 1420100, world: 'Bioluminescent', status: 'VERIFIED 🔒' },
      { rank: 6, name: this.saveData.username + ' (YOU)', score: this.saveData.progression.highScore, world: 'Neo-Tokyo', status: 'LIVE ⚡' }
    ];

    container.innerHTML = `
      <table style="width: 100%; border-collapse: collapse; text-align: left; font-family: var(--font-heading);">
        <tr style="border-bottom: 1px solid var(--glass-border); color: var(--text-secondary);">
          <th style="padding: 12px;">RANK</th>
          <th>PLAYER</th>
          <th>SCORE</th>
          <th>WORLD</th>
          <th>STATUS</th>
        </tr>
        ${mockRanks.map((r) => `
          <tr style="border-bottom: 1px solid rgba(255,255,255,0.05); color: ${r.name.includes('(YOU)') ? 'var(--neon-cyan)' : '#fff'};">
            <td style="padding: 14px;">#${r.rank}</td>
            <td><b>${r.name}</b></td>
            <td style="font-family: var(--font-display); color: var(--neon-gold);">${r.score.toLocaleString()}</td>
            <td>${r.world}</td>
            <td style="font-size: 12px; color: var(--neon-emerald);">${r.status}</td>
          </tr>
        `).join('')}
      </table>
    `;
  }

  showReviveModal(reviveCount) {
    const cost = GameConfig.ECONOMY.REVIVE_COSTS[reviveCount - 1] || 4000;
    const chanceEl = document.getElementById('revive-chance-text');
    const descEl = document.getElementById('revive-cost-desc');
    const countEl = document.getElementById('revive-countdown-val');

    if (chanceEl) chanceEl.innerText = `REVIVE CHANCE [ ${reviveCount} / 3 ]`;
    if (descEl) descEl.innerText = `Use ${cost} Coins to revive with 3s Ghost Invulnerability!`;

    let count = 5;
    if (countEl) countEl.innerText = count;
    this.showScreen('screen-revive');

    const timer = setInterval(() => {
      count--;
      if (countEl) countEl.innerText = count;
      if (count <= 0) {
        clearInterval(timer);
        if (document.getElementById('screen-revive')?.classList.contains('active')) {
          this.showScreen('screen-gameover');
        }
      }
    }, 1000);
  }

  showGameOverModal(stats, resultMeta) {
    const fScore = document.getElementById('res-final-score');
    const fDist = document.getElementById('res-distance');
    const fCoins = document.getElementById('res-coins');
    const fXP = document.getElementById('res-xp');
    const subTitle = document.getElementById('gameover-subtitle');

    if (fScore) fScore.innerText = stats.score.toLocaleString();
    if (fDist) fDist.innerText = Math.floor(stats.distance) + 'm';
    if (fCoins) fCoins.innerText = '+' + stats.coinsThisRun;
    if (fXP) fXP.innerText = '+' + resultMeta.xpGained + ' XP';
    if (subTitle) {
      subTitle.innerText = resultMeta.isNewHigh
        ? '🏆 NEW RECORD HIGH SCORE!'
        : 'Run Completed';
    }

    this.renderHeader();
    this.showScreen('screen-gameover');
  }
}
