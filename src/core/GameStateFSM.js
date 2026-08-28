/**
 * ADVANCED ENDLESS RUNNER — APPLICATION STATE MACHINE (FSM)
 * Controls game states, transitions, and execution flow.
 */

export const States = Object.freeze({
  BOOT: 'BOOT',
  MENU: 'MENU',
  RUNNING: 'RUNNING',
  PAUSED: 'PAUSED',
  REVIVING: 'REVIVING',
  GAMEOVER: 'GAMEOVER'
});

export class GameStateFSM {
  constructor() {
    this.currentState = States.BOOT;
    this.previousState = null;
    this.listeners = [];
  }

  getState() {
    return this.currentState;
  }

  is(state) {
    return this.currentState === state;
  }

  onStateChange(callback) {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter((cb) => cb !== callback);
    };
  }

  transitionTo(newState, context = {}) {
    if (this.currentState === newState) return false;

    // Validate Valid State Transitions
    const validTransitions = {
      [States.BOOT]: [States.MENU],
      [States.MENU]: [States.RUNNING, States.MENU],
      [States.RUNNING]: [States.PAUSED, States.REVIVING, States.GAMEOVER],
      [States.PAUSED]: [States.RUNNING, States.MENU],
      [States.REVIVING]: [States.RUNNING, States.GAMEOVER],
      [States.GAMEOVER]: [States.RUNNING, States.MENU]
    };

    const allowed = validTransitions[this.currentState];
    if (!allowed || !allowed.includes(newState)) {
      console.warn(`Illegal state transition from ${this.currentState} to ${newState}`);
      return false;
    }

    this.previousState = this.currentState;
    this.currentState = newState;

    this.listeners.forEach((cb) => cb(this.currentState, this.previousState, context));
    return true;
  }
}
