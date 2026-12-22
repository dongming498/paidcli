/* PaidCLI Lab — CLI Launch Readiness Grader (pure logic, no dependencies).
 * Works in browsers as window.PaidCLIGrader and in Node via module.exports.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.PaidCLIGrader = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const CHECKS = Object.freeze([
    Object.freeze({
      id: 'readme',
      label: 'README explains install and usage',
      help: 'A new user can install the tool and run one real task without guessing.',
      fix: 'Add a quick-start: install command, first run, and one realistic example.'
    }),
    Object.freeze({
      id: 'license',
      label: 'LICENSE file with clear terms',
      help: 'People can see how they may use and redistribute the tool.',
      fix: 'Add a LICENSE file and link it from the README and package metadata.'
    }),
    Object.freeze({
      id: 'metadata',
      label: 'Package metadata is complete',
      help: 'Name, semantic version, description, license, and repository are filled in.',
      fix: 'Fill in name, version, description, license, and repository in package.json.'
    }),
    Object.freeze({
      id: 'entrypoint',
      label: 'A single runnable CLI entrypoint',
      help: 'There is one documented command that actually starts the tool.',
      fix: 'Expose one bin entrypoint and make sure it runs after a clean install.'
    }),
    Object.freeze({
      id: 'engine',
      label: 'Supported runtime is declared',
      help: 'The supported runtime range (for example engines.node) is explicit.',
      fix: 'Declare the supported runtime range, for example engines.node ">=20".'
    }),
    Object.freeze({
      id: 'tests',
      label: 'Tests run with one command',
      help: 'An automated suite exists and is wired to one script.',
      fix: 'Add a test script that runs a real automated suite.'
    }),
    Object.freeze({
      id: 'ci',
      label: 'CI runs the tests',
      help: 'Changes are tested automatically, not just on your laptop.',
      fix: 'Add a CI workflow that installs dependencies and runs the test command.'
    }),
    Object.freeze({
      id: 'docs',
      label: 'Buyer or contributor docs exist',
      help: 'There is documentation beyond the README: buying, using, or contributing.',
      fix: 'Add at least one real guide for buyers, users, or contributors.'
    }),
    Object.freeze({
      id: 'release',
      label: 'Release is automated or scripted',
      help: 'Packaging or publishing follows a repeatable step, not manual guesswork.',
      fix: 'Add a repeatable release or publishing script or workflow.'
    }),
    Object.freeze({
      id: 'boundaries',
      label: 'Publishing boundaries are defined',
      help: 'Ignore rules and an explicit package file allowlist keep secrets and junk out.',
      fix: 'Ignore .env/node_modules and use an explicit package files allowlist.'
    })
  ]);

  // A populated 60/100 Grade C sample: six basics are checked, four are open TODOs.
  const DEFAULT_CHECKED = Object.freeze(['readme', 'license', 'metadata', 'entrypoint', 'tests', 'ci']);
  const ALL_IDS = Object.freeze(CHECKS.map(function (c) { return c.id; }));

  const GRADE_BANDS = Object.freeze([
    Object.freeze({ grade: 'A', min: 90, headline: 'Launch-ready. Now prove it to buyers.' }),
    Object.freeze({ grade: 'B', min: 75, headline: 'Close. A few sharp edges left.' }),
    Object.freeze({ grade: 'C', min: 60, headline: 'Promising. The basics still leak.' }),
    Object.freeze({ grade: 'D', min: 40, headline: 'Not ready to charge yet.' }),
    Object.freeze({ grade: 'F', min: 0, headline: 'This would be a rough launch.' })
  ]);

  function normalize(checked) {
    const set = new Set();
    if (checked == null) return set;
    if (checked instanceof Set) {
      checked.forEach(function (v) { if (ALL_IDS.indexOf(v) !== -1) set.add(v); });
      return set;
    }
    if (Array.isArray(checked)) {
      // Accept either [id, id, ...] or boolean flags in CHECKS order.
      if (checked.length && typeof checked[0] === 'boolean') {
        checked.forEach(function (on, i) { if (on && CHECKS[i]) set.add(CHECKS[i].id); });
      } else {
        checked.forEach(function (v) { if (ALL_IDS.indexOf(v) !== -1) set.add(v); });
      }
      return set;
    }
    if (typeof checked === 'object') {
      Object.keys(checked).forEach(function (id) { if (checked[id] && ALL_IDS.indexOf(id) !== -1) set.add(id); });
    }
    return set;
  }

  function summaryFor(score, fixesCount) {
    if (fixesCount === 0) return 'No launch blockers. Time to show it to buyers.';
    if (score >= 90) return fixesCount + ' quick win' + (fixesCount === 1 ? '' : 's') + ' between you and 100.';
    if (score >= 75) return fixesCount + ' fix' + (fixesCount === 1 ? '' : 'es') + ' stand between you and launch-ready.';
    if (score >= 60) return fixesCount + ' fix' + (fixesCount === 1 ? '' : 'es') + ' stand between you and a cleaner launch.';
    if (score >= 40) return fixesCount + ' gap' + (fixesCount === 1 ? '' : 's') + ' to close before you ask for money.';
    return fixesCount + ' gap' + (fixesCount === 1 ? '' : 's') + ' to close. Start with the first one.';
  }

  function evaluate(checked) {
    const set = normalize(checked);
    const total = CHECKS.length;
    const checkedCount = set.size;
    const score = checkedCount * 10;
    const band = GRADE_BANDS.find(function (b) { return score >= b.min; });
    const fixes = CHECKS.filter(function (c) { return !set.has(c.id); }).map(function (c, i) {
      return Object.freeze({
        index: i + 1,
        checkIndex: CHECKS.indexOf(c) + 1,
        id: c.id,
        label: c.label,
        fix: c.fix
      });
    });
    return {
      score: score,
      checkedCount: checkedCount,
      total: total,
      grade: band.grade,
      headline: band.headline,
      summary: summaryFor(score, fixes.length),
      fixes: fixes,
      isComplete: checkedCount === total,
      isBlank: checkedCount === 0
    };
  }

  function formatActionList(result) {
    const r = result || evaluate([]);
    const lines = [];
    lines.push('CLI Launch Readiness: ' + r.score + '/100 · Grade ' + r.grade);
    lines.push(r.checkedCount + ' of ' + r.total + ' checks done — ' + r.headline);
    if (r.fixes.length) lines.push(r.summary);
    lines.push('');
    if (!r.fixes.length) {
      lines.push('No launch blockers. Time to show it to buyers.');
    } else {
      lines.push('Priority fixes:');
      r.fixes.forEach(function (f) {
        lines.push(String(f.index).padStart(2, '0') + '. ' + f.label + ' — ' + f.fix);
      });
    }
    lines.push('');
    lines.push('Self-assessment: paidcli.com/grader — not the actual CLI audit.');
    return lines.join('\n');
  }

  return {
    CHECKS: CHECKS,
    DEFAULT_CHECKED: DEFAULT_CHECKED,
    GRADE_BANDS: GRADE_BANDS,
    normalize: normalize,
    evaluate: evaluate,
    formatActionList: formatActionList
  };
});
