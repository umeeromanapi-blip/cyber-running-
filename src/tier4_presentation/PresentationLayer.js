/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  TIER 4 — CLIENT PRESENTATION LAYER                             ║
 * ║  PresentationLayer.js — UI, HUD, Input & Screen Management      ║
 * ║                                                                  ║
 * ║  FOUR-TIER ARCHITECTURE                                          ║
 * ║  ┌────────────────────────────────────────┐                     ║
 * ║  │ TIER 4: Presentation Layer         ◄── │ (YOU ARE HERE)      ║
 * ║  ├────────────────────────────────────────┤                     ║
 * ║  │ TIER 3: Application / Logic Layer      │                     ║
 * ║  ├────────────────────────────────────────┤                     ║
 * ║  │ TIER 2: Service / Integration Layer    │                     ║
 * ║  ├────────────────────────────────────────┤                     ║
 * ║  │ TIER 1: Data & Persistence Layer       │                     ║
 * ║  └────────────────────────────────────────┘                     ║
 * ╚══════════════════════════════════════════════════════════════════╝
 *
 * RESPONSIBILITIES:
 *  - Screen rendering & transitions (14 screens)
 *  - HUD display (score, distance, lives, power-ups)
 *  - Unified input handling (touch, keyboard, gamepad)
 *  - Toast / notification system
 *  - Modal management (pause, revive, game over)
 *  - Theme & visual settings
 *
 * TIER RULE: Top tier — may import from Tier 1, 2, and 3.
 *            Cannot be imported by any lower tier.
 */

import { dataRepository, Tier1Metadata }       from '../tier1_data/DataRepository.js';
import { serviceLayer, Tier2Metadata }          from '../tier2_services/ServiceLayer.js';
import { applicationLayer, Tier3Metadata }      from '../tier3_application/ApplicationLayer.js';

// ── Tier 4 Identity ──────────────────────────────────────────────────
const TIER_ID = 'TIER_4_PRESENTATION';
const TIER_COLOR = '#9d4edd'; // Purple — Presentation Tier signature color

// ═══════════════════════════════════════════════════════════════════
//  UI COMPONENT 1: Screen Manager
// ═══════════════════════════════════════════════════════════════════
class ScreenManagerUI {
  constructor(eventBus) {
    this._eventBus = eventBus;
    this._currentScreen = null;
    this._screenHistory = [];
    this._transitionCount = 0;
  }

  showScreen(screenId) {
    if (typeof document === 'undefined') {
      this._currentScreen = screenId;
      this._screenHistory.push(screenId);
      this._transitionCount++;
      return;
    }

    // Hide all screens
    document.querySelectorAll('[data-screen]').forEach(el => {
      el.classList.remove('active');
      el.style.display = 'none';
    });

    // Show target screen
    const target = document.getElementById(screenId) || document.querySelector(`[data-screen="${screenId}"]`);
    if (target) {
      target.style.display = 'flex';
      target.classList.add('active');
    }

    this._currentScreen = screenId;
    this._screenHistory.push(screenId);
    if (this._screenHistory.length > 20) this._screenHistory.shift();
    this._transitionCount++;
    this._eventBus.emit('SCREEN_CHANGE', { screenId, timestamp: Date.now() });
  }

  goBack() {
    if (this._screenHistory.length < 2) return;
    this._screenHistory.pop(); // Remove current
    const prev = this._screenHistory[this._screenHistory.length - 1];
    if (prev) this.showScreen(prev);
  }

  get currentScreen()   { return this._currentScreen; }
  get screenHistory()   { return [...this._screenHistory]; }

  getDiagnostics() {
    return {
      component: 'ScreenManagerUI',
      currentScreen: this._currentScreen,
      transitionCount: this._transitionCount,
      historyLength: this._screenHistory.length,
      status: 'ACTIVE'
    };
  }
}

