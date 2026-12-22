/* PaidCLI Lab — privacy-friendly, first-party attribution helper.
 * Captures utm_* parameters (or an external referrer) into sessionStorage and
 * forwards them to outbound Creem checkout links and to the site's other free
 * tools. No cookies, no third-party request, no fingerprinting, no personal data.
 */
(function () {
  'use strict';

  var KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
  var STORE = 'paidcli_attribution_v1';
  var data = {};

  try {
    var raw = window.sessionStorage.getItem(STORE);
    if (raw) data = JSON.parse(raw) || {};
  } catch (e) { data = {}; }

  var params = new URLSearchParams(window.location.search);
  var changed = false;
  KEYS.forEach(function (key) {
    var value = params.get(key);
    if (value) {
      data[key] = String(value).slice(0, 160);
      changed = true;
    }
  });

  // If there is no UTM tag, keep a coarse, external referrer host as the source.
  // We do not record the full URL, IP, or any device identifier.
  if (!Object.keys(data).length && document.referrer) {
    try {
      var ref = new URL(document.referrer);
      if (ref.hostname && ref.hostname !== window.location.hostname && !/^(localhost|127\.0\.0\.1)$/.test(ref.hostname)) {
        data.utm_source = ref.hostname.slice(0, 120);
        data.utm_medium = 'referrer';
        data.utm_campaign = 'unattributed';
        changed = true;
      }
    } catch (e) {}
  }

  if (changed) {
    try { window.sessionStorage.setItem(STORE, JSON.stringify(data)); } catch (e) {}
  }
  if (!Object.keys(data).length) return;

  function applyQuery(url) {
    KEYS.forEach(function (key) {
      if (data[key] && !url.searchParams.has(key)) url.searchParams.set(key, data[key]);
    });
  }

  var links = document.querySelectorAll('a[href]');
  for (var i = 0; i < links.length; i++) {
    var a = links[i];
    var href = a.getAttribute('href');
    if (!href || href.charAt(0) === '#' || /^(mailto:|tel:|javascript:)/i.test(href)) continue;
    var url;
    try { url = new URL(href, window.location.href); } catch (e) { continue; }
    if (url.origin !== window.location.origin && url.hostname !== 'www.creem.io' && url.hostname !== 'creem.io') continue;

    var isCreem = url.hostname === 'www.creem.io' || url.hostname === 'creem.io';
    var isSiteTool = url.origin === window.location.origin && /^\/(sandbox|grader|guides)(\/|$)/.test(url.pathname);
    if (!isCreem && !isSiteTool) continue;

    applyQuery(url);
    a.setAttribute('href', url.href);
    if (isCreem) {
      a.setAttribute('data-paidcli-source', data.utm_source || '');
    }
  }
})();
