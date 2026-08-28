/**
 * ADVANCED ENDLESS RUNNER — MULTIPLAYER WEBSOCKET LIVE DUEL HUB
 * Simulates real-time 1v1 asynchronous & synchronous Duel matchmaking, rival telemetry streaming, and lead tracking.
 */

import { EventBus, GameEvents } from '../core/EventBus.js';

export class MultiplayerSocketHub {
  constructor() {
    this.isConnected = true;
    this.activeDuel = null;
    this.telemetryInterval = null;
    this.rivalsRoster = [
      { id: 'rival_01', name: 'CyberBlade_99', rank: 12, rating: 1450, character: 'kael', skillFactor: 1.0 },
      { id: 'rival_02', name: 'Aria_Phantom', rank: 8, rating: 1680, character: 'aria', skillFactor: 1.15 },
      { id: 'rival_03', name: 'HyperNova_X', rank: 4, rating: 1920, character: 'nyx', skillFactor: 1.3 },
      { id: 'rival_04', name: 'Vanguard_Apex', rank: 2, rating: 2250, character: 'vanguard', skillFactor: 1.45 }
    ];
  }

  /**
   * Find a duel match against a ranked rival
   */
  async findMatch(playerTrophies = 500) {
    // Select matched rival
    const matchedRival = this.rivalsRoster[Math.floor(Math.random() * this.rivalsRoster.length)];

    return new Promise((resolve) => {
      setTimeout(() => {
        this.activeDuel = {
          duelId: 'duel_' + Math.random().toString(36).substr(2, 9),
          rival: matchedRival,
          targetDistance: 3000, // 3,000 meter sprint duel
          playerDistance: 0,
          rivalDistance: 0,
          rivalLane: 0,
          rivalIsJumping: false,
          rivalIsSliding: false,
          state: 'RUNNING' // 'RUNNING', 'VICTORY', 'DEFEAT'
        };
        resolve(this.activeDuel);
      }, 600);
    });
  }

  /**
   * Update duel frame tick
   * @param {number} dt Delta time
   * @param {number} playerDistance Current player distance in meters
   * @param {number} playerSpeed Current player speed
   * @returns {Object} Live duel telemetry state
   */
  updateDuelTelemetry(dt, playerDistance, playerSpeed) {
    if (!this.activeDuel || this.activeDuel.state !== 'RUNNING') return null;

    this.activeDuel.playerDistance = playerDistance;

    // Simulate rival velocity with natural fluctuations and hazard evasions
    const rivalBaseSpeed = playerSpeed * (0.95 + Math.random() * 0.1) * (this.activeDuel.rival.skillFactor * 0.95);
    this.activeDuel.rivalDistance += (rivalBaseSpeed * dt) * 0.06;

    // Simulate rival lane shifts and jump/slide state
    if (Math.random() < 0.03) {
      const lanes = [-1, 0, 1];
      this.activeDuel.rivalLane = lanes[Math.floor(Math.random() * lanes.length)];
    }
    if (Math.random() < 0.02) {
      this.activeDuel.rivalIsJumping = true;
      setTimeout(() => { if (this.activeDuel) this.activeDuel.rivalIsJumping = false; }, 800);
    } else if (Math.random() < 0.02) {
      this.activeDuel.rivalIsSliding = true;
      setTimeout(() => { if (this.activeDuel) this.activeDuel.rivalIsSliding = false; }, 700);
    }

    const deltaMeters = Math.round(this.activeDuel.playerDistance - this.activeDuel.rivalDistance);
    const playerProgress = Math.min(1.0, this.activeDuel.playerDistance / this.activeDuel.targetDistance);
    const rivalProgress = Math.min(1.0, this.activeDuel.rivalDistance / this.activeDuel.targetDistance);

    // Check finish line conditions
    if (this.activeDuel.playerDistance >= this.activeDuel.targetDistance) {
      this.activeDuel.state = 'VICTORY';
    } else if (this.activeDuel.rivalDistance >= this.activeDuel.targetDistance) {
      this.activeDuel.state = 'DEFEAT';
    }

    return {
      duelId: this.activeDuel.duelId,
      rival: this.activeDuel.rival,
      deltaMeters, // Positive = Player ahead, Negative = Rival ahead
      playerDistance: Math.round(this.activeDuel.playerDistance),
      rivalDistance: Math.round(this.activeDuel.rivalDistance),
      playerProgress,
      rivalProgress,
      rivalLane: this.activeDuel.rivalLane,
      rivalIsJumping: this.activeDuel.rivalIsJumping,
      rivalIsSliding: this.activeDuel.rivalIsSliding,
      targetDistance: this.activeDuel.targetDistance,
      state: this.activeDuel.state
    };
  }

  finishDuel() {
    const duel = this.activeDuel;
    this.activeDuel = null;
    return duel;
  }
}