// ═══════════════════════════════════════════════════════════════════
//  UI COMPONENT 2: HUD View
// ═══════════════════════════════════════════════════════════════════
class HUDView {
  constructor(eventBus) {
    this._eventBus = eventBus;
    this._visible = false;
    this._score = 0;
    this._distance = 0;
    this._lives = 3;
    this._updateCount = 0;

    // Listen to game events to keep HUD in sync
    this._eventBus.on('SCORE_UPDATE', (data) => this.updateScore(data?.score || 0, data?.distance || 0));
    this._eventBus.on('WALLET_UPDATE', (data) => this._renderWallet(data));
  }

  show() {
    this._visible = true;
    const hud = typeof document !== 'undefined' ? document.getElementById('hud-active') : null;
    if (hud) hud.style.display = 'flex';
    this._eventBus.emit('HUD_VISIBLE', { visible: true });
  }

  hide() {
    this._visible = false;
    const hud = typeof document !== 'undefined' ? document.getElementById('hud-active') : null;
    if (hud) hud.style.display = 'none';
    this._eventBus.emit('HUD_VISIBLE', { visible: false });
  }

  updateScore(score, distance) {
    this._score = score;
    this._distance = distance;
    this._updateCount++;

    if (typeof document === 'undefined') return;
    const scoreEl = document.getElementById('hud-score');
    const distEl  = document.getElementById('hud-distance');
    if (scoreEl) scoreEl.innerText = score.toLocaleString();
    if (distEl)  distEl.innerText  = Math.floor(distance) + 'm';
  }

  updateLives(lives) {
    this._lives = lives;
    if (typeof document === 'undefined') return;
    for (let i = 1; i <= 3; i++) {
      const el = document.getElementById(`hud-life-${i}`);
      if (el) el.classList.toggle('lost', i > lives);
    }
  }

  _renderWallet(wallet) {
    if (typeof document === 'undefined') return;
    const coinsEl = document.getElementById('hud-coins');
    const gemsEl  = document.getElementById('hud-gems');
    if (coinsEl) coinsEl.innerText = (wallet.coins || 0).toLocaleString();
    if (gemsEl)  gemsEl.innerText  = (wallet.gems || 0).toLocaleString();
  }

  get visible()  { return this._visible; }
  get score()    { return this._score; }
  get distance() { return this._distance; }

  getDiagnostics() {
    return {
      component: 'HUDView',
      visible: this._visible,
      score: this._score,
      distance: this._distance,
      lives: this._lives,
      updateCount: this._updateCount,
      status: 'ACTIVE'
    };
  }
}

// ═══════════════════════════════════════════════════════════════════
//  UI COMPONENT 3: Input Manager
// ═══════════════════════════════════════════════════════════════════
class InputManagerUI {
  constructor(eventBus) {
    this._eventBus = eventBus;
    this._enabled = false;
    this._inputLog = [];
    this._touchStartX = 0;
    this._touchStartY = 0;
    this._swipeThreshold = 40;
    this._keyMap = {
      ArrowLeft:  'MOVE_LEFT',
      ArrowRight: 'MOVE_RIGHT',
      ArrowUp:    'JUMP',
      ArrowDown:  'SLIDE',
      ' ':        'JUMP',
      KeyA:       'MOVE_LEFT',
      KeyD:       'MOVE_RIGHT',
      KeyW:       'JUMP',
      KeyS:       'SLIDE',
      Escape:     'PAUSE'
    };
  }

  enable() {
    if (this._enabled || typeof document === 'undefined') {
      this._enabled = true;
      return;
    }
    this._enabled = true;
    this._keydownHandler = (e) => this._handleKey(e.code || e.key);
    this._touchStartHandler = (e) => this._handleTouchStart(e);
    this._touchEndHandler   = (e) => this._handleTouchEnd(e);

    document.addEventListener('keydown',    this._keydownHandler);
    document.addEventListener('touchstart', this._touchStartHandler, { passive: true });
    document.addEventListener('touchend',   this._touchEndHandler,   { passive: true });

    this._eventBus.emit('INPUT_ENABLED', { timestamp: Date.now() });
  }

