/**
 * ADVANCED ENDLESS RUNNER — REPLAY RECORDER & GHOST RUNNER
 * Frame-accurate run recording and ghost playback interpolator.
 */

export class ReplayRecorder {
  constructor() {
    this.frames = [];
    this.isRecording = false;
    this.ghostPlaybackIndex = 0;
    this.activeGhostFrames = null;
  }

  startRecording() {
    this.frames = [];
    this.isRecording = true;
  }

  recordFrame(distance, x, y, isJumping, isSliding) {
    if (!this.isRecording) return;
    this.frames.push({
      d: Math.floor(distance),
      x: Math.round(x),
      y: Math.round(y),
      j: isJumping ? 1 : 0,
      s: isSliding ? 1 : 0
    });
  }

  stopRecording() {
    this.isRecording = false;
    return this.frames;
  }

  loadGhost(frames) {
    this.activeGhostFrames = frames && frames.length > 0 ? frames : null;
    this.ghostPlaybackIndex = 0;
  }

  getGhostPositionAtDistance(currentDistance) {
    if (!this.activeGhostFrames || this.activeGhostFrames.length === 0) return null;

    while (
      this.ghostPlaybackIndex < this.activeGhostFrames.length - 1 &&
      this.activeGhostFrames[this.ghostPlaybackIndex].d < currentDistance
    ) {
      this.ghostPlaybackIndex++;
    }

    return this.activeGhostFrames[this.ghostPlaybackIndex] || null;
  }
}
