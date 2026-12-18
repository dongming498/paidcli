(function () {
  'use strict';

  var header = document.querySelector('.site-header');
  var navToggle = document.querySelector('.nav-toggle');
  var navLinks = document.getElementById('primary-nav');

  function closeNav() {
    if (!navToggle || !navLinks) return;
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', 'Open navigation');
    navLinks.classList.remove('is-open');
    document.body.classList.remove('nav-open');
  }

  function openNav() {
    if (!navToggle || !navLinks) return;
    navToggle.setAttribute('aria-expanded', 'true');
    navToggle.setAttribute('aria-label', 'Close navigation');
    navLinks.classList.add('is-open');
    document.body.classList.add('nav-open');
  }

  if (navToggle && navLinks) {
    navToggle.addEventListener('click', function () {
      if (navToggle.getAttribute('aria-expanded') === 'true') closeNav();
      else openNav();
    });
    navLinks.addEventListener('click', function (event) {
      if (event.target.closest('a')) closeNav();
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && navToggle.getAttribute('aria-expanded') === 'true') {
        closeNav();
        navToggle.focus();
      }
    });
    document.addEventListener('click', function (event) {
      if (
        navToggle.getAttribute('aria-expanded') === 'true' &&
        header &&
        !header.contains(event.target)
      ) {
        closeNav();
      }
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 940) closeNav();
    });
  }

  // Terminal demo: Free / Pro tabs
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.term-tab'));
  var panels = {
    'tab-free': document.getElementById('panel-free'),
    'tab-pro': document.getElementById('panel-pro'),
  };
  var caption = document.getElementById('terminal-caption');
  var captions = {
    'tab-free': 'Free preview — 2 of 10 checks unlocked',
    'tab-pro': 'Pro unlocked — all 10 checks and fixes',
  };

  function selectTab(tab, focus) {
    if (!tab) return;
    tabs.forEach(function (item) {
      var selected = item === tab;
      item.setAttribute('aria-selected', selected ? 'true' : 'false');
      item.tabIndex = selected ? 0 : -1;
      var panel = panels[item.id];
      if (panel) panel.hidden = !selected;
    });
    if (caption) caption.textContent = captions[tab.id] || '';
    if (focus) tab.focus();
  }

  if (tabs.length) {
    tabs.forEach(function (tab, index) {
      tab.addEventListener('click', function () {
        selectTab(tab, false);
      });
      tab.addEventListener('keydown', function (event) {
        var next = null;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = tabs[(index + 1) % tabs.length];
        else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = tabs[(index - 1 + tabs.length) % tabs.length];
        else if (event.key === 'Home') next = tabs[0];
        else if (event.key === 'End') next = tabs[tabs.length - 1];
        if (next) {
          event.preventDefault();
          selectTab(next, true);
        }
      });
    });
  }

  // Copy-to-clipboard buttons
  function fallbackCopy(text) {
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.left = '-9999px';
    document.body.appendChild(area);
    area.select();
    var okay = false;
    try {
      okay = document.execCommand('copy');
    } catch (error) {
      okay = false;
    }
    document.body.removeChild(area);
    return okay;
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-copy-target]'), function (button) {
    button.addEventListener('click', function () {
      var target = document.getElementById(button.getAttribute('data-copy-target'));
      if (!target) return;
      var text = target.textContent || '';
      var done = function (okay) {
        var original = button.getAttribute('data-label') || button.textContent;
        button.setAttribute('data-label', original);
        button.textContent = okay ? 'Copied ✓' : 'Press Ctrl+C';
        button.classList.toggle('is-copied', Boolean(okay));
        window.setTimeout(function () {
          button.textContent = original;
          button.classList.remove('is-copied');
        }, 1800);
      };
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(text).then(
          function () {
            done(true);
          },
          function () {
            done(fallbackCopy(text));
          }
        );
      } else {
        done(fallbackCopy(text));
      }
    });
  });

  // Gentle reveal-on-scroll. Without IntersectionObserver everything stays visible.
  var revealItems = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!('IntersectionObserver' in window) || prefersReduced) {
    revealItems.forEach(function (item) {
      item.classList.add('is-visible');
    });
  } else {
    revealItems.forEach(function (item) {
      var siblings = Array.prototype.slice.call(item.parentElement.children).filter(function (child) {
        return child.classList.contains('reveal');
      });
      var index = siblings.indexOf(item);
      item.style.transitionDelay = Math.min(Math.max(index, 0), 3) * 70 + 'ms';
    });
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -6% 0px' }
    );
    revealItems.forEach(function (item) {
      observer.observe(item);
    });
    window.setTimeout(function () {
      revealItems.forEach(function (item) {
        if (item.classList.contains('is-visible')) item.style.transitionDelay = '';
      });
    }, 1800);
  }
})();
