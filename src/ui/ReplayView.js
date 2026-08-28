/**
 * ADVANCED ENDLESS RUNNER — REPLAY THEATER VIEW (EPIC 7)
 * Playback controls for recorded run highlights, speed scrubbing, telemetry inspection, and run export.
 */

export class ReplayView {
  constructor(saveData, onPlayHighlight) {
    this.saveData = saveData;
    this.onPlayHighlight = onPlayHighlight;

    this.container = document.getElementById('replays-list-container');
    this.replayPlayerModal = document.getElementById('replay-player-modal');
    this.replayScrubber = document.getElementById('replay-time-scrubber');
    this.replaySpeedBtn = document.getElementById('btn-replay-speed');
    this.replayStateBadge = document.getElementById('replay-state-badge');

    this.playbackSpeed = 1.0;
  }

  getMockReplays() {
    const hs = this.saveData.progression?.highScore || 248920;
    const dist = this.saveData.progression?.maxDistance || 12450;

    return [
      { id: 'rep_best', title: 'Personal Best Record Run', score: hs, distance: dist, hero: 'ARIA', world: 'Neo-Tokyo', timestamp: '2 hours ago', tags: ['🔥 High Score', '⚡ Flawless'] },
      { id: 'rep_duel', title: '1v1 Duel Sprint vs CyberBlade_99', score: 320500, distance: 3000, hero: 'KAEL', world: 'Orbital Star Station', timestamp: 'Yesterday', tags: ['🏆 Victory', '⚔️ PvP'] },
      { id: 'rep_clutch', title: 'Bioluminescent 10 Near-Miss Streak', score: 185000, distance: 4200, hero: 'NYX', world: 'Bioluminescent Abyss', timestamp: '3 days ago', tags: ['🎯 Acrobatic'] }
    ];
  }

  render() {
    const replays = this.getMockReplays();
    if (!this.container) return;

    this.container.innerHTML = replays.map((rep) => `
      <div class="selection-card replay-card" style="border-color: rgba(0,242,254,0.3);">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:8px;">
          <div>
            <h3 style="color:var(--neon-cyan); font-size:16px;">${rep.title}</h3>
            <div style="font-size:12px; color:var(--text-muted);">${rep.world} · ${rep.timestamp}</div>
          </div>
          <div style="display:flex; gap:6px;">
            ${rep.tags.map(t => `<span class="tag" style="font-size:10px;">${t}</span>`).join('')}
          </div>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; background:rgba(0,0,0,0.3); padding:10px 14px; border-radius:8px; margin-bottom:12px;">
          <div>Score: <b style="color:var(--neon-gold);">${rep.score.toLocaleString()}</b></div>
          <div>Distance: <b>${rep.distance.toLocaleString()}m</b></div>
          <div>Hero: <b style="color:var(--neon-magenta);">${rep.hero}</b></div>
        </div>

        <div style="display:flex; gap:10px;">
          <button class="btn btn-primary" style="flex:1; font-size:12px;" onclick="window.App.playReplayClip('${rep.id}')">
            ▶ WATCH HIGHLIGHT CLIP
          </button>
          <button class="btn btn-glass" style="font-size:12px;" onclick="window.App.exportReplayLog('${rep.id}')">
            💾 EXPORT LOG
          </button>
        </div>
      </div>
    `).join('');
  }

  openReplayPlayer(replayId) {
    const replays = this.getMockReplays();
    const rep = replays.find(r => r.id === replayId) || replays[0];

    if (this.replayPlayerModal) {
      this.replayPlayerModal.style.display = 'flex';
      const title = document.getElementById('replay-modal-title');
      if (title) title.innerText = `REPLAY: ${rep.title.toUpperCase()}`;
    }
  }

  closeReplayPlayer() {
    if (this.replayPlayerModal) {
      this.replayPlayerModal.style.display = 'none';
    }
  }
}
