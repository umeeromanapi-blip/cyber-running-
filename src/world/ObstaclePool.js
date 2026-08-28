/**
 * ADVANCED ENDLESS RUNNER — ZERO-ALLOCATION OBJECT POOL
 * Re-uses hazards, coins, and power-up entities to eliminate Garbage Collection stutter.
 */

export class EntityPool {
  constructor(factoryFn, initialSize = 40) {
    this.factoryFn = factoryFn;
    this.pool = [];
    for (let i = 0; i < initialSize; i++) {
      this.pool.push(this.factoryFn());
    }
  }

  acquire() {
    return this.pool.length > 0 ? this.pool.pop() : this.factoryFn();
  }

  release(entity) {
    this.pool.push(entity);
  }
}
