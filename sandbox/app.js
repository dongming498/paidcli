/* PaidCLI License Policy Sandbox — DOM controller.
 * Uses window.LicensePolicy (./logic/policy.js). No dependencies, no network calls. */
(function () {
  'use strict';

  var doc = document;
  var LP = window.LicensePolicy;

  function byId(id) {
    return doc.getElementById(id);
  }

  function setText(el, text) {
    if (el) {
      el.textContent = text;
    }
  }

  var els = {
    device: byId('device-limit'),
    deviceOut: byId('device-limit-value'),
    grace: byId('grace-days'),
    graceOut: byId('grace-days-value'),
    list: byId('scenario-list'),
    reset: byId('reset-policy'),
    terminal: byId('terminal'),
    lines: byId('terminal-lines'),
    chip: byId('active-scenario'),
    badge: byId('verdict-badge'),
    headline: byId('result-headline'),
    explanation: byId('result-explanation'),
    plan: byId('meta-plan'),
    status: byId('meta-status'),
    exit: byId('meta-exit'),
    json: byId('policy-json'),
    copy: byId('copy-policy'),
    copyStatus: byId('copy-status'),
    mark: byId('brand-mark'),
    markFallback: byId('brand-fallback')
  };

  // Brand mark: ../assets/mark.svg may not exist locally — fall back to a text badge.
  function showMarkFallback() {
    if (els.mark) {
      els.mark.hidden = true;
    }
    if (els.markFallback) {
      els.markFallback.hidden = false;
    }
  }

  if (els.mark) {
    els.mark.addEventListener('error', showMarkFallback);
    if (els.mark.complete && els.mark.naturalWidth === 0) {
      showMarkFallback();
    }
  }

  if (!LP || typeof LP.evaluateScenario !== 'function' || !els.device || !els.grace || !els.list) {
    if (els.lines) {
      els.lines.textContent = '';
      var msg = doc.createElement('div');
      msg.className = 'line fail';
      msg.textContent = 'Policy engine failed to load (./logic/policy.js). Open index.html from the sandbox folder.';
      els.lines.appendChild(msg);
    }
    setText(els.headline, 'Simulation unavailable');
    return;
  }

  var LIMITS = LP.LIMITS;
  var SCENARIOS = LP.SCENARIOS;
  var buttons = {};
  var copyTimer = null;

  var state = {
    deviceLimit: LIMITS.deviceLimit.default,
    graceDays: LIMITS.graceDays.default,
    scenarioId: SCENARIOS.length ? SCENARIOS[0].id : 'fourth-device'
  };

  /* ---------- rendering ---------- */

  function setRangeFill(input) {
    var min = Number(input.min);
    var max = Number(input.max);
    var value = Number(input.value);
    var pct = max > min ? ((value - min) / (max - min)) * 100 : 0;
    input.style.setProperty('--pct', pct + '%');
  }

  function toneFor(line) {
    if (line.charAt(0) === '$') {
      return 'cmd';
    }
    if (/^exit:\s*0/.test(line) || /^plan:\s*pro/.test(line)) {
      return 'ok';
    }
    if (/^exit:\s*1/.test(line) || /^plan:\s*free/.test(line)) {
      return 'fail';
    }
    if (/(denied|failed|expired|rejected|blocked|cleared|inactive|reached)/i.test(line)) {
      return 'warn';
    }
    return 'info';
  }

  // Builds one terminal line with textContent only — no HTML injection.
  function renderLine(line) {
    var el = doc.createElement('div');
    el.className = 'line ' + toneFor(line);

    if (line.charAt(0) === '$') {
      el.textContent = line;
      return el;
    }

    var match = /^([^:]+):\s*(.*)$/.exec(line);
    if (match) {
      var key = doc.createElement('span');
      key.className = 'k';
      key.textContent = match[1] + ':';
      var value = doc.createElement('span');
      value.className = 'v';
      value.textContent = match[2];
      el.appendChild(key);
      el.appendChild(doc.createTextNode(' '));
      el.appendChild(value);
      return el;
    }

    el.textContent = line;
    return el;
  }

  function readPolicy() {
    var policy = LP.normalizePolicy({
      deviceLimit: els.device.value,
      graceDays: els.grace.value
    });
    state.deviceLimit = policy.deviceLimit;
    state.graceDays = policy.graceDays;
    return policy;
  }

  function render() {
    var policy = readPolicy();
    var result = LP.evaluateScenario(policy, state.scenarioId);

    // Slider read-outs
    var deviceText = policy.deviceLimit + (policy.deviceLimit === 1 ? ' device' : ' devices');
    var graceText = policy.graceDays + (policy.graceDays === 1 ? ' day' : ' days');
    setText(els.deviceOut, deviceText);
    setText(els.graceOut, graceText);
    els.device.setAttribute('aria-valuetext', deviceText);
    els.grace.setAttribute('aria-valuetext', graceText);
    setRangeFill(els.device);
    setRangeFill(els.grace);

    // Per-scenario outcome hints under the current policy
    LP.evaluateAll(policy).forEach(function (item) {
      var entry = buttons[item.scenarioId];
      if (!entry) {
        return;
      }
      var isPro = item.verdict === 'pro';
      entry.out.textContent = isPro ? 'Pro' : 'Free';
      entry.out.className = 'scenario-out ' + (isPro ? 'is-pro' : 'is-free');
      var isActive = item.scenarioId === state.scenarioId;
      entry.btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      entry.btn.classList.toggle('is-active', isActive);
    });

    // Simulated terminal output
    els.lines.textContent = '';
    result.lines.forEach(function (line) {
      els.lines.appendChild(renderLine(line));
    });

    // Verdict
    var pro = result.verdict === 'pro';
    setText(els.badge, pro ? 'Pro' : 'Free');
    els.badge.className = 'badge ' + (pro ? 'is-pro' : 'is-free');
    setText(els.headline, result.headline);
    setText(els.explanation, result.explanation);
    setText(els.plan, result.plan);
    setText(els.status, result.status);
    setText(els.exit, String(result.exitCode));
    els.exit.className = result.exitCode === 0 ? 'is-ok' : 'is-fail';
    if (els.terminal) {
      els.terminal.setAttribute('data-verdict', result.verdict);
    }
    if (buttons[state.scenarioId]) {
      setText(els.chip, buttons[state.scenarioId].label);
    }

    // Policy JSON
    setText(els.json, LP.policyToJson(policy));
  }

  /* ---------- scenarios ---------- */

  function selectScenario(id) {
    if (!buttons[id]) {
      return;
    }
    if (state.scenarioId !== id) {
      trackEvent('sandbox-scenario-' + id, 'Sandbox scenario: ' + id);
    }
    state.scenarioId = id;
    render();
  }

  function buildScenarios() {
    els.list.textContent = '';
    SCENARIOS.forEach(function (scenario) {
      var btn = doc.createElement('button');
      btn.type = 'button';
      btn.className = 'scenario';
      btn.setAttribute('data-scenario', scenario.id);
      btn.setAttribute('aria-pressed', 'false');

      var label = doc.createElement('span');
      label.className = 'scenario-label';
      label.textContent = scenario.label;

      var out = doc.createElement('span');
      out.className = 'scenario-out';
      out.textContent = '';

      btn.appendChild(label);
      btn.appendChild(out);
      btn.addEventListener('click', function () {
        selectScenario(scenario.id);
      });

      els.list.appendChild(btn);
      buttons[scenario.id] = { btn: btn, out: out, label: scenario.label };
    });

    // Arrow keys move through the scenario list (Tab/Enter/Space work natively).
    els.list.addEventListener('keydown', function (event) {
      var ids = SCENARIOS.map(function (s) {
        return s.id;
      });
      var active = doc.activeElement && doc.activeElement.getAttribute
        ? doc.activeElement.getAttribute('data-scenario')
        : null;
      var current = ids.indexOf(active);
      if (current < 0) {
        return;
      }
      var next = -1;
      if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
        next = (current + 1) % ids.length;
      } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
        next = (current - 1 + ids.length) % ids.length;
      } else if (event.key === 'Home') {
        next = 0;
      } else if (event.key === 'End') {
        next = ids.length - 1;
      }
      if (next < 0) {
        return;
      }
      event.preventDefault();
      buttons[ids[next]].btn.focus();
      selectScenario(ids[next]);
    });
  }

  /* ---------- copy policy JSON ---------- */

  function legacyCopy(text) {
    var ta = null;
    try {
      ta = doc.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      doc.body.appendChild(ta);
      ta.focus();
      ta.select();
      var ok = typeof doc.execCommand === 'function' && doc.execCommand('copy');
      return !!ok;
    } catch (err) {
      return false;
    } finally {
      if (ta && ta.parentNode) {
        ta.parentNode.removeChild(ta);
      }
    }
  }

  function copyText(text, done) {
    var settled = false;
    function finish(ok) {
      if (settled) {
        return;
      }
      settled = true;
      done(ok);
    }
    try {
      var clipboard = window.navigator && window.navigator.clipboard;
      if (clipboard && typeof clipboard.writeText === 'function') {
        var pending = clipboard.writeText(text);
        if (pending && typeof pending.then === 'function') {
          pending.then(
            function () {
              finish(true);
            },
            function () {
              finish(legacyCopy(text));
            }
          );
          return;
        }
      }
    } catch (err) {
      // fall through to the textarea fallback
    }
    finish(legacyCopy(text));
  }

  function selectJsonText() {
    try {
      var range = doc.createRange();
      range.selectNodeContents(els.json);
      var selection = window.getSelection();
      if (selection) {
        selection.removeAllRanges();
        selection.addRange(range);
      }
    } catch (err) {
      // selection is a convenience only
    }
  }

  function setCopyState(label, statusText, statusClass, buttonClass, timeoutMs) {
    if (copyTimer) {
      window.clearTimeout(copyTimer);
      copyTimer = null;
    }
    setText(els.copy, label);
    if (buttonClass) {
      els.copy.classList.add(buttonClass);
    }
    setText(els.copyStatus, statusText);
    els.copyStatus.className = 'copy-status ' + statusClass;
    copyTimer = window.setTimeout(function () {
      setText(els.copy, 'Copy policy JSON');
      els.copy.classList.remove('is-copied');
      copyTimer = null;
    }, timeoutMs);
  }

  function handleCopy() {
    var text = els.json.textContent || '';
    copyText(text, function (ok) {
      if (ok) {
        setCopyState('Copied ✓', 'Policy JSON copied to clipboard.', 'is-ok', 'is-copied', 1600);
        trackEvent('copy-policy-json', 'Sandbox: Copied policy JSON');
        return;
      }
      selectJsonText();
      setCopyState('Copy failed — select the text above', 'Copy failed — select the text above and press Ctrl/Cmd+C.', 'is-fail', null, 2600);
    });
  }

  function trackEvent(name, title) {
    try {
      if (window.goatcounter && typeof window.goatcounter.count === 'function') {
        window.goatcounter.count({ path: name, title: title, event: true });
      }
    } catch (e) {}
  }

  /* ---------- wiring ---------- */

  els.device.addEventListener('input', render);
  els.device.addEventListener('change', render);
  els.grace.addEventListener('input', render);
  els.grace.addEventListener('change', render);

  if (els.reset) {
    els.reset.addEventListener('click', function () {
      els.device.value = String(LIMITS.deviceLimit.default);
      els.grace.value = String(LIMITS.graceDays.default);
      render();
    });
  }

  if (els.copy) {
    els.copy.addEventListener('click', handleCopy);
  }

  buildScenarios();
  render();
})();
