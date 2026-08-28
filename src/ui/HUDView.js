/**
 * ADVANCED ENDLESS RUNNER — GAMEPLAY HUD VIEW
 * Manages live in-game telemetries, gauges, power-up timers, and alert toasts.
 */

import { EventBus, GameEvents } from '../core/EventBus.js';

export class HUDView {
  constructor() {
    this.container = document.getElementById('hud-overlay');
    this.scoreEl = document.getElementById('hud-score');
    this.distEl = document.getElementById('hud-distance');
    this.coinsEl = document.getElementById('hud-coins');
    this.multEl = document.getElementById('hud-multiplier');
    this.livesEl = document.getElementById('hud-lives');
    this.powerUpWidget = document.getElementById('hud-powerup-widget');
    this.powerUpBar = document.getElementById('hud-powerup-bar');
    this.powerUpTitle = document.getElementById('hud-powerup-title');
    this.powerUpIcon = document.getElementById('hud-powerup-icon');
    this.ddaToast = document.getElementById('hud-dda-toast');
    this.nearMissPopup = document.getElementById('hud-nearmiss-popup');

    this.bindEvents();
  }

  show() {
    if (this.container) this.container.style.display = 'block';
  }

  hide() {
    if (this.container) this.container.style.display = 'none';
  }

  bindEvents() {
    EventBus.on(GameEvents.SCORE_UPDATE, (data) => this.updateStats(data));
    EventBus.on(GameEvents.DDA_ALERT, (data) => this.showDDAToast(data.message));
    EventBus.on(GameEvents.NEAR_MISS, () => this.showNearMissPopup());
    EventBus.on(GameEvents.POWERUP_COLLECTED, (data) => this.showPowerUp(data.type, data.duration));
    EventBus.on(GameEvents.POWERUP_EXPIRED, () => this.hidePowerUp());
  }

  updateStats({ score, distance, coins, lives, multiplier }) {
    if (this.scoreEl) this.scoreEl.innerText = score.toLocaleString();
    if (this.distEl) this.distEl.innerText = distance.toLocaleString();
    if (this.coinsEl) this.coinsEl.innerText = coins.toLocaleString();
    if (this.multEl) this.multEl.innerText = 'x' + multiplier;

    if (this.livesEl) {
      this.livesEl.innerHTML = Array.from({ length: 3 })
        .map((_, i) => `<span class="heart ${i >= lives ? 'lost' : ''}">❤️</span>`)
        .join('');
    }
  }

  showPowerUp(type, duration) {
    if (this.powerUpWidget) {
      this.powerUpWidget.style.display = 'flex';
      const icons = { shield: '🛡️', magnet: '🧲', multiplier: '⚡', boost: '🚀' };
      if (this.powerUpIcon) this.powerUpIcon.innerText = icons[type] || '⚡';
      if (this.powerUpTitle) this.powerUpTitle.innerText = type.toUpperCase();
      if (this.powerUpBar) this.powerUpBar.style.width = '100%';
    }
  }

  hidePowerUp() {
    if (this.powerUpWidget) this.powerUpWidget.style.display = 'none';
  }

  showDDAToast(msg) {
    if (this.ddaToast) {
      this.ddaToast.innerText = msg;
      this.ddaToast.classList.add('show');
      setTimeout(() => this.ddaToast.classList.remove('show'), 2500);
    }
  }

  showNearMissPopup() {
    if (this.nearMissPopup) {
      this.nearMissPopup.classList.add('pop');
      setTimeout(() => this.nearMissPopup.classList.remove('pop'), 500);
    }
  }
}
