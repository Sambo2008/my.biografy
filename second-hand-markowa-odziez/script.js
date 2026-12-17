/* ==========================================================================
   Second Hand.Markowa odzież. — Kraków, ul. Karmelicka 18/u8
   Interactivity: live open status (Europe/Warsaw), mobile menu, copy address,
   real-photo lightbox, on-site review form (localStorage), scroll reveal.
   ========================================================================== */

(function () {
  'use strict';

  var TIME_ZONE = 'Europe/Warsaw';
  var REVIEWS_STORAGE_KEY = 'shmo_krakow_reviews_v1';

  // 0 = niedziela ... 6 = sobota
  var SCHEDULE = {
    0: null,
    1: { open: 11 * 60, close: 17 * 60 + 30, labelOpen: '11:00', labelClose: '17:30' },
    2: { open: 11 * 60, close: 17 * 60 + 30, labelOpen: '11:00', labelClose: '17:30' },
    3: { open: 11 * 60, close: 17 * 60 + 30, labelOpen: '11:00', labelClose: '17:30' },
    4: { open: 11 * 60, close: 17 * 60 + 30, labelOpen: '11:00', labelClose: '17:30' },
    5: { open: 11 * 60, close: 17 * 60 + 30, labelOpen: '11:00', labelClose: '17:30' },
    6: { open: 10 * 60 + 30, close: 15 * 60 + 30, labelOpen: '10:30', labelClose: '15:30' }
  };

  var DAY_NAMES_ACC = [
    'niedzielę',
    'poniedziałek',
    'wtorek',
    'środę',
    'czwartek',
    'piątek',
    'sobotę'
  ];

  var WEEKDAY_MAP = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6
  };

  var RATING_LABELS = {
    1: '1 / 5 — Słabo',
    2: '2 / 5 — Przeciętnie',
    3: '3 / 5 — Dobrze',
    4: '4 / 5 — Bardzo dobrze',
    5: '5 / 5 — Świetnie'
  };

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var STAR_PATH = 'M12 2.4l2.92 5.92 6.53.95-4.73 4.6 1.12 6.5L12 17.3l-5.84 3.07 1.12-6.5-4.73-4.6 6.53-.95L12 2.4z';

  function getWarsawNow() {
    var now = new Date();
    try {
      var formatter = new Intl.DateTimeFormat('en-US', {
        timeZone: TIME_ZONE,
        weekday: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23'
      });
      var parts = formatter.formatToParts(now);
      var map = {};
      for (var i = 0; i < parts.length; i += 1) {
        map[parts[i].type] = parts[i].value;
      }
      var day = WEEKDAY_MAP[map.weekday];
      var hour = parseInt(map.hour, 10) % 24;
      var minute = parseInt(map.minute, 10);
      if (typeof day === 'number' && !isNaN(hour) && !isNaN(minute)) {
        return { day: day, minutes: hour * 60 + minute };
      }
    } catch (e) {
      // Fallback to local clock if Intl timeZone is unavailable
    }
    return {
      day: now.getDay(),
      minutes: now.getHours() * 60 + now.getMinutes()
    };
  }

  function findNextOpen(currentDay, currentMinutes) {
    var todayHours = SCHEDULE[currentDay];
    if (todayHours && currentMinutes < todayHours.open) {
      return { offset: 0, day: currentDay, time: todayHours.labelOpen };
    }
    for (var offset = 1; offset <= 7; offset += 1) {
      var nextDay = (currentDay + offset) % 7;
      var hours = SCHEDULE[nextDay];
      if (hours) {
        return { offset: offset, day: nextDay, time: hours.labelOpen };
      }
    }
    return null;
  }

  function formatOpenStatus() {
    var now = getWarsawNow();
    var todayHours = SCHEDULE[now.day];

    if (todayHours && now.minutes >= todayHours.open && now.minutes < todayHours.close) {
      var remaining = todayHours.close - now.minutes;
      var heroText = remaining <= 45
        ? 'Otwarte jeszcze ' + remaining + '\u00a0min (do ' + todayHours.labelClose + ')'
        : 'Otwarte teraz · do ' + todayHours.labelClose;
      return {
        isOpen: true,
        day: now.day,
        heroText: heroText,
        shortText: 'Otwarte · do ' + todayHours.labelClose
      };
    }

    var next = findNextOpen(now.day, now.minutes);
    var whenText = '';
    if (next) {
      if (next.offset === 0) {
        whenText = 'dziś o\u00a0' + next.time;
      } else if (next.offset === 1) {
        whenText = 'jutro o\u00a0' + next.time;
      } else {
        whenText = 'w\u00a0' + DAY_NAMES_ACC[next.day] + ' o\u00a0' + next.time;
      }
    }

    return {
      isOpen: false,
      day: now.day,
      heroText: whenText ? 'Zamknięte · otwarcie ' + whenText : 'Zamknięte',
      shortText: 'Zamknięte'
    };
  }

  function updateOpenStatusUI() {
    var status = formatOpenStatus();

    var pills = document.querySelectorAll('[data-open-status]');
    for (var i = 0; i < pills.length; i += 1) {
      var pill = pills[i];
      pill.classList.toggle('is-open', status.isOpen);
      pill.classList.toggle('is-closed', !status.isOpen);

      var longEl = pill.querySelector('[data-open-status-text]');
      if (longEl) {
        longEl.textContent = status.heroText;
      }
      var shortEl = pill.querySelector('[data-open-status-short]');
      if (shortEl) {
        shortEl.textContent = status.shortText;
      }
    }

    var rows = document.querySelectorAll('.hours-table tr[data-day]');
    for (var j = 0; j < rows.length; j += 1) {
      var row = rows[j];
      var isToday = parseInt(row.getAttribute('data-day'), 10) === status.day;
      row.classList.toggle('is-today', isToday);
      if (isToday) {
        row.setAttribute('aria-current', 'date');
      } else {
        row.removeAttribute('aria-current');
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

    function setOpen(open, restoreFocus) {
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? 'Zamknij menu nawigacji' : 'Otwórz menu nawigacji');
      menu.hidden = !open;
      document.body.classList.toggle('no-scroll', open);
      if (!open && restoreFocus) {
        toggle.focus();
      }
    }

    toggle.addEventListener('click', function () {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true', false);
    });

    var links = menu.querySelectorAll('a');
    for (var i = 0; i < links.length; i += 1) {
      links[i].addEventListener('click', function () {
        setOpen(false, false);
      });
    }

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setOpen(false, true);
      }
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 960 && toggle.getAttribute('aria-expanded') === 'true') {
        setOpen(false, false);
      }
    });
  }

  function copyText(text, onDone) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        onDone(true);
      }, function () {
        fallbackCopy(text, onDone);
      });
      return;
    }
    fallbackCopy(text, onDone);
  }

  function fallbackCopy(text, onDone) {
    var ok = false;
    try {
      var area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      ok = document.execCommand('copy');
      document.body.removeChild(area);
    } catch (e) {
      ok = false;
    }
    onDone(ok);
  }

  function initCopyAddress() {
    var btn = document.getElementById('copy-address');
    var feedback = document.getElementById('copy-feedback');
    if (!btn || !feedback) return;

    var timerId = null;

    btn.addEventListener('click', function () {
      var text = btn.getAttribute('data-copy') || '';
      if (!text) return;

      copyText(text, function (ok) {
        feedback.textContent = ok ? 'Skopiowano adres' : 'Zaznacz adres powyżej';
        if (timerId) window.clearTimeout(timerId);
        timerId = window.setTimeout(function () {
          feedback.textContent = '';
        }, 2800);
      });
    });
  }

  function initPhotoFallbacks() {
    var imgs = document.querySelectorAll('img[data-google-photo]');
    for (var i = 0; i < imgs.length; i += 1) {
      (function (img) {
        var tile = img.closest('.photo-tile');
        if (!tile) return;

        function markBroken() {
          tile.classList.add('is-broken');
        }

        img.addEventListener('error', markBroken);
        if (img.complete && img.naturalWidth === 0) {
          markBroken();
        }
      })(imgs[i]);
    }
  }

  function initLightbox() {
    var lightbox = document.getElementById('lightbox');
    var lbImg = document.getElementById('lightbox-img');
    var lbCaption = document.getElementById('lightbox-caption');
    var closeBtn = document.getElementById('lightbox-close');
    var prevBtn = document.getElementById('lightbox-prev');
    var nextBtn = document.getElementById('lightbox-next');
    var galleryImgs = document.querySelectorAll('#gallery-grid img');

    if (!lightbox || !lbImg || !lbCaption || !galleryImgs.length) return;

    var photos = [];
    for (var i = 0; i < galleryImgs.length; i += 1) {
      photos.push({
        src: galleryImgs[i].getAttribute('src') || '',
        alt: galleryImgs[i].getAttribute('alt') || ''
      });
    }

    var currentIndex = 0;
    var lastTrigger = null;

    function render(index) {
      currentIndex = (index + photos.length) % photos.length;
      lbImg.setAttribute('src', photos[currentIndex].src);
      lbImg.setAttribute('alt', photos[currentIndex].alt);
      lbCaption.textContent = 'Zdjęcie ' + (currentIndex + 1) + ' z ' + photos.length + ' · Google Maps — Second Hand.Markowa odzież.';
    }

    function open(index, trigger) {
      lastTrigger = trigger || null;
      render(index);
      lightbox.hidden = false;
      document.body.classList.add('no-scroll');
      if (closeBtn) closeBtn.focus();
    }

    function close() {
      lightbox.hidden = true;
      document.body.classList.remove('no-scroll');
      lbImg.removeAttribute('src');
      if (lastTrigger && typeof lastTrigger.focus === 'function') {
        lastTrigger.focus();
      }
      lastTrigger = null;
    }

    var triggers = document.querySelectorAll('[data-lightbox-index]');
    for (var j = 0; j < triggers.length; j += 1) {
      (function (trigger) {
        trigger.addEventListener('click', function () {
          var idx = parseInt(trigger.getAttribute('data-lightbox-index'), 10);
          if (!isNaN(idx)) open(idx, trigger);
        });
      })(triggers[j]);
    }

    if (closeBtn) closeBtn.addEventListener('click', close);
    if (prevBtn) prevBtn.addEventListener('click', function () { render(currentIndex - 1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { render(currentIndex + 1); });

    var backdrop = lightbox.querySelector('[data-lightbox-close]');
    if (backdrop) backdrop.addEventListener('click', close);

    document.addEventListener('keydown', function (event) {
      if (lightbox.hidden) return;
      if (event.key === 'Escape') {
        close();
      } else if (event.key === 'ArrowLeft') {
        render(currentIndex - 1);
      } else if (event.key === 'ArrowRight') {
        render(currentIndex + 1);
      }
    });
  }

  function pluralizeReviews(count) {
    if (count === 1) return '1 opinia';
    var mod10 = count % 10;
    var mod100 = count % 100;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
      return count + ' opinie';
    }
    return count + ' opinii';
  }

  function formatReviewDate(isoString) {
    try {
      var date = new Date(isoString);
      if (!isNaN(date.getTime())) {
        return new Intl.DateTimeFormat('pl-PL', {
          day: 'numeric',
          month: 'short',
          year: 'numeric'
        }).format(date);
      }
    } catch (e) {
      // Fallback below
    }
    return 'dziś';
  }

  function createStarSvg(filled) {
    var svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', '16');
    svg.setAttribute('height', '16');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');

    var path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', STAR_PATH);
    path.setAttribute('fill', filled ? '#D4A45A' : 'rgba(246, 242, 235, 0.22)');
    svg.appendChild(path);
    return svg;
  }

  function initReviews() {
    var form = document.getElementById('review-form');
    var picker = document.getElementById('star-picker');
    var pickerLabel = document.getElementById('star-picker-label');
    var authorInput = document.getElementById('review-author');
    var bodyInput = document.getElementById('review-body');
    var charCount = document.getElementById('review-char-count');
    var ratingErr = document.getElementById('rating-error');
    var authorErr = document.getElementById('author-error');
    var bodyErr = document.getElementById('body-error');
    var successBox = document.getElementById('review-success');
    var successText = document.getElementById('review-success-text');
    var shareGoogle = document.getElementById('review-share-google');
    var wrap = document.getElementById('user-reviews-wrap');
    var list = document.getElementById('user-reviews-list');
    var countEl = document.getElementById('user-reviews-count');

    if (!form || !picker || !authorInput || !bodyInput || !wrap || !list) return;

    var reviews = [];
    var lastSubmittedBody = '';

    function loadReviews() {
      try {
        var raw = window.localStorage.getItem(REVIEWS_STORAGE_KEY);
        if (!raw) return [];
        var parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        var clean = [];
        for (var i = 0; i < parsed.length; i += 1) {
          var item = parsed[i];
          if (
            item &&
            typeof item.id === 'string' &&
            typeof item.author === 'string' &&
            typeof item.body === 'string' &&
            typeof item.rating === 'number' &&
            item.rating >= 1 &&
            item.rating <= 5
          ) {
            clean.push({
              id: item.id,
              author: item.author.slice(0, 50),
              body: item.body.slice(0, 600),
              rating: Math.round(item.rating),
              createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString()
            });
          }
        }
        return clean;
      } catch (e) {
        return [];
      }
    }

    function saveReviews() {
      try {
        window.localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(reviews));
      } catch (e) {
        // Keep in-memory list when storage is blocked or full
      }
    }

    function getSelectedRating() {
      var checked = picker.querySelector('input[name="rating"]:checked');
      return checked ? parseInt(checked.value, 10) : 0;
    }

    function paintStars(value) {
      var labels = picker.querySelectorAll('label');
      for (var i = 0; i < labels.length; i += 1) {
        labels[i].classList.toggle('is-active', i < value);
      }
      if (pickerLabel) {
        pickerLabel.textContent = RATING_LABELS[value] || 'Wybierz ocenę';
      }
    }

    var starRadios = picker.querySelectorAll('input[name="rating"]');
    var starLabels = picker.querySelectorAll('label');

    for (var s = 0; s < starRadios.length; s += 1) {
      starRadios[s].addEventListener('change', function () {
        paintStars(getSelectedRating());
        if (ratingErr) ratingErr.textContent = '';
      });
    }

    for (var l = 0; l < starLabels.length; l += 1) {
      (function (val) {
        starLabels[val - 1].addEventListener('mouseenter', function () {
          paintStars(val);
        });
      })(l + 1);
    }

    picker.addEventListener('mouseleave', function () {
      paintStars(getSelectedRating());
    });

    paintStars(getSelectedRating());

    function updateCharCount() {
      if (charCount) {
        charCount.textContent = bodyInput.value.length + ' / 600';
      }
    }

    bodyInput.addEventListener('input', function () {
      updateCharCount();
      if (bodyErr && bodyErr.textContent) bodyErr.textContent = '';
    });

    authorInput.addEventListener('input', function () {
      if (authorErr && authorErr.textContent) authorErr.textContent = '';
    });

    updateCharCount();

    function renderReviews() {
      while (list.firstChild) {
        list.removeChild(list.firstChild);
      }

      wrap.hidden = reviews.length === 0;
      if (countEl) {
        countEl.textContent = pluralizeReviews(reviews.length);
      }

      for (var i = 0; i < reviews.length; i += 1) {
        (function (item) {
          var card = document.createElement('article');
          card.className = 'review-card review-card-user';

          var top = document.createElement('div');
          top.className = 'review-top';

          var starsWrap = document.createElement('div');
          starsWrap.className = 'review-user-stars';
          starsWrap.setAttribute('aria-label', 'Ocena: ' + item.rating + ' na 5');
          for (var k = 1; k <= 5; k += 1) {
            starsWrap.appendChild(createStarSvg(k <= item.rating));
          }

          var meta = document.createElement('span');
          meta.className = 'review-meta';
          meta.textContent = formatReviewDate(item.createdAt);

          top.appendChild(starsWrap);
          top.appendChild(meta);

          var quote = document.createElement('blockquote');
          quote.className = 'review-text';
          var p = document.createElement('p');
          p.textContent = item.body;
          quote.appendChild(p);

          var foot = document.createElement('div');
          foot.className = 'review-user-foot';

          var authorBox = document.createElement('div');
          var authorName = document.createElement('span');
          authorName.className = 'review-author-name';
          authorName.textContent = item.author;
          var badge = document.createElement('span');
          badge.className = 'review-author-badge';
          badge.textContent = 'Dodano na stronie (lokalnie)';
          authorBox.appendChild(authorName);
          authorBox.appendChild(badge);

          var delBtn = document.createElement('button');
          delBtn.type = 'button';
          delBtn.className = 'review-delete-btn';
          delBtn.textContent = 'Usuń';
          delBtn.setAttribute('aria-label', 'Usuń opinię użytkownika ' + item.author);
          delBtn.addEventListener('click', function () {
            reviews = reviews.filter(function (r) {
              return r.id !== item.id;
            });
            saveReviews();
            renderReviews();
          });

          foot.appendChild(authorBox);
          foot.appendChild(delBtn);

          card.appendChild(top);
          card.appendChild(quote);
          card.appendChild(foot);
          list.appendChild(card);
        })(reviews[i]);
      }
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();

      var rating = getSelectedRating();
      var author = authorInput.value.trim();
      var body = bodyInput.value.trim();
      var hasError = false;

      if (ratingErr) ratingErr.textContent = '';
      if (authorErr) authorErr.textContent = '';
      if (bodyErr) bodyErr.textContent = '';

      if (rating < 1 || rating > 5) {
        if (ratingErr) ratingErr.textContent = 'Wybierz ocenę od 1 do 5 gwiazdek.';
        hasError = true;
      }

      if (author.length < 2) {
        if (authorErr) authorErr.textContent = 'Podaj imię lub pseudonim (co najmniej 2 znaki).';
        if (!hasError) authorInput.focus();
        hasError = true;
      }

      if (body.length < 10) {
        if (bodyErr) bodyErr.textContent = 'Napisz krótką opinię (co najmniej 10 znaków).';
        if (!hasError) bodyInput.focus();
        hasError = true;
      }

      if (hasError) return;

      var entry = {
        id: Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7),
        author: author.slice(0, 50),
        body: body.slice(0, 600),
        rating: rating,
        createdAt: new Date().toISOString()
      };

      lastSubmittedBody = entry.body;
      reviews.unshift(entry);
      saveReviews();
      renderReviews();

      form.reset();
      var five = document.getElementById('rate-5');
      if (five) five.checked = true;
      paintStars(5);
      updateCharCount();

      if (successBox) {
        if (successText) {
          successText.textContent = 'Dziękujemy! Twoja opinia została zapisana i dodana powyżej.';
        }
        successBox.hidden = false;
      }
    });

    if (shareGoogle) {
      shareGoogle.addEventListener('click', function () {
        if (!lastSubmittedBody) return;
        copyText(lastSubmittedBody, function (ok) {
          if (ok && successText) {
            successText.textContent = 'Skopiowano treść opinii do schowka — wklej ją w oknie Google Maps.';
          }
        });
      });
    }

    reviews = loadReviews();
    renderReviews();
  }

  function initReveal() {
    var nodes = document.querySelectorAll('[data-reveal]');
    if (!nodes.length) return;

    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion || typeof IntersectionObserver === 'undefined') {
      for (var i = 0; i < nodes.length; i += 1) {
        nodes[i].classList.add('is-visible');
      }
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        for (var j = 0; j < entries.length; j += 1) {
          if (entries[j].isIntersecting) {
            entries[j].target.classList.add('is-visible');
            observer.unobserve(entries[j].target);
          }
        }
      },
      { threshold: 0.05, rootMargin: '0px 0px -10px 0px' }
    );

    for (var k = 0; k < nodes.length; k += 1) {
      observer.observe(nodes[k]);
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    updateOpenStatusUI();
    window.setInterval(updateOpenStatusUI, 60 * 1000);
    initHeaderScroll();
    initMobileMenu();
    initCopyAddress();
    initPhotoFallbacks();
    initLightbox();
    initReviews();
    initReveal();
  });
})();
