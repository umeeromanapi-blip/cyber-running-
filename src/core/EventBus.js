/**
 * ADVANCED ENDLESS RUNNER — TYPED EVENT BUS (PHASE 3 MASTER EDITION)
 * Decoupled event broker for publish/subscribe subsystem communication.
 */

class EventBusRegistry {
  constructor() {
    this.listeners = new Map();
  }

  /**
   * Subscribe to an event
   * @param {string} event 
   * @param {Function} callback 
   */
  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event).add(callback);
    return () => this.off(event, callback);
  }

  /**
   * Unsubscribe from an event
   * @param {string} event 
   * @param {Function} callback 
   */
  off(event, callback) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).delete(callback);
    }
  }

  /**
   * Emit an event to all subscribers
   * @param {string} event 
   * @param {any} data 
   */
  emit(event, data) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).forEach((cb) => {
        try {
          cb(data);
        } catch (err) {
          console.error(`Error in EventBus listener for event "${event}":`, err);
        }
      });
    }
  }

  /**
   * Clear all registered listeners
   */
  clear() {
    this.listeners.clear();
  }
}

export const EventBus = new EventBusRegistry();

// Standard Game Event Types Constants (Phases 1, 2, and 3)
export const GameEvents = Object.freeze({
  GAME_START: 'GAME_START',
  GAME_PAUSE: 'GAME_PAUSE',
  GAME_RESUME: 'GAME_RESUME',
  GAME_OVER: 'GAME_OVER',
  PLAYER_JUMP: 'PLAYER_JUMP',
  PLAYER_SLIDE: 'PLAYER_SLIDE',
  PLAYER_LANE_CHANGE: 'PLAYER_LANE_CHANGE',
  PLAYER_HIT: 'PLAYER_HIT',
  PLAYER_REVIVE: 'PLAYER_REVIVE',
  COIN_COLLECTED: 'COIN_COLLECTED',
  POWERUP_COLLECTED: 'POWERUP_COLLECTED',
  POWERUP_EXPIRED: 'POWERUP_EXPIRED',
  NEAR_MISS: 'NEAR_MISS',
  DDA_ALERT: 'DDA_ALERT',
  SCORE_UPDATE: 'SCORE_UPDATE',
  WALLET_UPDATE: 'WALLET_UPDATE',
  SCREEN_SHAKE: 'SCREEN_SHAKE',
  // Phase 3 Additions:
  DUEL_UPDATE: 'DUEL_UPDATE',
  DUEL_FINISH: 'DUEL_FINISH',
  TOURNAMENT_UPDATE: 'TOURNAMENT_UPDATE',
  BATTLEPASS_TIER_UP: 'BATTLEPASS_TIER_UP',
  DAILY_REWARD_CLAIMED: 'DAILY_REWARD_CLAIMED'
});
