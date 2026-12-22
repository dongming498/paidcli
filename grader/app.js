(function () {
  'use strict';
  var G = window.PaidCLIGrader;
  if (!G) return;

  var state = new Set(G.DEFAULT_CHECKED);
  var checklist = document.getElementById('checklist');
  var scoreCard = document.getElementById('scoreCard');
  var scoreNum = document.getElementById('scoreNum');
  var gradePill = document.getElementById('gradePill');
  var barFill = document.getElementById('barFill');
  var scoreBar = document.getElementById('scoreBar');
  var countText = document.getElementById('countText');
  var percentText = document.getElementById('percentText');
  var scoreHeadline = document.getElementById('scoreHeadline');
  var scoreSummary = document.getElementById('scoreSummary');
  var copyBtn = document.getElementById('copyBtn');
  var copyLabel = document.getElementById('copyLabel');
  var copyFeedback = document.getElementById('copyFeedback');
  var fixCount = document.getElementById('fixCount');
  var fixList = document.getElementById('fixList');
  var fixEmpty = document.getElementById('fixEmpty');
  var resetBtn = document.getElementById('resetSample');
  var clearBtn = document.getElementById('clearAll');

  var inputs = new Map();
  var cards = new Map();
  var copyTimer = null;

  function buildChecklist() {
    G.CHECKS.forEach(function (check, idx) {
      var card = document.createElement('label');
      card.className = 'check-card';
      card.dataset.id = check.id;

      var input = document.createElement('input');
      input.type = 'checkbox';
      input.className = 'check-input';
      input.id = 'check-' + check.id;
      input.dataset.id = check.id;
      input.setAttribute('aria-describedby', 'help-' + check.id);

      var box = document.createElement('span');
      box.className = 'check-box';
      box.setAttribute('aria-hidden', 'true');

      var main = document.createElement('span');
      main.className = 'check-main';

      var top = document.createElement('span');
      top.className = 'check-top';

      var num = document.createElement('span');
      num.className = 'check-num';
      num.textContent = String(idx + 1).padStart(2, '0');
      num.setAttribute('aria-hidden', 'true');

      var name = document.createElement('span');
      name.className = 'check-name';
      name.textContent = check.label;

      var pill = document.createElement('span');
      pill.className = 'status-pill';
      pill.setAttribute('aria-hidden', 'true');
      pill.textContent = 'TODO';

      var help = document.createElement('span');
      help.className = 'check-help';
      help.id = 'help-' + check.id;
      help.textContent = check.help;

      top.appendChild(num);
      top.appendChild(name);
      top.appendChild(pill);
      main.appendChild(top);
      main.appendChild(help);
      card.appendChild(input);
      card.appendChild(box);
      card.appendChild(main);

      input.addEventListener('change', function () {
        if (input.checked) state.add(check.id);
        else state.delete(check.id);
        render();
      });

      checklist.appendChild(card);
      inputs.set(check.id, input);
      cards.set(check.id, { card: card, pill: pill });
    });
  }

  function clearCopyFeedback() {
    if (copyTimer) { clearTimeout(copyTimer); copyTimer = null; }
    copyBtn.classList.remove('is-copied');
    copyLabel.textContent = 'Copy my action list';
    copyFeedback.classList.remove('is-error');
    copyFeedback.textContent = '';
  }

  function render() {
    var result = G.evaluate(state);

    scoreNum.textContent = String(result.score);
    gradePill.textContent = 'GRADE ' + result.grade;
    scoreCard.dataset.grade = result.grade;
    scoreHeadline.textContent = result.headline;
    scoreSummary.textContent = result.summary;
    countText.textContent = result.checkedCount + ' / ' + result.total + ' checks';
    percentText.textContent = result.score + '%';
    barFill.style.width = result.score + '%';
    scoreBar.setAttribute('aria-label', 'Readiness ' + result.score + ' out of 100');

    fixCount.textContent = result.fixes.length
      ? String(result.fixes.length).padStart(2, '0') + ' OPEN'
      : 'ALL CLEAR';

    fixList.textContent = '';
    result.fixes.forEach(function (f) {
      var li = document.createElement('li');
      li.className = 'fix-item';

      var n = document.createElement('span');
      n.className = 'fix-num';
      n.textContent = String(f.index).padStart(2, '0');

      var body = document.createElement('div');
      body.className = 'fix-body';
      var strong = document.createElement('strong');
      strong.textContent = f.label;
      var span = document.createElement('span');
      span.textContent = f.fix;
      body.appendChild(strong);
      body.appendChild(span);

      li.appendChild(n);
      li.appendChild(body);
      fixList.appendChild(li);
    });

    fixList.hidden = result.fixes.length === 0;
    fixEmpty.hidden = result.fixes.length !== 0;

    G.CHECKS.forEach(function (check) {
      var on = state.has(check.id);
      var input = inputs.get(check.id);
      var refs = cards.get(check.id);
      input.checked = on;
      refs.card.classList.toggle('is-checked', on);
      refs.pill.textContent = on ? 'PASS' : 'TODO';
    });

    clearCopyFeedback();
  }

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    ta.style.top = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  function copyActionList() {
    var text = G.formatActionList(G.evaluate(state));
    var done = function (ok) {
      if (ok) {
        copyBtn.classList.add('is-copied');
        copyLabel.textContent = 'Copied ✓';
        copyFeedback.classList.remove('is-error');
        copyFeedback.textContent = 'Action list copied to clipboard.';
        if (copyTimer) clearTimeout(copyTimer);
        copyTimer = setTimeout(clearCopyFeedback, 2200);
      } else {
        copyFeedback.classList.add('is-error');
        copyFeedback.textContent = 'Clipboard unavailable — select the action list and copy it manually.';
        copyLabel.textContent = 'Copy unavailable';
      }
    };
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(fallbackCopy(text)); });
      } else {
        done(fallbackCopy(text));
      }
    } catch (e) {
      done(fallbackCopy(text));
    }
  }

  copyBtn.addEventListener('click', copyActionList);
  resetBtn.addEventListener('click', function () {
    state = new Set(G.DEFAULT_CHECKED);
    render();
  });
  clearBtn.addEventListener('click', function () {
    state.clear();
    render();
  });

  buildChecklist();
  render();
})();
