/**
 * ADVANCED ENDLESS RUNNER — PROCEDURAL AUDIO SYNTHESIZER
 * Zero-asset Web Audio API synthesizer with adaptive BGM layering and dynamic SFX.
 */

import { EventBus, GameEvents } from '../core/EventBus.js';

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.bgmPlaying = false;
    this.bgmTimer = null;
    this.step = 0;

    this.bindEvents();
  }

  init() {
    if (!this.ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        this.ctx = new AudioContext();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  bindEvents() {
    EventBus.on(GameEvents.PLAYER_JUMP, () => this.playJump());
    EventBus.on(GameEvents.PLAYER_SLIDE, () => this.playSlide());
    EventBus.on(GameEvents.COIN_COLLECTED, () => this.playCoin());
    EventBus.on(GameEvents.POWERUP_COLLECTED, () => this.playPowerup());
    EventBus.on(GameEvents.NEAR_MISS, () => this.playNearMiss());
    EventBus.on(GameEvents.PLAYER_HIT, () => this.playHit());
    EventBus.on(GameEvents.GAME_START, () => this.startBGM());
    EventBus.on(GameEvents.GAME_OVER, () => this.stopBGM());
    EventBus.on(GameEvents.GAME_PAUSE, () => this.stopBGM());
    EventBus.on(GameEvents.GAME_RESUME, () => this.startBGM());
  }

  playTone(freq, type = 'sine', duration = 0.15, gainVal = 0.2) {
    if (!this.enabled || !this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      gain.gain.setValueAtTime(gainVal, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch (e) {}
  }

  playJump() {
    if (!this.enabled || !this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(180, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(540, this.ctx.currentTime + 0.18);
      gain.gain.setValueAtTime(0.25, this.ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.01, this.ctx.currentTime + 0.18);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.18);
    } catch (e) {}
  }

  playSlide() {
    this.playTone(120, 'sawtooth', 0.2, 0.15);
  }

  playCoin() {
    if (!this.enabled || !this.ctx) return;
    this.playTone(987.77, 'sine', 0.08, 0.2); // B5
    setTimeout(() => this.playTone(1318.51, 'sine', 0.12, 0.2), 60); // E6
  }

  playPowerup() {
    if (!this.enabled || !this.ctx) return;
    [330, 440, 550, 660, 880].forEach((freq, idx) => {
      setTimeout(() => this.playTone(freq, 'square', 0.15, 0.1), idx * 50);
    });
  }

  playHit() {
    this.playTone(60, 'sawtooth', 0.35, 0.4);
  }

  playNearMiss() {
    this.playTone(750, 'sine', 0.1, 0.25);
  }

  startBGM() {
    if (!this.enabled || !this.ctx || this.bgmPlaying) return;
    this.bgmPlaying = true;
    const bassNotes = [110, 110, 130.81, 146.83, 98, 98, 123.47, 130.81]; // Cyber synth bassline
    this.bgmTimer = setInterval(() => {
      if (!this.bgmPlaying || !this.enabled) return;
      const note = bassNotes[this.step % bassNotes.length];
      this.playTone(note, 'sawtooth', 0.18, 0.035);
      if (this.step % 4 === 0) {
        this.playTone(440, 'triangle', 0.08, 0.03);
      }
      this.step++;
    }, 220);
  }

  stopBGM() {
    this.bgmPlaying = false;
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}
