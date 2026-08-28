/**
 * ADVANCED ENDLESS RUNNER — NODE.JS AUTOMATED TEST RUNNER
 * Executes comprehensive unit & integration tests across all Agile Epics (EPIC-01 through EPIC-11).
 */

import { registerAllEpicTests, TestFramework } from './unit_tests.js';

// Setup Mock Window / LocalStorage for Node Environment
globalThis.window = globalThis;
globalThis.localStorage = {
  store: {},
  getItem(key) { return this.store[key] || null; },
  setItem(key, value) { this.store[key] = String(value); },
  removeItem(key) { delete this.store[key]; },
  clear() { this.store = {}; }
};

async function runTestExecution() {
  console.log('\x1b[36m===============================================================\x1b[0m');
  console.log('\x1b[1m\x1b[33m  CYBER RUNNER — ARCHITECTURE AUTOMATED TEST SUITE EXECUTION   \x1b[0m');
  console.log('\x1b[36m===============================================================\x1b[0m\n');

  const runner = new TestFramework();
  registerAllEpicTests(runner);

  const summary = await runner.runAll((result, current, total) => {
    const symbol = result.status === 'PASSED' ? '\x1b[32m[PASS ✓]\x1b[0m' : '\x1b[31m[FAIL ✗]\x1b[0m';
    const epic = `\x1b[35m[${result.epicId}]\x1b[0m`;
    console.log(`${symbol} ${epic} ${result.testName} \x1b[90m(${result.duration})\x1b[0m`);
    if (result.error) {
      console.log(`       \x1b[31mError: ${result.error}\x1b[0m`);
    }
  });

  console.log('\n\x1b[36m===============================================================\x1b[0m');
  console.log(`  \x1b[1mTOTAL TESTS:\x1b[0m  ${summary.total}`);
  console.log(`  \x1b[32mPASSED:\x1b[0m       ${summary.passed}`);
  console.log(`  \x1b[31mFAILED:\x1b[0m       ${summary.failed}`);
  console.log('\x1b[36m===============================================================\x1b[0m');

  if (summary.failed === 0) {
    console.log('\n\x1b[32m\x1b[1m>>> ALL ARCHITECTURAL EPICS PASSED 100% VERIFICATION! <<<\x1b[0m\n');
    process.exit(0);
  } else {
    console.error('\n\x1b[31m\x1b[1m>>> SOME TESTS FAILED! <<<\x1b[0m\n');
    process.exit(1);
  }
}

runTestExecution();
