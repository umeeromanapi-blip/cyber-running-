/**
 * ADVANCED ENDLESS RUNNER — EPIC 6 NODE.JS TEST RUNNER
 */

import { Epic6TestFramework, registerEpic6Tests } from './epic6_tests.js';

// Setup Mock Window / LocalStorage for Node Environment
globalThis.window = globalThis;
globalThis.performance = globalThis.performance || { now: () => Date.now() };

async function run() {
  console.log('\x1b[36m===============================================================\x1b[0m');
  console.log('\x1b[1m\x1b[33m  EPIC 6 (LIVEOPS & BATTLE PASS) — TEST SUITE EXECUTION        \x1b[0m');
  console.log('\x1b[36m===============================================================\x1b[0m\n');

  const tf = new Epic6TestFramework();
  registerEpic6Tests(tf);

  const summary = await tf.runAll((res) => {
    const symbol = res.status === 'PASSED' ? '\x1b[32m[PASS ✓]\x1b[0m' : '\x1b[31m[FAIL ✗]\x1b[0m';
    console.log(`${symbol} \x1b[35m[${res.id}]\x1b[0m ${res.name} \x1b[90m(${res.ms}ms)\x1b[0m`);
    if (res.error) {
      console.log(`       \x1b[31mError: ${res.error}\x1b[0m`);
    }
  });

  console.log('\n\x1b[36m===============================================================\x1b[0m');
  console.log(`  \x1b[1mTOTAL TESTS:\x1b[0m  ${summary.total}`);
  console.log(`  \x1b[32mPASSED:\x1b[0m       ${summary.passed}`);
  console.log(`  \x1b[31mFAILED:\x1b[0m       ${summary.failed}`);
  console.log('\x1b[36m===============================================================\x1b[0m');

  if (summary.failed === 0) {
    console.log('\n\x1b[32m\x1b[1m>>> ALL 10 EPIC 6 TESTS PASSED 100% VERIFICATION! <<<\x1b[0m\n');
  } else {
    console.error('\n\x1b[31m\x1b[1m>>> SOME EPIC 6 TESTS FAILED! <<<\x1b[0m\n');
  }
}

run();
