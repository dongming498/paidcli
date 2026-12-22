'use strict';
const assert = require('node:assert/strict');
const LP = require('../logic/policy.js');
let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log('ok ' + passed + ' - ' + name);
}

test('defaults are deviceLimit 3 and graceDays 7', () => {
  assert.deepEqual(LP.normalizePolicy(), { deviceLimit: 3, graceDays: 7 });
  assert.equal(LP.LIMITS.deviceLimit.default, 3);
  assert.equal(LP.LIMITS.graceDays.default, 7);
  assert.equal(LP.LIMITS.validationTtlHours, 24);
});

test('normalizePolicy clamps and rounds numeric and string values', () => {
  assert.deepEqual(LP.normalizePolicy({ deviceLimit: 0, graceDays: 99 }), { deviceLimit: 1, graceDays: 14 });
  assert.deepEqual(LP.normalizePolicy({ deviceLimit: 3.6, graceDays: 7.4 }), { deviceLimit: 4, graceDays: 7 });
  assert.deepEqual(LP.normalizePolicy({ deviceLimit: '5', graceDays: '2' }), { deviceLimit: 5, graceDays: 2 });
  assert.deepEqual(LP.normalizePolicy({ deviceLimit: 'abc', graceDays: null }), { deviceLimit: 3, graceDays: 7 });
  assert.deepEqual(LP.normalizePolicy({ deviceLimit: NaN, graceDays: Infinity }), { deviceLimit: 3, graceDays: 7 });
  assert.deepEqual(LP.normalizePolicy(null), { deviceLimit: 3, graceDays: 7 });
});

test('fourth-device is blocked at limit 3 and allowed at limit 4+', () => {
  const blocked = LP.evaluateScenario({ deviceLimit: 3, graceDays: 7 }, 'fourth-device');
  assert.equal(blocked.verdict, 'free');
  assert.equal(blocked.plan, 'free');
  assert.equal(blocked.status, 'blocked');
  assert.equal(blocked.exitCode, 1);
  assert.match(blocked.explanation, /device limit of 3/);
  assert.match(blocked.lines.join('\n'), /limit 3/);
  const allowed = LP.evaluateScenario({ deviceLimit: 4, graceDays: 7 }, 'fourth-device');
  assert.equal(allowed.verdict, 'pro');
  assert.equal(allowed.plan, 'pro');
  assert.equal(allowed.status, 'active');
  assert.equal(allowed.exitCode, 0);
  assert.match(allowed.explanation, /device limit of 4/);
  assert.match(allowed.lines.join('\n'), /limit 4/);
});

test('replace-laptop is always allowed by freeing the old slot', () => {
  for (const deviceLimit of [1, 3, 5]) {
    const r = LP.evaluateScenario({ deviceLimit, graceDays: 7 }, 'replace-laptop');
    assert.equal(r.verdict, 'pro');
    assert.equal(r.status, 'active');
    assert.equal(r.exitCode, 0);
  }
});

test('offline day 5 respects graceDays with inclusive boundary', () => {
  assert.equal(LP.evaluateScenario({ deviceLimit: 3, graceDays: 7 }, 'offline-day-5').verdict, 'pro');
  assert.equal(LP.evaluateScenario({ deviceLimit: 3, graceDays: 7 }, 'offline-day-5').status, 'active-offline');
  assert.equal(LP.evaluateScenario({ deviceLimit: 3, graceDays: 7 }, 'offline-day-5').exitCode, 0);
  assert.equal(LP.evaluateScenario({ deviceLimit: 3, graceDays: 5 }, 'offline-day-5').verdict, 'pro');
  const denied = LP.evaluateScenario({ deviceLimit: 3, graceDays: 4 }, 'offline-day-5');
  assert.equal(denied.verdict, 'free');
  assert.equal(denied.status, 'none');
  assert.equal(denied.exitCode, 1);
  assert.match(denied.explanation, /grace of 4 days/);
  assert.match(denied.lines.join('\n'), /grace of 4 days/);
});

