/* PaidCLI License Policy Sandbox — pure policy engine (UMD, zero dependencies). */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else if (typeof define === 'function' && define.amd) {
    define([], factory);
  } else {
    var api = factory();
    root.LicensePolicy = api;
    if (typeof window !== 'undefined' && window && window !== root) {
      window.LicensePolicy = api;
    }
  }
})(typeof globalThis !== 'undefined' ? globalThis : typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var LIMITS = Object.freeze({
    deviceLimit: Object.freeze({ min: 1, max: 5, default: 3 }),
    graceDays: Object.freeze({ min: 1, max: 14, default: 7 }),
    validationTtlHours: 24
  });

  var SCENARIOS = Object.freeze([
    Object.freeze({ id: 'fourth-device', label: 'Add a 4th device' }),
    Object.freeze({ id: 'replace-laptop', label: 'Replace a laptop' }),
    Object.freeze({ id: 'offline-day-5', label: 'Offline · day 5' }),
    Object.freeze({ id: 'offline-day-10', label: 'Offline · day 10' }),
    Object.freeze({ id: 'tampered-cache', label: 'Edit the cache file' }),
    Object.freeze({ id: 'key-disabled', label: 'License disabled' })
  ]);

  var KEY_PLACEHOLDER = 'PAID-XXXX-XXXX-XXXX';
  var DEVICES_ALREADY_ACTIVE = 3;

  function normalizeField(value, rule) {
    var numeric;
    if (typeof value === 'number') {
      numeric = value;
    } else if (typeof value === 'string') {
      var trimmed = value.trim();
      if (trimmed === '') {
        return rule.default;
      }
      numeric = Number(trimmed);
    } else {
      return rule.default;
    }
    if (!isFinite(numeric)) {
      return rule.default;
    }
    var rounded = Math.round(numeric);
    if (rounded < rule.min) {
      return rule.min;
    }
    if (rounded > rule.max) {
      return rule.max;
    }
    return rounded;
  }

  function normalizePolicy(input) {
    var src = input !== null && typeof input === 'object' ? input : {};
    return {
      deviceLimit: normalizeField(src.deviceLimit, LIMITS.deviceLimit),
      graceDays: normalizeField(src.graceDays, LIMITS.graceDays)
    };
  }

  function policySummary(p) {
    return 'Current policy: device limit ' + p.deviceLimit + ', offline grace ' + p.graceDays + ' days.';
  }

  function makeResult(p, scenarioId, verdict, status, exitCode, headline, explanation, lines) {
    return {
      scenarioId: scenarioId,
      verdict: verdict,
      plan: verdict,
      status: status,
      exitCode: exitCode,
      headline: headline,
      explanation: explanation + ' ' + policySummary(p),
      lines: lines
    };
  }

  function evalFourthDevice(p) {
    var limit = p.deviceLimit;
    if (limit >= 4) {
      var allowedLines = [
        '$ paidcli license activate ' + KEY_PLACEHOLDER,
        'devices active: ' + DEVICES_ALREADY_ACTIVE,
        'device limit: ' + limit + ' — slot available',
        'activating this device... ok',
        'plan: pro',
        'status: active',
        'source: device-limit',
        'reason: 4th device allowed — device limit ' + limit + ' has a free slot',
        'exit: 0'
      ];
      return makeResult(p, 'fourth-device', 'pro', 'active', 0,
        '4th device activated — limit ' + limit + ' leaves room',
        'Three devices are already active, and your device limit of ' + limit + ' leaves a free slot for the 4th device.',
        allowedLines);
    }
    var blockedLines = [
      '$ paidcli license activate ' + KEY_PLACEHOLDER,
      'devices active: ' + DEVICES_ALREADY_ACTIVE,
      'device limit: ' + limit + ' — limit reached',
      'activating this device... denied',
      'plan: free',
      'status: blocked',
      'source: device-limit',
      'reason: device limit ' + limit + ' reached — 4th device blocked',
      'exit: 1'
    ];
    return makeResult(p, 'fourth-device', 'free', 'blocked', 1,
      '4th device blocked — limit ' + limit + ' reached',
      'Three devices are already active, so the 4th device is blocked: your device limit of ' + limit + ' is reached.',
      blockedLines);
  }

  function evalReplaceLaptop(p) {
    var limit = p.deviceLimit;
    var lines = [
      '$ paidcli license deactivate ' + KEY_PLACEHOLDER + ' --device old-laptop',
      'deactivated: old-laptop — slot freed',
      '$ paidcli license activate ' + KEY_PLACEHOLDER + ' --device new-laptop',
      'activated: new-laptop',
      'device limit: ' + limit + ' — swap reuses the freed slot',
      'plan: pro',
      'status: active',
      'source: device-swap',
      'reason: old device deactivated first — slot freed under device limit ' + limit,
      'exit: 0'
    ];
    return makeResult(p, 'replace-laptop', 'pro', 'active', 0,
      'Laptop replaced — old device deactivated first',
      'Deactivating the old device frees a slot, so the replacement laptop reuses it and activates as Pro under your device limit of ' + limit + '.',
      lines);
  }

  function evalOfflineDay(day, p) {
    var grace = p.graceDays;
    var scenarioId = 'offline-day-' + day;
    if (grace >= day) {
      var allowedLines = [
        '$ paidcli license status --offline',
        'cached license: ' + KEY_PLACEHOLDER + ' (validated online ' + day + ' days ago)',
        'offline days: ' + day + ' — within ' + grace + '-day grace window',
        'plan: pro',
        'status: active-offline',
        'source: offline-grace',
        'reason: offline ' + day + ' days within grace of ' + grace + ' days',
        'exit: 0'
      ];
      return makeResult(p, scenarioId, 'pro', 'active-offline', 0,
        'Active offline on day ' + day + ' — within ' + grace + '-day grace',
        'You have been offline for ' + day + ' days, which is within your offline grace of ' + grace + ' days, so the cached Pro entitlement keeps working.',
        allowedLines);
    }
    var deniedLines = [
      '$ paidcli license status --offline',
      'cached license: ' + KEY_PLACEHOLDER + ' (validated online ' + day + ' days ago)',
      'offline days: ' + day + ' — beyond ' + grace + '-day grace window (expired)',
      'cached entitlement: expired — cached entitlements stop working after the window',
      'plan: free',
      'status: none',
      'source: offline-grace',
      'reason: offline ' + day + ' days exceeds grace of ' + grace + ' days',
      'exit: 1'
    ];
    return makeResult(p, scenarioId, 'free', 'none', 1,
      'Offline grace expired — day ' + day + ' exceeds ' + grace + '-day grace',
      'You have been offline for ' + day + ' days, which exceeds your offline grace of ' + grace + ' days; cached entitlements stop working after the window, so the CLI falls back to Free.',
      deniedLines);
  }

  function evalTamperedCache(p) {
    var grace = p.graceDays;
    var lines = [
      '$ paidcli license verify --cache ~/.paidcli/license.cache',
      'cache file: ~/.paidcli/license.cache',
      'integrity check: failed — signature mismatch, the cache was edited',
      'offline grace: ' + grace + ' days — editing the cache cannot extend it',
      'cached entitlement: rejected',
      'plan: free',
      'status: none',
      'source: integrity-check',
      'reason: tamper check failed — an edited cache cannot extend grace of ' + grace + ' days',
      'exit: 1'
    ];
    return makeResult(p, 'tampered-cache', 'free', 'none', 1,
      'Tampered cache rejected — integrity check failed',
      'Editing the local cache fails the integrity check: a modified cache cannot extend your ' + grace + '-day offline grace, so the entitlement is rejected.',
      lines);
  }

  function evalKeyDisabled(p) {
    var limit = p.deviceLimit;
    var grace = p.graceDays;
    var lines = [
      '$ paidcli license refresh',
      'remote status check (simulated): HTTP 200 — license is inactive',
      'active-state check: failed — license disabled',
      'product check: failed — no active entitlement',
      'instance check: failed — device instance disabled',
      'cached Pro: cleared',
      'policy: device limit ' + limit + ', offline grace ' + grace + ' days — policy cannot override a disabled license',
      'plan: free',
      'status: none',
      'source: remote-check',
      'reason: license disabled — active-state, product and instance checks failed',
      'exit: 1'
    ];
    return makeResult(p, 'key-disabled', 'free', 'none', 1,
      'License disabled — cached Pro cleared',
      'The license was disabled remotely: an HTTP 200 response from Creem can still mean an inactive license, the active-state, product and instance checks all fail, and the cached Pro entitlement is cleared.',
      lines);
  }

  function evaluateScenario(policy, scenarioId) {
    var p = normalizePolicy(policy);
    switch (scenarioId) {
      case 'fourth-device':
        return evalFourthDevice(p);
      case 'replace-laptop':
        return evalReplaceLaptop(p);
      case 'offline-day-5':
        return evalOfflineDay(5, p);
      case 'offline-day-10':
        return evalOfflineDay(10, p);
      case 'tampered-cache':
        return evalTamperedCache(p);
      case 'key-disabled':
        return evalKeyDisabled(p);
      default:
        throw new Error(
          'LicensePolicy.evaluateScenario: unknown scenario "' + String(scenarioId) + '". Expected one of: ' +
          SCENARIOS.map(function (s) { return s.id; }).join(', ') + '.'
        );
    }
  }

  function evaluateAll(policy) {
    return SCENARIOS.map(function (scenario) {
      return evaluateScenario(policy, scenario.id);
    });
  }

  function policyToJson(policy) {
    var p = normalizePolicy(policy);
    return JSON.stringify({
      deviceLimit: p.deviceLimit,
      graceDays: p.graceDays,
      validationTtlHours: LIMITS.validationTtlHours
    }, null, 2);
  }

  return {
    LIMITS: LIMITS,
    SCENARIOS: SCENARIOS,
    normalizePolicy: normalizePolicy,
    evaluateScenario: evaluateScenario,
    evaluateAll: evaluateAll,
    policyToJson: policyToJson
  };
});
