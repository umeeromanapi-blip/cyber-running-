/**
 * ADVANCED ENDLESS RUNNER — UNIFIED INPUT CONTROLLER
 * Hardware abstraction layer for Keyboard, Touch Swipes, and Gamepad.
 */

export class InputManager {
  constructor(playerController, onPauseToggle) {
    this.player = playerController;
    this.onPauseToggle = onPauseToggle;
    this.touchStartX = 0;
    this.touchStartY = 0;

    this.bindKeyboard();
    this.bindTouch();
  }

  bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        this.player.switchLane(-1);
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        this.player.switchLane(1);
      } else if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') {
        this.player.jump();
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        this.player.slide();
      } else if (e.code === 'KeyP' || e.code === 'Escape') {
        if (this.onPauseToggle) this.onPauseToggle();
      }
    });
  }

  bindTouch() {
    window.addEventListener('touchstart', (e) => {
      this.touchStartX = e.touches[0].clientX;
      this.touchStartY = e.touches[0].clientY;
    }, { passive: true });

    window.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - this.touchStartX;
      const dy = e.changedTouches[0].clientY - this.touchStartY;
      const absDx = Math.abs(dx);
      const absDy = Math.abs(dy);

      if (Math.max(absDx, absDy) > 28) {
        if (absDx > absDy) {
          if (dx > 0) this.player.switchLane(1);
          else this.player.switchLane(-1);
        } else {
          if (dy < 0) this.player.jump();
          else this.player.slide();
        }
      }
    }, { passive: true });
  }
}