  disable() {
    this._enabled = false;
    if (typeof document === 'undefined') return;
    if (this._keydownHandler)    document.removeEventListener('keydown',    this._keydownHandler);
    if (this._touchStartHandler) document.removeEventListener('touchstart', this._touchStartHandler);
    if (this._touchEndHandler)   document.removeEventListener('touchend',   this._touchEndHandler);
    this._eventBus.emit('INPUT_DISABLED', { timestamp: Date.now() });
  }

  _handleKey(code) {
    if (!this._enabled) return;
    const action = this._keyMap[code];
    if (action) {
      this._dispatchAction(action);
    }
  }

  _handleTouchStart(e) {
    if (!e.touches || e.touches.length === 0) return;
    this._touchStartX = e.touches[0].clientX;
    this._touchStartY = e.touches[0].clientY;
  }

  _handleTouchEnd(e) {
    if (!this._enabled || !e.changedTouches || e.changedTouches.length === 0) return;
    const dx = e.changedTouches[0].clientX - this._touchStartX;
    const dy = e.changedTouches[0].clientY - this._touchStartY;

    if (Math.abs(dx) < this._swipeThreshold && Math.abs(dy) < this._swipeThreshold) {
      this._dispatchAction('JUMP'); // Tap = Jump
      return;
    }
    if (Math.abs(dx) > Math.abs(dy)) {
      this._dispatchAction(dx > 0 ? 'MOVE_RIGHT' : 'MOVE_LEFT');
    } else {
      this._dispatchAction(dy > 0 ? 'SLIDE' : 'JUMP');
    }
  }

  /** Manually dispatch a named input action (for testing) */
  dispatchAction(action) {
    return this._dispatchAction(action);
  }

  _dispatchAction(action) {
    const entry = { action, timestamp: Date.now() };
    this._inputLog.push(entry);
    if (this._inputLog.length > 50) this._inputLog.shift();
    this._eventBus.emit('INPUT_ACTION', entry);
    return entry;
  }

  getInputLog() { return [...this._inputLog]; }
  get enabled() { return this._enabled; }

  getDiagnostics() {
    return {
      component: 'InputManagerUI',
      enabled: this._enabled,
      logLength: this._inputLog.length,
      lastAction: this._inputLog[this._inputLog.length - 1] || null,
      swipeThreshold: this._swipeThreshold,
      status: this._enabled ? 'ACTIVE' : 'DISABLED'
    };
  }
}

// ═══════════════════════════════════════════════════════════════════
//  UI COMPONENT 4: Toast Notification System
// ═══════════════════════════════════════════════════════════════════
class ToastNotificationSystem {
  constructor(eventBus) {
    this._eventBus = eventBus;
    this._queue = [];
    this._toastCount = 0;

    // Listen for events to auto-toast
    this._eventBus.on('LEVEL_UP',       (d) => this.show(`⬆️ LEVEL UP! Now Level ${d?.newLevel || '?'}`, 'success'));
    this._eventBus.on('MISSION_CLAIMED',(d) => this.show(`✅ Mission Reward Claimed!`, 'success'));
    this._eventBus.on('HERO_UNLOCKED',  (d) => this.show(`🦸 New Hero Unlocked!`, 'info'));
    this._eventBus.on('DDA_ALERT',      (d) => d?.type === 'OVERTAKE' && this.show(d.message, 'warn'));
  }

  /**
   * Show a toast notification
   * @param {string} message
   * @param {'info'|'success'|'warn'|'error'} type
   * @param {number} [durationMs=3000]
   */
  show(message, type = 'info', durationMs = 3000) {
    const toast = { id: ++this._toastCount, message, type, shownAt: Date.now() };
    this._queue.push(toast);

    if (typeof document === 'undefined') return toast;

    // Create DOM toast element
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.style.cssText = 'position:fixed;top:20px;right:20px;z-index:9999;display:flex;flex-direction:column;gap:8px;';
      document.body.appendChild(container);
    }