test('offline day 10 respects graceDays with inclusive boundary', () => {
  const denied = LP.evaluateScenario({ deviceLimit: 3, graceDays: 7 }, 'offline-day-10');
  assert.equal(denied.verdict, 'free');
  assert.equal(denied.exitCode, 1);
  assert.equal(LP.evaluateScenario({ deviceLimit: 3, graceDays: 10 }, 'offline-day-10').verdict, 'pro');
  const longGrace = LP.evaluateScenario({ deviceLimit: 3, graceDays: 14 }, 'offline-day-10');
  assert.equal(longGrace.verdict, 'pro');
  assert.equal(longGrace.status, 'active-offline');
  assert.equal(longGrace.exitCode, 0);
  assert.match(longGrace.lines.join('\n'), /within grace of 14 days/);
});

test('tampered cache and disabled license are always denied', () => {
  for (const policy of [{}, { deviceLimit: 1, graceDays: 1 }, { deviceLimit: 5, graceDays: 14 }]) {
    for (const id of ['tampered-cache', 'key-disabled']) {
      const r = LP.evaluateScenario(policy, id);
      assert.equal(r.verdict, 'free', id + ' verdict');
      assert.equal(r.plan, 'free');
      assert.equal(r.status, 'none');
      assert.equal(r.exitCode, 1);
      assert.equal(r.scenarioId, id);
      assert.match(r.explanation, /device limit \d+, offline grace \d+ days/);
    }
  }
  const tampered = LP.evaluateScenario({ deviceLimit: 3, graceDays: 12 }, 'tampered-cache');
  assert.match(tampered.lines.join('\n'), /grace of 12 days/);
  assert.match(tampered.explanation, /cannot extend/);
});

test('evaluateAll returns the six scenarios in order with valid shape', () => {
  const ids = LP.SCENARIOS.map((s) => s.id);
  assert.deepEqual(ids, ['fourth-device', 'replace-laptop', 'offline-day-5', 'offline-day-10', 'tampered-cache', 'key-disabled']);
  const results = LP.evaluateAll({});
  assert.equal(results.length, 6);
  results.forEach((r, i) => {
    assert.equal(r.scenarioId, ids[i]);
    assert.ok(['pro', 'free'].includes(r.verdict));
    assert.equal(r.plan, r.verdict);
    assert.ok(['active', 'active-offline', 'blocked', 'none'].includes(r.status));
    assert.ok(r.exitCode === 0 || r.exitCode === 1);
    assert.equal(typeof r.headline, 'string');
    assert.equal(typeof r.explanation, 'string');
    assert.ok(Array.isArray(r.lines) && r.lines.length > 0);
    assert.ok(r.lines.every((line) => typeof line === 'string'));
  });
});

test('policyToJson returns pretty JSON with policy and fixed TTL', () => {
  const json = LP.policyToJson({ deviceLimit: 9, graceDays: 2.6 });
  const parsed = JSON.parse(json);
  assert.deepEqual(parsed, { deviceLimit: 5, graceDays: 3, validationTtlHours: 24 });
  assert.ok(json.includes('\n  "deviceLimit": 5'));
});

test('unknown scenario throws an explicit error', () => {
  assert.throws(() => LP.evaluateScenario({}, 'nope'), /unknown scenario/);
});

test('JSON serialization round-trips for all results', () => {
  const out = LP.evaluateAll({ deviceLimit: 4, graceDays: 10 }).map((r) => JSON.parse(JSON.stringify(r)));
  assert.equal(out[0].verdict, 'pro');
  assert.equal(out[2].status, 'active-offline');
  assert.equal(out[3].status, 'active-offline');
  assert.equal(out[4].verdict, 'free');
  assert.equal(out[5].verdict, 'free');
});

console.log('\n' + passed + ' tests passed');
