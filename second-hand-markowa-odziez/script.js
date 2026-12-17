(function () {
  'use strict';

  var TIME_ZONE = 'Europe/Warsaw';

  // Verified Google Maps opening hours (minutes from midnight). 0 = Sunday ... 6 = Saturday.
  var SCHEDULE = {
    0: null,
    1: { open: 11 * 60, close: 18 * 60, labelOpen: '11:00', labelClose: '18:00' },
    2: { open: 11 * 60, close: 18 * 60, labelOpen: '11:00', labelClose: '18:00' },
    3: { open: 11 * 60, close: 18 * 60, labelOpen: '11:00', labelClose: '18:00' },
    4: { open: 11 * 60, close: 18 * 60, labelOpen: '11:00', labelClose: '18:00' },
    5: { open: 11 * 60, close: 18 * 60, labelOpen: '11:00', labelClose: '18:00' },
    6: { open: 10 * 60 + 30, close: 15 * 60, labelOpen: '10:30', labelClose: '15:00' }
  };

  var WEEKDAY_MAP = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6
  };

  var DAY_ACCUSATIVE_PL = {
    0: 'w niedzielę',
    1: 'w poniedziałek',
    2: 'we wtorek',
    3: 'w środę',
    4: 'w czwartek',
    5: 'w piątek',
    6: 'w sobotę'
  };

  function getWarsawNow(referenceDate) {
    var formatter = new Intl.DateTimeFormat('en-GB', {
      timeZone: TIME_ZONE,
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23'
    });
    var parts = formatter.formatToParts(referenceDate || new Date());
    var weekdayStr = '';
    var hour = 0;
    var minute = 0;

    for (var i = 0; i < parts.length; i += 1) {
      if (parts[i].type === 'weekday') weekdayStr = parts[i].value;
      if (parts[i].type === 'hour') hour = parseInt(parts[i].value, 10) % 24;
      if (parts[i].type === 'minute') minute = parseInt(parts[i].value, 10);
    }

    return {
      day: WEEKDAY_MAP[weekdayStr],
      minutes: hour * 60 + minute
    };
  }

  function computeOpenStatus(referenceDate) {
    var now = getWarsawNow(referenceDate);
    if (typeof now.day !== 'number') return null;

    var today = SCHEDULE[now.day];
    if (today && now.minutes >= today.open && now.minutes < today.close) {
      return {
        isOpen: true,
        day: now.day,
        longText: 'Otwarte teraz · dziś do ' + today.labelClose,
        shortText: 'Otwarte do ' + today.labelClose
      };
    }

    // Before today's opening
    if (today && now.minutes < today.open) {
      return {
        isOpen: false,
        day: now.day,
        longText: 'Zamknięte · otwarcie dziś o ' + today.labelOpen,
        shortText: 'Zamknięte · dziś ' + today.labelOpen
      };
    }

    // Look ahead for the next open day
    for (var offset = 1; offset <= 7; offset += 1) {
      var nextDay = (now.day + offset) % 7;
      var slot = SCHEDULE[nextDay];
      if (slot) {
        var when = offset === 1 ? 'jutro' : DAY_ACCUSATIVE_PL[nextDay];
        return {
          isOpen: false,
          day: now.day,
          longText: 'Zamknięte · otwarcie ' + when + ' o ' + slot.labelOpen,
          shortText: 'Zamknięte'
        };
      }
    }

    return null;
  }

  function updateOpenStatus() {
    var status;
    try {
      status = computeOpenStatus(new Date());
    } catch (_err) {
      return;
    }
    if (!status) return;

    var pills = document.querySelectorAll('[data-open-status]');
    for (var i = 0; i < pills.length; i += 1) {
      pills[i].classList.toggle('is-open', status.isOpen);
      pills[i].classList.toggle('is-closed', !status.isOpen);
    }

    var longEls = document.querySelectorAll('[data-open-status-text]');
    for (var j = 0; j < longEls.length; j += 1) {
      longEls[j].textContent = status.longText;
    }

    var shortEls = document.querySelectorAll('[data-open-status-short]');
    for (var k = 0; k < shortEls.length; k += 1) {
      shortEls[k].textContent = status.shortText;
    }

    var rows = document.querySelectorAll('.hours-table tr[data-day]');
    for (var r = 0; r < rows.length; r += 1) {
      var rowDay = parseInt(rows[r].getAttribute('data-day'), 10);
      var isToday = rowDay === status.day;
      rows[r].classList.toggle('is-today', isToday);
      if (isToday) {
        rows[r].setAttribute('aria-current', 'date');
      } else {
        rows[r].removeAttribute('aria-current');
      }
    }
  }

  function initHeaderScroll() {
    var header = document.getElementById('naglowek');
    if (!header) return;

    function onScroll() {
      header.classList.toggle('is-scrolled', window.scrollY > 12);
    }

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  function initMobileMenu() {
    var toggle = document.getElementById('nav-toggle');
    var menu = document.getElementById('mobile-menu');
    if (!toggle || !menu) return;

    function setOpen(open) {
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? 'Zamknij menu nawigacji' : 'Otwórz menu nawigacji');
      menu.hidden = !open;
      document.body.classList.toggle('menu-open', open);
    }

    toggle.addEventListener('click', function () {
      var isExpanded = toggle.getAttribute('aria-expanded') === 'true';
      setOpen(!isExpanded);
    });

    menu.addEventListener('click', function (event) {
      if (event.target.closest('a')) {
        setOpen(false);
      }
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setOpen(false);
        toggle.focus();
      }
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 900 && toggle.getAttribute('aria-expanded') === 'true') {
        setOpen(false);
      }
    });
  }

  function initCopyAddress() {
    var btn = document.getElementById('copy-address');
    var feedback = document.getElementById('copy-feedback');
    if (!btn || !feedback) return;

    var timerId = null;

    function showFeedback(message) {
      feedback.textContent = message;
      if (timerId) window.clearTimeout(timerId);
      timerId = window.setTimeout(function () {
        feedback.textContent = '';
      }, 2600);
    }

    function fallbackCopy(text) {
      var area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      var ok = false;
      try {
        ok = document.execCommand('copy');
      } catch (_err) {
        ok = false;
      }
      document.body.removeChild(area);
      showFeedback(ok ? 'Skopiowano adres' : 'Nie udało się skopiować');
    }

    btn.addEventListener('click', function () {
      var text = btn.getAttribute('data-copy') || '';
      if (!text) return;

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(
          function () {
            showFeedback('Skopiowano adres');
          },
          function () {
            fallbackCopy(text);
          }
        );
      } else {
        fallbackCopy(text);
      }
    });
  }

  function initReveal() {
    var items = document.querySelectorAll('[data-reveal]');
    if (!items.length) return;

    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion || typeof IntersectionObserver === 'undefined') {
      for (var i = 0; i < items.length; i += 1) {
        items[i].classList.add('is-visible');
      }
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        for (var i = 0; i < entries.length; i += 1) {
          if (entries[i].isIntersecting) {
            entries[i].target.classList.add('is-visible');
            observer.unobserve(entries[i].target);
          }
        }
      },
      { threshold: 0.05, rootMargin: '0px 0px -10px 0px' }
    );

    for (var j = 0; j < items.length; j += 1) {
      observer.observe(items[j]);
    }
  }

  updateOpenStatus();
  window.setInterval(updateOpenStatus, 60000);
  initHeaderScroll();
  initMobileMenu();
  initCopyAddress();
  initReveal();
})();