    const el = document.createElement('div');
    el.style.cssText = `
      padding: 12px 20px; border-radius: 8px; font-family: 'Outfit', sans-serif;
      font-size: 14px; font-weight: 600; color: #fff; opacity: 0;
      transition: opacity 0.3s ease; pointer-events: none;
      background: ${{ info: '#00f2fe', success: '#06d6a0', warn: '#ffd166', error: '#f72585' }[type] || '#00f2fe'};
      box-shadow: 0 4px 20px rgba(0,0,0,0.4);
    `;
    el.textContent = message;
    container.appendChild(el);

    requestAnimationFrame(() => { el.style.opacity = '1'; });
    setTimeout(() => {
      el.style.opacity = '0';
      setTimeout(() => { el.remove(); }, 300);
    }, durationMs);

    return toast;
  }

  getQueue() { return [...this._queue]; }

  getDiagnostics() {
    return {
      component: 'ToastNotificationSystem',
      toastCount: this._toastCount,
      queueLength: this._queue.length,
      status: 'ACTIVE'
    };
  }
}

// ═══════════════════════════════════════════════════════════════════
//  PRESENTATION LAYER FACADE
// ═══════════════════════════════════════════════════════════════════
export class PresentationLayer {
  constructor(repo = dataRepository, services = serviceLayer, app = applicationLayer) {
    this._repo     = repo;
    this._services = services;
    this._app      = app;
    this._eventBus = repo.eventBus;
    this._initTime = Date.now();

    // Instantiate all UI components
    this.screenManager = new ScreenManagerUI(this._eventBus);
    this.hud           = new HUDView(this._eventBus);
    this.input         = new InputManagerUI(this._eventBus);
    this.toast         = new ToastNotificationSystem(this._eventBus);

    this._log('PresentationLayer initialized');
  }

  get tierId()    { return TIER_ID; }
  get tierColor() { return TIER_COLOR; }

  /** Bootstrap application — init audio, show main menu */
  boot() {
    this.screenManager.showScreen('main-menu');
    this.toast.show('🎮 Advanced Endless Runner — Ready!', 'info');
    this._log('Application booted');
  }

  /** Start a game session */
  startSession(heroId, worldId, mode = 'classic') {
    const ok = this._app.startRun(heroId, worldId, mode);
    if (!ok) {
      this.toast.show('Cannot start run in current state', 'error');
      return false;
    }
    this._services.audio.init();
    this.input.enable();
    this.hud.show();
    this.screenManager.showScreen('hud-active');
    return true;
  }

  /** End session and show game over screen */
  async endSession(runData) {
    const result = await this._app.finishRun(runData);
    this.input.disable();
    this.hud.hide();
    this.screenManager.showScreen('game-over');
    this.toast.show(`🏁 Run Finished! Score: ${runData.score?.toLocaleString()}`, 'success');
    return result;
  }

  /** Full diagnostics for all presentation components */
  getDiagnostics() {
    return {
      tier: TIER_ID,
      tierColor: TIER_COLOR,
      tierName: 'Client Presentation Layer',
      uptimeMs: Date.now() - this._initTime,
      dependsOn: [Tier1Metadata.id, Tier2Metadata.id, Tier3Metadata.id],
      components: {
        screenManager: this.screenManager.getDiagnostics(),
        hud:           this.hud.getDiagnostics(),
        input:         this.input.getDiagnostics(),
        toast:         this.toast.getDiagnostics()
      },
      status: 'HEALTHY'
    };
  }

  _log(msg, meta = {}) { console.log(`[${TIER_ID}] ${msg}`, meta); }
}

// ── Singleton Export ─────────────────────────────────────────────────
export const presentationLayer = new PresentationLayer(dataRepository, serviceLayer, applicationLayer);

// ── Tier Metadata Export ─────────────────────────────────────────────
export const Tier4Metadata = Object.freeze({
  id: TIER_ID,
  name: 'Client Presentation Layer',
  color: TIER_COLOR,
  responsibility: 'All UI rendering, HUD display, input handling, screen transitions, toasts',
  modules: ['ScreenManagerUI', 'HUDView', 'InputManagerUI', 'ToastNotificationSystem'],
  allowedDependencies: ['Tier1', 'Tier2', 'Tier3'],
  forbiddenDependencies: []
});
