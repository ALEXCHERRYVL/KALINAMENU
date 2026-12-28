/* Cherry Hookah Lounge — menu renderer */
(function () {
  'use strict';

  const DATA_URL = 'data/menu.json';

  const BADGES = {
    hit: { label: 'Хит', cls: 'chip--hit' },
    signature: { label: 'Фирменное', cls: 'chip--signature' },
    strong: { label: 'Крепкий', cls: 'chip--strong' },
    soft: { label: 'Лёгкий', cls: 'chip--soft' },
    new: { label: 'Новинка', cls: 'chip--hit' }
  };

  /* Decorative ambient layer per category: built with CSS only, very few nodes.
     Petals of the cherry blossom drift through every section. */
  const AMBIENCE = {
    hero:            { type: 'petals', count: 9 },
    signature:       { type: 'petals', count: 12 },
    classics:        { type: 'petals', count: 10 },
    'tea-classic':   { type: 'petals', count: 9 },
    'tea-signature': { type: 'petals', count: 10 },
    coffee:          { type: 'petals', count: 9 },
    beer:            { type: 'petals', count: 10 },
    shots:           { type: 'petals', count: 9 },
    soft:            { type: 'petals', count: 10 },
    snacks:          { type: 'petals', count: 9 }
  };

  const FX_ENABLED_KEY = 'cherry.fx.enabled';
  const FX_INTENSITY_KEY = 'cherry.fx.intensity';

  function fxIntensity() {
    try {
      const v = parseFloat(localStorage.getItem(FX_INTENSITY_KEY));
      if (isFinite(v)) return Math.max(0, Math.min(1, v));
    } catch (e) {}
    return 1;
  }

  function fxEnabled() {
    try { return localStorage.getItem(FX_ENABLED_KEY) !== '0'; } catch (e) { return true; }
  }

  function applyFx() {
    const on = fxEnabled();
    document.documentElement.classList.toggle('fx-off', !on);
    document.documentElement.style.setProperty('--fx', String(fxIntensity()));
    const btn = document.getElementById('fx-toggle');
    if (btn) btn.setAttribute('aria-checked', on ? 'true' : 'false');
  }

  function renderAmbience(section, catId) {
    const cfg = AMBIENCE[catId];
    if (!cfg) return;
    const inten = fxIntensity();
    if (inten <= 0) return;
    const box = el('div', 'amb amb--' + cfg.type);
    box.setAttribute('aria-hidden', 'true');
    // short sections keep the same visual density as tall ones: scale by height,
    // and let the admin slider thin out the particles as well
    const h = section.getBoundingClientRect().height || 700;
    const scale = Math.min(1.5, Math.max(0.75, h / 900));
    const count = Math.max(3, Math.round(cfg.count * scale * (0.35 + 0.65 * inten)));
    for (let i = 0; i < count; i++) {
      const p = el('i', 'amb__p');
      p.style.setProperty('--x', (4 + Math.random() * 92).toFixed(2) + '%');
      p.style.setProperty('--d', ((i + Math.random() * 0.8) / count).toFixed(3));
      p.style.setProperty('--t', (0.7 + Math.random() * 0.6).toFixed(3));
      p.style.setProperty('--s', (0.5 + Math.random() * 0.9).toFixed(3));
      box.appendChild(p);
    }
    section.prepend(box);
  }

  const ICONS = {
    phone: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.24 11.4 11.4 0 0 0 3.6.58 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1 11.4 11.4 0 0 0 .58 3.6 1 1 0 0 1-.25 1l-2.23 2.2Z"/></svg>',
    telegram: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.9 4.3 18.6 20c-.2 1.1-.9 1.4-1.8.9l-5-3.7-2.4 2.3c-.3.3-.5.5-1 .5l.4-5.1 9.3-8.4c.4-.4-.1-.6-.6-.2L6.1 13.1l-5-1.6C0 11.2 0 10.6 1.2 10.1L20.5 2.7c.9-.3 1.6.2 1.4 1.6Z"/></svg>',
    pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z"/></svg>'
  };

  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };

  const esc = (s) => String(s == null ? '' : s);

  function formatPrice(value) {
    const n = Number(value);
    if (!isFinite(n)) return '';
    return n % 1 === 0 ? String(n) : n.toFixed(2).replace('.', ',');
  }

  function priceNode(value) {
    const span = el('span', 'item__price');
    span.appendChild(document.createTextNode(formatPrice(value)));
    const sup = document.createElement('sup');
    sup.textContent = '\u20BD';
    span.appendChild(sup);
    return span;
  }

  function link(cls, href, icon, label, value, external) {
    const a = el('a', cls);
    a.href = href;
    if (external) {
      a.target = '_blank';
      a.rel = 'noopener';
    }
    if (icon) {
      const holder = document.createElement('span');
      holder.innerHTML = icon;
      a.appendChild(holder.firstChild);
    }
    a.appendChild(el('span', null, label));
    if (value) a.appendChild(el('span', 'fc__value', value));
    return a;
  }

  function mapLink(href, label, ariaLabel) {
    const a = el('a', 'hero__map-link');
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener';
    a.setAttribute('aria-label', ariaLabel);
    const holder = document.createElement('span');
    holder.innerHTML = ICONS.pin;
    const icon = holder.firstChild;
    if (icon) icon.setAttribute('aria-hidden', 'true');
    a.appendChild(icon);
    a.appendChild(document.createTextNode(label));
    return a;
  }

  function telHref(phone) {
    return 'tel:' + String(phone || '').replace(/[^\d+]/g, '');
  }

  /* ---------- render ---------- */

  function renderVenue(venue, other) {
    const meta = document.getElementById('hero-meta');
    if (meta) {
      meta.replaceChildren();
      [venue, other].filter(Boolean).forEach((point) => {
        const place = point.shortAddress || point.mapLabel || point.address || '';
        if (!place && !point.phone) return;
        const row = el('div', 'hero__meta-row');
        if (place) row.appendChild(el('span', 'hero__meta-address', place));
        if (place && point.phone) row.appendChild(el('span', 'dot', '·'));
        if (point.phone) {
          const phone = el('a', null, point.phoneLabel || point.phone);
          phone.href = telHref(point.phone);
          row.appendChild(phone);
        }
        meta.appendChild(row);
      });
      meta.hidden = !meta.children.length;
    }

    const mapsBox = document.getElementById('hero-maps');
    if (mapsBox) {
      const points = [];
      if (venue && (venue.map2gis || venue.mapYandex)) points.push(venue);
      if (other && (other.map2gis || other.mapYandex)) points.push(other);
      mapsBox.replaceChildren();
      mapsBox.hidden = !points.length;
      if (points.length) {
        mapsBox.appendChild(el('p', 'hero__maps-label', 'Как добраться'));
        points.forEach((p) => {
          const name = p.mapLabel || p.shortAddress || p.name || p.address || '';
          const row = el('div', 'hero__map-row');
          row.appendChild(el('span', 'hero__map-place', name));
          if (p.map2gis) row.appendChild(mapLink(p.map2gis, '2ГИС', '2ГИС: ' + name));
          if (p.mapYandex) row.appendChild(mapLink(p.mapYandex, 'Яндекс', 'Яндекс Карты: ' + name));
          mapsBox.appendChild(row);
        });
      }
    }

    const box = document.getElementById('footer-venue');
    if (box && venue) {
      box.replaceChildren();
      box.appendChild(el('p', 'fc__title', venue.name));
      box.appendChild(el('p', 'fc__addr', venue.address));
      const links = el('div', 'fc__links');
      links.appendChild(link('fc__link', telHref(venue.phone), ICONS.phone, 'Позвонить', venue.phoneLabel));
      if (venue.telegram) {
        links.appendChild(link('fc__link', 'https://t.me/' + venue.telegram, ICONS.telegram, 'Забронировать столик', '@' + venue.telegram, true));
      }
      if (venue.map2gis) links.appendChild(link('fc__link', venue.map2gis, ICONS.pin, '2ГИС', 'маршрут', true));
      if (venue.mapYandex) links.appendChild(link('fc__link', venue.mapYandex, ICONS.pin, 'Яндекс Карты', 'маршрут', true));
      box.appendChild(links);
    }

    const otherBox = document.getElementById('footer-other');
    if (otherBox && other) {
      otherBox.replaceChildren();
      otherBox.appendChild(el('p', 'fc__title', other.name));
      otherBox.appendChild(el('p', 'fc__addr', other.address));
      const links = el('div', 'fc__links');
      if (other.phone) links.appendChild(link('fc__link', telHref(other.phone), ICONS.phone, 'Позвонить', other.phoneLabel));
      if (other.map2gis) links.appendChild(link('fc__link', other.map2gis, ICONS.pin, '2ГИС', 'маршрут', true));
      if (other.mapYandex) links.appendChild(link('fc__link', other.mapYandex, ICONS.pin, 'Яндекс Карты', 'маршрут', true));
      otherBox.appendChild(links);
    } else if (otherBox) {
      const wrap = otherBox.closest('.footer__label');
      otherBox.remove();
      if (wrap) { /* label stays only if data exists */ }
    }
  }

  function renderTabs(categories) {
    const track = document.getElementById('tabs-track');
    track.replaceChildren();

    const favoriteTab = el('button', 'tab tab--favorites');
    favoriteTab.type = 'button';
    favoriteTab.setAttribute('role', 'tab');
    favoriteTab.setAttribute('aria-selected', 'false');
    favoriteTab.dataset.target = 'favorites';
    favoriteTab.dataset.name = 'Избранное';
    favoriteTab.dataset.count = '0';
    const heart = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    heart.setAttribute('class', 'tab__heart');
    heart.setAttribute('viewBox', '0 0 24 24');
    heart.setAttribute('aria-hidden', 'true');
    const heartPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    heartPath.setAttribute('d', 'M12 20.3s-7.6-4.6-9.2-9.4C1.7 7.6 3.9 4.5 7.1 4.5c2 0 3.6 1.1 4.9 3 1.3-1.9 2.9-3 4.9-3 3.2 0 5.4 3.1 4.3 6.4-1.6 4.8-9.2 9.4-9.2 9.4z');
    heart.appendChild(heartPath);
    favoriteTab.appendChild(heart);
    favoriteTab.appendChild(el('span', null, 'Избранное'));
    const favoriteCount = el('b', 'tab__count', '0');
    favoriteCount.setAttribute('aria-hidden', 'true');
    favoriteTab.appendChild(favoriteCount);
    track.appendChild(favoriteTab);
    favoritesTab = favoriteTab;
    favoritesTabCount = favoriteCount;
    favoriteTab.addEventListener('click', () => {
      enterFavoritesView();
      if (tabsController) tabsController.setActive('favorites');
      const firstGroup = favoriteGroups.find((group) => !group.section.hidden);
      const target = firstGroup ? firstGroup.section : favoritesEmpty;
      if (!target) return;
      const tabsH = document.getElementById('tabs').getBoundingClientRect().height;
      const y = target.getBoundingClientRect().top + window.scrollY - tabsH - 12;
      window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
    });

    categories.forEach((cat, i) => {
      const btn = el('button', 'tab', cat.name);
      btn.type = 'button';
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
      btn.dataset.target = 'cat-' + cat.id;
      btn.dataset.name = cat.name;
      btn.dataset.count = String((cat.items || []).filter((it) => it.available !== false).length);
      btn.addEventListener('click', () => {
        const target = document.getElementById('cat-' + cat.id);
        if (!target) return;
        if (favoritesMode) leaveFavoritesView();
        if (tabsController) tabsController.setActive('cat-' + cat.id);
        const tabsH = document.getElementById('tabs').getBoundingClientRect().height;
        const y = target.getBoundingClientRect().top + window.scrollY - tabsH - 12;
        window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
        history.replaceState(null, '', '#' + cat.id);
      });
      track.appendChild(btn);
    });
  }

  /* ---------- Like Burst: сердце с искрами и счётчиком ---------- */

  const LIKE_API = 'https://abacus.jasoncameron.dev';
  const LIKE_NS = 'cherry-kalina-menu-v2';
  const LIKE_STORAGE_PREFIX = 'cherry.likes.v3.';
  const LIKE_STATE_EVENT = 'cherry:like-state';
  let likeToastTimer = 0;

  function emitLikeState(id, on) {
    try {
      window.dispatchEvent(new CustomEvent(LIKE_STATE_EVENT, { detail: { id: String(id), on: !!on } }));
    } catch (e) {}
  }

  /* Общий для всех кнопок предохранитель: не чаще одного запроса к Abacus
     раз в 400 мс, иначе при 72 позициях легко получить 429 (лимит сервиса —
     30 запросов за 10 секунд на IP). */
  const likeQueue = [];
  let likeQueueBusy = false;
  let lastLikeRequestAt = 0;
  let likePauseUntil = 0;
  const LIKE_REQUEST_GAP = 400;

  function enqueueLikeRequest(task, urgent, guard) {
    return new Promise((resolve, reject) => {
      const job = { task, resolve, reject, guard, urgent: !!urgent };
      if (urgent) {
        let i = 0;
        while (i < likeQueue.length && likeQueue[i].urgent) i++;
        likeQueue.splice(i, 0, job);
      } else likeQueue.push(job);
      runLikeQueue();
    });
  }

  async function runLikeQueue() {
    if (likeQueueBusy) return;
    likeQueueBusy = true;
    while (likeQueue.length) {
      const job = likeQueue.shift();
      if (job.guard && !job.guard()) { job.resolve(null); continue; }
      const wait = Math.max(0, LIKE_REQUEST_GAP - (Date.now() - lastLikeRequestAt), likePauseUntil - Date.now());
      if (wait) await new Promise((r) => setTimeout(r, wait));
      lastLikeRequestAt = Date.now();
      try {
        const res = await job.task();
        if (res && res.status === 429) likePauseUntil = Date.now() + 4000;
        job.resolve(res);
      }
      catch (e) { job.reject(e); }
    }
    likeQueueBusy = false;
  }

  function formatLikes(n) {
    const v = Number(n);
    if (!Number.isFinite(v)) return String(n);
    try { return v.toLocaleString('ru-RU'); } catch (e) { return String(v); }
  }

  function pluralLikes(n) {
    const m100 = n % 100;
    const m10 = n % 10;
    if (m100 >= 11 && m100 <= 14) return 'лайков';
    if (m10 === 1) return 'лайк';
    if (m10 >= 2 && m10 <= 4) return 'лайка';
    return 'лайков';
  }

  function showLikeToast(text, isError) {
    let t = document.getElementById('like-toast');
    if (!t) {
      t = el('div', 'like-toast');
      t.id = 'like-toast';
      t.setAttribute('role', 'status');
      t.setAttribute('aria-live', 'polite');
      document.body.appendChild(t);
    }
    t.textContent = text;
    t.className = 'like-toast is-visible' + (isError ? ' like-toast--error' : '');
    clearTimeout(likeToastTimer);
    likeToastTimer = setTimeout(() => { t.classList.remove('is-visible'); }, isError ? 4500 : 2300);
  }

  function createLikeButton(item) {
    const base = Number.isFinite(Number(item.likes)) ? Math.max(0, Math.round(Number(item.likes))) : 0;
    const key = LIKE_STORAGE_PREFIX + item.id;
    const upKey = item.id + '-up';
    const downKey = item.id + '-down';
    const COLORS = ['#FF4D6D', '#FF9F0A', '#FFD23F', '#34D17A', '#3EC9FF', '#C69BFF', '#FF6AD5', '#FF4D6D'];
    const NUM_H = 14;
    const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('fx-off');

    let on = false;
    try {
      on = localStorage.getItem(key) === '1';
      localStorage.removeItem('cherry.like.' + item.id); // старый локальный ключ больше не используется
    } catch (e) {}

    const btn = el('button', 'like like--menu');
    btn.type = 'button';
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    if (on) btn.classList.add('is-liked');

    const icon = el('span', 'like__icon');
    const burst = el('span', 'like__burst');
    burst.setAttribute('aria-hidden', 'true');
    icon.appendChild(burst);

    const heart = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    heart.setAttribute('class', 'heart');
    heart.setAttribute('viewBox', '0 0 24 24');
    heart.setAttribute('aria-hidden', 'true');
    const hp = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    hp.setAttribute('d', 'M12 20.3s-7.6-4.6-9.2-9.4C1.7 7.6 3.9 4.5 7.1 4.5c2 0 3.6 1.1 4.9 3 1.3-1.9 2.9-3 4.9-3 3.2 0 5.4 3.1 4.3 6.4-1.6 4.8-9.2 9.4-9.2 9.4z');
    heart.appendChild(hp);
    icon.appendChild(heart);
    btn.appendChild(icon);

    const num = el('span', 'like__num');
    const col = el('span', 'like__col');
    const rowA = el('b', null, '\u2026');
    const rowB = el('b', null, '\u2026');
    col.appendChild(rowA);
    col.appendChild(rowB);
    num.appendChild(col);
    btn.appendChild(num);

    const dots = COLORS.map((color) => {
      const d = document.createElement('i');
      d.style.background = color;
      burst.appendChild(d);
      return d;
    });

    const H = { x: 1, v: 0, t: 1, k: 520, c: 13 };
    const F = { x: on ? 1 : 0, v: 0, t: on ? 1 : 0, k: 300, c: 26 };
    let bt = 9;
    let raf = 0;
    let last = 0;
    let displayed = null;
    let roll = null;
    let serverSeen = false;
    let lastServerAt = 0;
    let upVal = base;
    let downVal = 0;
    let pending = false;
    let stateVersion = 0;
    let pollTimer = 0;
    let refreshBusy = false;
    let active = false;
    let fallbackTimer = 0;

    function setRows(a, b) {
      rowA.textContent = formatLikes(a);
      rowB.textContent = formatLikes(b);
    }

    function updateLabel() {
      if (displayed === null) {
        btn.setAttribute('aria-label', (on ? 'Убрать лайк' : 'Поставить лайк') + ': ' + item.name);
        return;
      }
      btn.setAttribute('aria-label', (on ? 'Убрать лайк' : 'Поставить лайк') + ': ' + item.name + ', ' + formatLikes(displayed) + ' ' + pluralLikes(displayed));
    }

    function step(s, dt) {
      const a = -s.k * (s.x - s.t) - s.c * s.v;
      s.v += a * dt;
      s.x += s.v * dt;
    }

    function renderFx() {
      const sq = H.x;
      heart.style.transform = 'scale(' + (sq * (2 - Math.min(sq, 1.15))).toFixed(4) + ',' + sq.toFixed(4) + ')';
      const f = Math.max(0, Math.min(1, F.x));
      hp.style.fill = 'rgba(255,77,109,' + f.toFixed(3) + ')';
      hp.style.stroke = f > 0.5 ? '#FF4D6D' : 'rgba(247,241,232,.82)';
      const k = Math.max(0, Math.min(1, bt / 0.55));
      const e = 1 - Math.pow(1 - k, 3);
      dots.forEach((d, i) => {
        const r = 6 + e * (16 + (i % 2) * 4);
        const a = i / dots.length * Math.PI * 2 + 0.2;
        d.style.opacity = k >= 1 ? '0' : (1 - k * k).toFixed(3);
        d.style.transform = 'translate(' + (Math.cos(a) * r).toFixed(2) + 'px,' + (Math.sin(a) * r).toFixed(2) + 'px) scale(' + (1 - 0.7 * k).toFixed(3) + ')';
      });
    }

    function finishRoll() {
      if (!roll) return;
      displayed = roll.to;
      roll = null;
      setRows(displayed, displayed);
      col.style.transform = 'translateY(0px)';
      updateLabel();
    }

    function showInstant(n) {
      roll = null;
      displayed = n;
      setRows(n, n);
      col.style.transform = 'translateY(0px)';
      updateLabel();
    }

    function ensureFrame() {
      if (raf || reduceMotion()) return;
      last = 0;
      raf = requestAnimationFrame(frame);
    }

    function rollTo(n) {
      if (displayed === null || reduceMotion()) { showInstant(n); return; }
      finishRoll();
      if (displayed === n) return;
      setRows(displayed, n);
      roll = { from: displayed, to: n, start: 0, dur: 340 };
      col.style.transform = 'translateY(0px)';
      ensureFrame();
    }

    function frame(now) {
      if (!last) last = now;
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      for (let i = 0; i < 4; i++) {
        step(H, dt / 4);
        step(F, dt / 4);
      }
      if (roll) {
        if (!roll.start) roll.start = now;
        const p = Math.min(1, Math.max(0, (now - roll.start) / roll.dur));
        const e = 1 - Math.pow(1 - p, 3);
        col.style.transform = 'translateY(' + (-NUM_H * e).toFixed(2) + 'px)';
        if (p >= 1) finishRoll();
      }
      bt += dt;
      renderFx();
      const moving = Math.abs(H.x - H.t) > 0.001 || Math.abs(H.v) > 0.001 ||
        Math.abs(F.x - F.t) > 0.001 || Math.abs(F.v) > 0.001 ||
        !!roll || bt < 0.6;
      if (moving && !reduceMotion()) raf = requestAnimationFrame(frame);
      else {
        raf = 0; last = 0;
        if (roll) finishRoll();
        if (reduceMotion()) {
          H.x = H.t; H.v = 0;
          F.x = F.t; F.v = 0;
        }
        renderFx();
      }
    }

    async function apiFetch(url) {
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), 8000);
      try { return await fetch(url, { cache: 'no-store', signal: ctl.signal }); }
      finally { clearTimeout(timer); }
    }

    async function getCounter(counterKey) {
      try {
        const r = await enqueueLikeRequest(
          () => apiFetch(LIKE_API + '/get/' + LIKE_NS + '/' + encodeURIComponent(counterKey)),
          false,
          () => active
        );
        if (!r) return { ok: false };
        if (r.status === 404) return { ok: true, value: 0 };
        if (!r.ok) return { ok: false };
        const j = await r.json();
        const v = Number(j && j.value);
        return Number.isFinite(v) ? { ok: true, value: Math.max(0, Math.round(v)) } : { ok: false };
      } catch (e) { return { ok: false }; }
    }

    function applyServerValues() {
      const total = Math.max(0, upVal - downVal);
      const first = !serverSeen;
      serverSeen = true;
      lastServerAt = Date.now();
      btn.classList.remove('is-stale');
      if (pending) return;
      if (first) showInstant(total);
      else rollTo(total);
    }

    async function refreshCounters() {
      if (refreshBusy) return;
      if (!active || pending) return;
      refreshBusy = true;
      const ver = stateVersion;
      try {
        const [a, b] = await Promise.all([getCounter(upKey), getCounter(downKey)]);
        if (a.ok && b.ok) {
          if (ver === stateVersion && !pending && active) {
            upVal = a.value;
            downVal = b.value;
            applyServerValues();
          }
        } else if (active) {
          btn.classList.add('is-stale');
        }
      } finally { refreshBusy = false; }
    }

    function startPolling() {
      if (pollTimer) return;
      pollTimer = setInterval(() => {
        if (!active || pending || document.visibilityState !== 'visible') return;
        if (navigator.onLine === false) return;
        refreshCounters();
      }, 20000);
    }

    function activate() {
      if (active) return;
      active = true;
      startPolling();
      if (!serverSeen) {
        refreshCounters();
        clearTimeout(fallbackTimer);
        fallbackTimer = setTimeout(() => {
          if (active && !serverSeen && displayed === null) {
            showInstant(base);
            btn.classList.add('is-stale');
          }
        }, 8000);
      } else if (Date.now() - lastServerAt > 5000) {
        refreshCounters();
      }
    }

    function deactivate() {
      if (!active) return;
      active = false;
      if (pollTimer) { clearInterval(pollTimer); pollTimer = 0; }
      clearTimeout(fallbackTimer);
    }

    btn.addEventListener('click', async () => {
      if (pending) return;
      const shown = roll ? roll.to : (displayed === null ? base : displayed);
      const snapshot = { on, displayed: shown };
      const next = !on;
      stateVersion++;
      on = next;
      pending = true;
      btn.setAttribute('aria-busy', 'true');
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.classList.toggle('is-liked', on);
      try { localStorage.setItem(key, next ? '1' : '0'); } catch (e) {}
      emitLikeState(item.id, next);

      const optimistic = Math.max(0, shown + (next ? 1 : -1));
      if (displayed === null) showInstant(optimistic); else rollTo(optimistic);

      if (next) { H.x = 0.6; H.v = 9; F.t = 1; bt = 0; }
      else { H.x = 0.85; H.v = 3; F.t = 0; bt = 9; }
      updateLabel();
      if (reduceMotion()) {
        H.x = H.t; H.v = 0;
        F.x = F.t; F.v = 0;
        bt = 9;
        renderFx();
      } else {
        renderFx();
        ensureFrame();
      }

      try {
        const r = await enqueueLikeRequest(
          () => apiFetch(LIKE_API + '/hit/' + LIKE_NS + '/' + encodeURIComponent(next ? upKey : downKey)),
          true
        );
        if (!r.ok) throw new Error(r.status === 429 ? 'rate' : 'HTTP ' + r.status);
        const j = await r.json();
        const v = Number(j && j.value);
        if (!Number.isFinite(v)) throw new Error('bad counter response');
        if (next) upVal = Math.max(upVal, Math.round(v));
        else downVal = Math.max(downVal, Math.round(v));
        pending = false;
        stateVersion++;
        on = next;
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        btn.classList.toggle('is-liked', on);
        serverSeen = true;
        lastServerAt = Date.now();
        btn.removeAttribute('aria-busy');
        try { localStorage.setItem(key, next ? '1' : '0'); } catch (e) {}
        btn.classList.remove('is-stale');
        const total = Math.max(0, upVal - downVal);
        applyServerValues();
        showLikeToast((next ? 'Лайк учтён · всего ' : 'Лайк снят · всего ') + formatLikes(total) + ' ' + pluralLikes(total), false);
      } catch (err) {
        pending = false;
        stateVersion++;
        btn.removeAttribute('aria-busy');
        on = snapshot.on;
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        btn.classList.toggle('is-liked', on);
        H.x = H.t = 1; H.v = 0;
        F.x = F.t = on ? 1 : 0; F.v = 0;
        bt = 9;
        renderFx();
        showInstant(snapshot.displayed);
        try { localStorage.setItem(key, snapshot.on ? '1' : '0'); } catch (e) {}
        emitLikeState(item.id, snapshot.on);
        showLikeToast(err && err.message === 'rate'
          ? 'Слишком много запросов. Попробуйте через несколько секунд'
          : 'Не удалось сохранить лайк. Проверьте соединение', true);
        setTimeout(() => { if (active) refreshCounters(); }, 600);
      }
    });

    window.addEventListener('storage', (e) => {
      if (pending) return;
      if (e.key !== key && e.key !== null) return;
      let next = false;
      try { next = localStorage.getItem(key) === '1'; } catch (err) {}
      if (next === on) return;
      on = next;
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.classList.toggle('is-liked', on);
      H.x = H.t = 1; H.v = 0;
      F.x = F.t = on ? 1 : 0; F.v = 0;
      bt = 9;
      renderFx();
      updateLabel();
      emitLikeState(item.id, on);
      setTimeout(() => { if (active) refreshCounters(); }, 300);
    });

    document.addEventListener('visibilitychange', () => {
      if (!active) return;
      if (document.visibilityState === 'visible') refreshCounters();
    });
    window.addEventListener('online', () => { if (active) refreshCounters(); });

    updateLabel();
    setRows('\u2026', '\u2026');
    renderFx();
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) activate();
          else deactivate();
        }
      }, { rootMargin: '80px 0px', threshold: 0.01 });
      io.observe(btn);
    } else {
      activate();
    }
    return btn;
  }

  /* ---------- CART: корзина, которая хранится только на устройстве гостя ---------- */

  const CART_KEY = 'cherry.cart.v1';
  const CART_MAX_QTY = 99;
  const CART_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h2l2.2 10.2a2 2 0 0 0 2 1.6h7.8a2 2 0 0 0 2-1.5L21 8H6.2"/><circle cx="9.7" cy="20" r="1.2"/><circle cx="17.2" cy="20" r="1.2"/></svg>';
  let cartCatalog = new Map();
  let cartState = [];
  let cartControls = new Map();
  let cartUi = null;

  function readStoredCart() {
    try {
      const raw = localStorage.getItem(CART_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) { return []; }
  }

  function saveCart() {
    try { localStorage.setItem(CART_KEY, JSON.stringify(cartState)); } catch (e) {}
  }

  function normalizeCart(raw) {
    const out = [];
    const seen = new Map();
    (Array.isArray(raw) ? raw : []).forEach((entry) => {
      const id = String(entry && entry.id != null ? entry.id : '');
      const item = cartCatalog.get(id);
      if (!item || item.soldOut || item.available === false) return;
      let qty = Math.floor(Number(entry && entry.qty));
      if (!Number.isFinite(qty) || qty < 1) return;
      qty = Math.min(CART_MAX_QTY, qty);
      if (seen.has(id)) {
        const same = out[seen.get(id)];
        same.qty = Math.min(CART_MAX_QTY, same.qty + qty);
      } else {
        seen.set(id, out.length);
        out.push({ id, qty });
      }
    });
    return out;
  }

  function cartQty(id) {
    const entry = cartState.find((e) => e.id === id);
    return entry ? entry.qty : 0;
  }

  function cartTotals() {
    let count = 0;
    let total = 0;
    cartState.forEach((entry) => {
      const item = cartCatalog.get(entry.id);
      if (!item) return;
      count += entry.qty;
      const price = Number(item.price);
      if (Number.isFinite(price)) total += price * entry.qty;
    });
    return { count, total };
  }

  function formatCartMoney(value) {
    const n = Number(value);
    if (!Number.isFinite(n)) return '';
    let text;
    try { text = n.toLocaleString('ru-RU', { maximumFractionDigits: 2 }); }
    catch (e) { text = formatPrice(n); }
    return text + '\u00A0₽';
  }

  function cartItemTitle(item) {
    return item.volume ? item.name + ' (' + item.volume + ')' : item.name;
  }

  function setCartQty(id, next) {
    const item = cartCatalog.get(id);
    if (!item || item.soldOut || item.available === false) return;
    let qty = Math.floor(Number(next));
    if (!Number.isFinite(qty)) return;
    qty = Math.max(0, Math.min(CART_MAX_QTY, qty));
    const index = cartState.findIndex((e) => e.id === id);
    if (index >= 0 && cartState[index].qty === qty) return;
    if (qty === 0) {
      if (index >= 0) cartState.splice(index, 1);
    } else if (index >= 0) {
      cartState[index].qty = qty;
    } else {
      cartState.push({ id, qty });
    }
    saveCart();
    updateCartUI();
  }

  function createCartControl(item) {
    const wrap = el('div', 'cart-control');
    const add = el('button', 'cart-btn');
    add.type = 'button';
    add.setAttribute('aria-label', 'Добавить в корзину: ' + cartItemTitle(item) + ', ' + formatCartMoney(item.price));
    add.appendChild(el('span', 'cart-btn__plus', '+'));
    add.appendChild(document.createTextNode('В корзину'));

    const stepper = el('div', 'cart-stepper');
    stepper.setAttribute('role', 'group');
    const minus = el('button', 'cart-stepper__btn', '−');
    minus.type = 'button';
    const qtyNode = el('span', 'cart-stepper__qty', '0');
    qtyNode.setAttribute('aria-hidden', 'true');
    const plus = el('button', 'cart-stepper__btn', '+');
    plus.type = 'button';
    stepper.append(minus, qtyNode, plus);
    wrap.append(add, stepper);

    const update = () => {
      const qty = cartQty(item.id);
      const title = cartItemTitle(item);
      add.hidden = qty > 0;
      stepper.hidden = qty === 0;
      qtyNode.textContent = String(qty);
      stepper.setAttribute('aria-label', title + ': в корзине ' + qty + ' шт.');
      minus.setAttribute('aria-label', qty <= 1 ? 'Убрать из корзины: ' + title : 'Уменьшить количество: ' + title);
      plus.setAttribute('aria-label', 'Добавить ещё: ' + title);
      plus.disabled = qty >= CART_MAX_QTY;
    };
    cartControls.set(item.id, update);
    update();

    add.addEventListener('click', () => {
      setCartQty(item.id, cartQty(item.id) + 1);
      requestAnimationFrame(() => { if (!plus.hidden) plus.focus({ preventScroll: true }); });
    });
    plus.addEventListener('click', () => setCartQty(item.id, cartQty(item.id) + 1));
    minus.addEventListener('click', () => {
      const qty = cartQty(item.id);
      setCartQty(item.id, qty - 1);
      if (qty <= 1) requestAnimationFrame(() => { if (!add.hidden) add.focus({ preventScroll: true }); });
    });
    return wrap;
  }

  function updateCartUI() {
    cartControls.forEach((update) => update());
    renderCart();
  }

  function openCart() {
    if (!cartUi) return;
    if (typeof cartUi.drawer.showModal === 'function') {
      if (!cartUi.drawer.open) cartUi.drawer.showModal();
    } else {
      cartUi.drawer.setAttribute('open', '');
    }
    document.documentElement.classList.add('cart-open');
  }

  function closeCart() {
    if (!cartUi) return;
    if (typeof cartUi.drawer.close === 'function' && cartUi.drawer.open) cartUi.drawer.close();
    else cartUi.drawer.removeAttribute('open');
    document.documentElement.classList.remove('cart-open');
  }

  function buildEmptyCart() {
    const box = el('div', 'cart-empty');
    const icon = el('span', 'cart-empty__icon');
    icon.innerHTML = CART_ICON;
    icon.firstChild.setAttribute('aria-hidden', 'true');
    box.appendChild(icon);
    box.appendChild(el('p', 'cart-empty__title', 'Корзина пока пуста'));
    box.appendChild(el('p', 'cart-empty__text', 'Добавляйте позиции меню — они сохранятся на этом устройстве.'));
    const go = el('button', 'cart-empty__btn', 'Продолжить выбор');
    go.type = 'button';
    go.dataset.cartAction = 'go-menu';
    box.appendChild(go);
    return box;
  }

  function renderCart() {
    if (!cartUi) return;
    const { count, total } = cartTotals();
    const has = count > 0;
    cartUi.fab.hidden = !has;
    document.documentElement.classList.toggle('cart-filled', has);
    cartUi.fabCount.textContent = count > 99 ? '99+' : String(count);
    cartUi.fabTotal.textContent = has ? formatCartMoney(total) : '';
    cartUi.fab.setAttribute('aria-label', has ? 'Открыть корзину: ' + count + ' шт., ' + formatCartMoney(total) : 'Открыть корзину');
    cartUi.foot.hidden = !has;
    cartUi.titleCount.textContent = has ? count + ' шт.' : '';
    cartUi.total.textContent = formatCartMoney(total);

    if (!has) {
      cartUi.body.replaceChildren(buildEmptyCart());
      return;
    }

    const list = el('ul', 'cart-list');
    cartState.forEach((entry) => {
      const item = cartCatalog.get(entry.id);
      if (!item) return;
      const line = el('li', 'cart-line');
      line.dataset.cartId = entry.id;

      const top = el('div', 'cart-line__top');
      top.appendChild(el('p', 'cart-line__name', cartItemTitle(item)));
      top.appendChild(el('p', 'cart-line__sum', formatCartMoney(item.price * entry.qty)));

      const bottom = el('div', 'cart-line__bottom');
      bottom.appendChild(el('p', 'cart-line__unit', formatCartMoney(item.price) + ' × ' + entry.qty));
      const stepper = el('div', 'cart-stepper cart-stepper--drawer');
      stepper.setAttribute('role', 'group');
      stepper.setAttribute('aria-label', cartItemTitle(item) + ': в корзине ' + entry.qty + ' шт.');
      const minus = el('button', 'cart-stepper__btn', '−');
      minus.type = 'button';
      minus.dataset.cartAction = 'minus';
      minus.dataset.cartId = entry.id;
      minus.setAttribute('aria-label', entry.qty <= 1 ? 'Убрать из корзины: ' + cartItemTitle(item) : 'Уменьшить количество: ' + cartItemTitle(item));
      const qty = el('span', 'cart-stepper__qty', String(entry.qty));
      qty.setAttribute('aria-hidden', 'true');
      const plus = el('button', 'cart-stepper__btn', '+');
      plus.type = 'button';
      plus.dataset.cartAction = 'plus';
      plus.dataset.cartId = entry.id;
      plus.setAttribute('aria-label', 'Добавить ещё: ' + cartItemTitle(item));
      plus.disabled = entry.qty >= CART_MAX_QTY;
      stepper.append(minus, qty, plus);
      bottom.appendChild(stepper);
      line.append(top, bottom);
      list.appendChild(line);
    });
    cartUi.body.replaceChildren(list);
  }

  function focusCartAction(id, action) {
    requestAnimationFrame(() => {
      if (!cartUi || !cartUi.drawer.open) return;
      const buttons = Array.from(cartUi.body.querySelectorAll('button[data-cart-action]'));
      const same = buttons.find((b) => b.dataset.cartId === id && b.dataset.cartAction === action && !b.disabled);
      const next = same || buttons.find((b) => !b.disabled) || cartUi.closeBtn;
      if (next) next.focus({ preventScroll: true });
    });
  }

  function onCartBodyClick(event) {
    const btn = event.target.closest('button[data-cart-action]');
    if (!btn || !cartUi || !cartUi.body.contains(btn)) return;
    const action = btn.dataset.cartAction;
    if (action === 'go-menu') { closeCart(); return; }
    const id = btn.dataset.cartId || '';
    const qty = cartQty(id);
    if (action === 'plus') setCartQty(id, qty + 1);
    else if (action === 'minus') setCartQty(id, qty - 1);
    else return;
    focusCartAction(id, action);
  }

  function clearCart() {
    if (!cartUi || !cartState.length) return;
    cartState = [];
    saveCart();
    updateCartUI();
    requestAnimationFrame(() => {
      if (!cartUi) return;
      const next = cartUi.body.querySelector('.cart-empty__btn') || cartUi.closeBtn;
      next.focus({ preventScroll: true });
    });
  }

  function setupCart(categories) {
    cartCatalog = new Map();
    categories.forEach((cat) => {
      (cat.items || []).forEach((item) => {
        if (item && item.id != null) cartCatalog.set(String(item.id), item);
      });
    });
    const stored = readStoredCart();
    cartState = normalizeCart(stored);
    if (JSON.stringify(stored) !== JSON.stringify(cartState)) saveCart();

    const drawer = document.getElementById('cart-drawer');
    const fab = document.getElementById('cart-fab');
    const body = document.getElementById('cart-body');
    const foot = document.getElementById('cart-foot');
    const closeBtn = document.getElementById('cart-close');
    const clearBtn = document.getElementById('cart-clear');
    if (!drawer || !fab || !body || !foot || !closeBtn || !clearBtn) return;

    cartControls = new Map();
    cartUi = {
      drawer, fab, body, foot, closeBtn, clearBtn,
      fabCount: document.getElementById('cart-fab-count'),
      fabTotal: document.getElementById('cart-fab-total'),
      titleCount: document.getElementById('cart-title-count'),
      total: document.getElementById('cart-total')
    };

    fab.addEventListener('click', openCart);
    closeBtn.addEventListener('click', closeCart);
    clearBtn.addEventListener('click', clearCart);
    body.addEventListener('click', onCartBodyClick);
    drawer.addEventListener('click', (event) => { if (event.target === drawer) closeCart(); });
    drawer.addEventListener('close', () => { document.documentElement.classList.remove('cart-open'); });
    window.addEventListener('storage', (event) => {
      if (event.key !== CART_KEY && event.key !== null) return;
      cartState = normalizeCart(readStoredCart());
      updateCartUI();
    });
    renderCart();
  }

  /* ---------- FAVORITES: общая вкладка избранного по всему меню ---------- */

  let favoriteGroups = [];
  let favoritesTab = null;
  let favoritesTabCount = null;
  let favoritesEmpty = null;
  let favoritesMode = false;
  let tabsController = null;

  function isItemLiked(id) {
    try { return localStorage.getItem(LIKE_STORAGE_PREFIX + id) === '1'; } catch (e) { return false; }
  }

  function favoriteIds() {
    const ids = new Set();
    favoriteGroups.forEach((group) => {
      group.entries.forEach(({ item }) => {
        if (!item.soldOut && item.available !== false && isItemLiked(item.id)) ids.add(String(item.id));
      });
    });
    return ids;
  }

  function updateFavoritesMeta(ids) {
    const count = ids.size;
    if (favoritesTab) {
      favoritesTab.dataset.count = String(count);
      favoritesTab.setAttribute('aria-label', 'Избранное по всему меню: ' + pluralPositions(count));
    }
    if (favoritesTabCount) favoritesTabCount.textContent = count > 99 ? '99+' : String(count);
    if (favoritesMode) {
      const nowName = document.getElementById('now-name');
      const nowCount = document.getElementById('now-count');
      if (nowName) nowName.textContent = 'Избранное';
      if (nowCount) nowCount.textContent = pluralPositions(count);
    }
  }

  function applyFavoritesView() {
    const ids = favoriteIds();
    favoriteGroups.forEach((group) => {
      let visible = 0;
      group.entries.forEach(({ item, node }) => {
        const liked = ids.has(String(item.id));
        node.hidden = favoritesMode && !liked;
        if (liked) visible++;
      });
      group.section.hidden = favoritesMode && visible === 0;
    });
    if (favoritesEmpty) favoritesEmpty.hidden = !(favoritesMode && ids.size === 0);
    updateFavoritesMeta(ids);
    return ids;
  }

  function enterFavoritesView() {
    favoritesMode = true;
    applyFavoritesView();
  }

  function leaveFavoritesView() {
    if (!favoritesMode) return;
    favoritesMode = false;
    applyFavoritesView();
  }

  function refreshFavorites() {
    const active = document.activeElement;
    const wasFavorites = favoritesMode;
    const ids = applyFavoritesView();
    if (wasFavorites && active && typeof active.closest === 'function') {
      const item = active.closest('.item');
      if (item && item.hidden) {
        const fallback = (favoritesEmpty && !favoritesEmpty.hidden && favoritesEmpty.querySelector('button')) || favoritesTab;
        if (fallback) fallback.focus({ preventScroll: true });
      }
    }
    if (wasFavorites && ids.size === 0 && favoritesEmpty) {
      const tabsH = document.getElementById('tabs').getBoundingClientRect().height;
      const y = favoritesEmpty.getBoundingClientRect().top + window.scrollY - tabsH - 12;
      window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
    }
  }

  function setupFavorites() {
    window.addEventListener(LIKE_STATE_EVENT, () => refreshFavorites());
  }

  function buildFavoritesEmpty() {
    const box = el('div', 'favorites-empty');
    box.hidden = true;
    const icon = el('span', 'favorites-empty__icon');
    icon.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3s-7.6-4.6-9.2-9.4C1.7 7.6 3.9 4.5 7.1 4.5c2 0 3.6 1.1 4.9 3 1.3-1.9 2.9-3 4.9-3 3.2 0 5.4 3.1 4.3 6.4-1.6 4.8-9.2 9.4-9.2 9.4z"/></svg>';
    box.appendChild(icon);
    box.appendChild(el('p', 'favorites-empty__title', 'В избранном пока пусто'));
    box.appendChild(el('p', 'favorites-empty__text', 'Нажмите ♥ у любой позиции — она появится здесь. Избранное сохраняется на вашем устройстве.'));
    const all = el('button', 'favorites-empty__btn', 'Перейти ко всему меню');
    all.type = 'button';
    all.addEventListener('click', () => {
      const first = document.querySelector('.tab:not(.tab--favorites)');
      if (first) {
        first.click();
        first.focus({ preventScroll: true });
      }
    });
    box.appendChild(all);
    return box;
  }

  function renderItem(item) {
    const likeable = !!item.likeable && !item.soldOut;
    const canOrder = !item.soldOut;
    const li = el('li', 'item' + (item.image ? ' item--photo' : '') + (item.soldOut ? ' item--soldout' : '') + (likeable ? ' item--likeable' : ''));
    li.dataset.id = item.id;

    const body = el('div', 'item__body');
    const makeThumb = () => {
      const img = document.createElement('img');
      img.className = 'item__thumb';
      img.src = item.image;
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';
      img.width = 72;
      img.height = 72;
      return img;
    };

    if (likeable || canOrder) {
      const actions = el('div', 'item__actions');
      if (likeable) actions.appendChild(createLikeButton(item));
      if (canOrder) actions.appendChild(createCartControl(item));
      li.appendChild(actions);
    }
    if (item.image) {
      const row = el('div', 'item__row');
      row.appendChild(makeThumb());
      row.appendChild(body);
      li.appendChild(row);
    } else {
      li.appendChild(body);
    }

    const main = el('div', 'item__main');
    const name = el('h3', 'item__name', item.name);
    if (item.volume) name.appendChild(el('span', 'item__volume', ' ' + item.volume));
    main.appendChild(name);
    main.appendChild(el('span', 'item__leader'));
    main.appendChild(priceNode(item.price));
    body.appendChild(main);

    if (item.desc) body.appendChild(el('p', 'item__desc', esc(item.desc)));

    if (item.soldOut) {
      if (item.note) body.appendChild(el('p', 'item__note', item.note));
    } else {
      const chips = [];
      if (item.volume) chips.push({ label: item.volume, cls: 'chip' });
      (Array.isArray(item.badges) ? item.badges : []).forEach((b) => {
        if (BADGES[b]) chips.push({ label: BADGES[b].label, cls: 'chip ' + BADGES[b].cls });
      });
      if (chips.length) {
        const meta = el('div', 'item__meta');
        chips.forEach((c) => meta.appendChild(el('span', c.cls, c.label)));
        body.appendChild(meta);
      }
    }

    return li;
  }

  function renderMenu(categories) {
    const main = document.getElementById('menu');
    main.replaceChildren();
    cartControls = new Map();
    favoriteGroups = [];
    favoritesEmpty = null;

    let num = 0;
    categories.forEach((cat) => {
      const items = (cat.items || []).filter((it) => it.available !== false);
      if (!items.length) return;
      num += 1;

      const section = el('section', 'section');
      section.id = 'cat-' + cat.id;
      section.dataset.name = cat.name;

      renderAmbience(section, cat.id);

      const head = el('div', 'section__head');
      const heading = el('div', 'section__heading');
      heading.appendChild(el('span', 'section__num', (num < 10 ? '0' : '') + num));
      heading.appendChild(el('h2', 'section__title', cat.name));
      head.appendChild(heading);
      head.appendChild(el('span', 'section__rule'));
      section.appendChild(head);

      const meta = el('div', 'section__meta');
      meta.appendChild(el('span', 'section__here', 'Вы здесь'));
      if (cat.note) meta.appendChild(el('p', 'section__note', cat.note));
      section.appendChild(meta);

      const list = el('ul', 'items');
      const entries = [];
      items.forEach((it) => {
        const node = renderItem(it);
        list.appendChild(node);
        entries.push({ item: it, node });
      });
      section.appendChild(list);
      favoriteGroups.push({ id: cat.id, section, entries });
      main.appendChild(section);
    });

    favoritesEmpty = buildFavoritesEmpty();
    main.appendChild(favoritesEmpty);
    applyFavoritesView();
  }

  /* ---------- behaviour ---------- */

  function setupReveal() {
    const items = Array.from(document.querySelectorAll('.item'));
    if (!('IntersectionObserver' in window)) {
      items.forEach((i) => i.classList.add('is-in'));
      return;
    }
    items.forEach((item, idx) => {
      item.style.transitionDelay = Math.min(idx % 7, 6) * 35 + 'ms';
    });

    let io = null;
    const reveal = () => {
      if (io) io.disconnect();
      items.forEach((item) => item.classList.remove('is-in'));
      io = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('is-in');
            io.unobserve(e.target);
          }
        });
      }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
      items.forEach((item) => io.observe(item));
    };
    reveal();

    /* Достигли низа — «взводим» эффект. Как только гость начинает
       подниматься вверх, все позиции снова получают стартовое состояние
       и проявляются по мере появления в кадре. */
    let lastY = window.scrollY;
    let armed = window.innerHeight + lastY >= document.documentElement.scrollHeight - 4;
    let raf = 0;
    window.addEventListener('scroll', () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const y = window.scrollY;
        const atBottom = window.innerHeight + y >= document.documentElement.scrollHeight - 4;
        if (atBottom) {
          armed = true;
        } else if (armed && y < lastY - 2) {
          armed = false;
          reveal();
        }
        lastY = y;
      });
    }, { passive: true });
  }

  function setupTopButton() {
    const btn = document.getElementById('to-top');
    if (!btn) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      btn.hidden = window.scrollY <= Math.max(360, window.innerHeight * 0.5);
    };
    window.addEventListener('scroll', () => {
      if (!raf) raf = requestAnimationFrame(update);
    }, { passive: true });
    window.addEventListener('resize', () => {
      if (!raf) raf = requestAnimationFrame(update);
    }, { passive: true });
    btn.addEventListener('click', () => {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
      if (location.hash && history.replaceState) history.replaceState(null, '', location.pathname + location.search);
    });
    update();
  }

  function pluralPositions(n) {
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return n + ' позиция';
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return n + ' позиции';
    return n + ' позиций';
  }

  function setupScrollSpy() {
    const tabs = Array.from(document.querySelectorAll('.tab'));
    const track = document.getElementById('tabs-track');
    const sections = Array.from(document.querySelectorAll('.section'));
    const nowName = document.getElementById('now-name');
    const nowCount = document.getElementById('now-count');
    if (!tabs.length || !sections.length) return;

    let current = '';
    let raf = 0;

    const setActive = (id) => {
      if (id === current) return;
      current = id;

      const activeTab = tabs.find((t) => t.dataset.target === id) || tabs.find((t) => !t.classList.contains('tab--favorites')) || tabs[0];
      tabs.forEach((t) => {
        t.setAttribute('aria-selected', t === activeTab ? 'true' : 'false');
      });
      sections.forEach((s) => s.classList.toggle('is-current', s.id === id));

      if (nowName && activeTab) {
        nowName.textContent = activeTab.dataset.name || activeTab.textContent;
        if (nowCount) nowCount.textContent = pluralPositions(Number(activeTab.dataset.count || 0));
      }

      if (activeTab && track) {
        const tabRect = activeTab.getBoundingClientRect();
        const trackRect = track.getBoundingClientRect();
        const edge = 10;
        if (tabRect.left < trackRect.left + edge) {
          track.scrollBy({ left: tabRect.left - trackRect.left - edge, behavior: 'smooth' });
        } else if (tabRect.right > trackRect.right - edge) {
          track.scrollBy({ left: tabRect.right - trackRect.right + edge, behavior: 'smooth' });
        }
      }
    };

    const update = () => {
      raf = 0;
      if (favoritesMode) return;
      const tabsBottom = document.getElementById('tabs').getBoundingClientRect().bottom;
      let activeId = sections[0].id;
      for (const s of sections) {
        if (s.getBoundingClientRect().top - tabsBottom <= 90) activeId = s.id;
        else break;
      }
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      if (atBottom) activeId = sections[sections.length - 1].id;
      setActive(activeId);
    };

    window.addEventListener('scroll', () => {
      if (!raf) raf = requestAnimationFrame(update);
    }, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    tabsController = {
      setActive(id) {
        current = '';
        setActive(id);
      }
    };
    update();
  }

  function jumpToHash() {
    const id = decodeURIComponent(location.hash.replace('#', ''));
    if (!id) return;
    const target = document.getElementById('cat-' + id) || document.getElementById(id);
    if (!target) return;
    const tabsH = document.getElementById('tabs').getBoundingClientRect().height;
    const y = target.getBoundingClientRect().top + window.scrollY - tabsH - 12;
    requestAnimationFrame(() => window.scrollTo({ top: Math.max(0, y), behavior: 'auto' }));
  }

  /* ---------- boot ---------- */

  function showSkeleton(count) {
    const main = document.getElementById('menu');
    const box = el('div', 'skeleton');
    for (let i = 0; i < count; i++) {
      box.appendChild(el('div', 'sk-line w40'));
      box.appendChild(el('div', 'sk-line w70'));
      box.appendChild(el('div', 'sk-line w55'));
    }
    main.replaceChildren(box);
  }

  async function boot() {
    showSkeleton(3);
    applyFx();
    setupTopButton();
    setupFavorites();
    const fxBtn = document.getElementById('fx-toggle');
    if (fxBtn) {
      fxBtn.addEventListener('click', () => {
        try { localStorage.setItem(FX_ENABLED_KEY, fxEnabled() ? '0' : '1'); } catch (e) {}
        applyFx();
      });
    }
    window.addEventListener('storage', (e) => {
      if (e.key === FX_ENABLED_KEY || e.key === FX_INTENSITY_KEY) applyFx();
    });
    try {
      const res = await fetch(DATA_URL + '?v=' + Date.now(), { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();

      renderVenue(data.venue || {}, data.otherVenue || null);
      const hero = document.querySelector('.hero');
      if (hero) renderAmbience(hero, 'hero');
      const cats = (data.categories || []).filter((c) => (c.items || []).some((i) => i.available !== false));
      renderTabs(cats);
      setupCart(cats);
      renderMenu(cats);
      setupReveal();
      setupScrollSpy();
      jumpToHash();
    } catch (err) {
      const main = document.getElementById('menu');
      main.replaceChildren(el('p', 'notice', 'Не удалось загрузить меню. Проверьте интернет и обновите страницу.'));
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
