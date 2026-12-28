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
    const book = document.getElementById('btn-book');
    if (book && venue.telegram) book.href = 'https://t.me/' + venue.telegram;

    const meta = document.getElementById('hero-meta');
    const phone = document.getElementById('hero-phone');
    if (meta && phone) {
      meta.replaceChildren();
      meta.appendChild(el('span', null, venue.shortAddress || venue.address));
      meta.appendChild(el('span', 'dot', '·'));
      phone.href = telHref(venue.phone);
      phone.textContent = venue.phoneLabel;
      meta.appendChild(phone);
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

    const venueLine = document.getElementById('venue-line');
    if (venueLine && venue.tagline) {
      venueLine.textContent = venue.tagline + ' · Владивосток';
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
        const tabsH = document.getElementById('tabs').getBoundingClientRect().height;
        const y = target.getBoundingClientRect().top + window.scrollY - tabsH - 12;
        window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
        history.replaceState(null, '', '#' + cat.id);
      });
      track.appendChild(btn);
    });
  }

  /* ---------- Like Burst: сердце с искрами и счётчиком ---------- */

  function formatLikes(n) {
    try { return Number(n).toLocaleString('ru-RU'); } catch (e) { return String(n); }
  }

  function createLikeButton(item) {
    const base = Number.isFinite(Number(item.likes)) ? Math.max(0, Math.round(Number(item.likes))) : 0;
    const key = 'cherry.like.' + item.id;
    const COLORS = ['#FF4D6D', '#FF9F0A', '#FFD23F', '#34D17A', '#3EC9FF', '#C69BFF', '#FF6AD5', '#FF4D6D'];
    const NUM_H = 20;
    const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('fx-off');

    let on = false;
    try { on = localStorage.getItem(key) === '1'; } catch (e) {}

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
    col.appendChild(el('b', null, formatLikes(base)));
    col.appendChild(el('b', null, formatLikes(base + 1)));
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
    const N = { x: on ? 1 : 0, v: 0, t: on ? 1 : 0, k: 260, c: 20 };
    let bt = 9;
    let raf = 0;
    let last = 0;

    function setLabel() {
      const n = base + (on ? 1 : 0);
      btn.setAttribute('aria-label', (on ? 'Убрать лайк' : 'Поставить лайк') + ': ' + item.name + ', ' + formatLikes(n));
    }

    function step(s, dt) {
      const a = -s.k * (s.x - s.t) - s.c * s.v;
      s.v += a * dt;
      s.x += s.v * dt;
    }

    function render() {
      const sq = H.x;
      heart.style.transform = 'scale(' + (sq * (2 - Math.min(sq, 1.15))).toFixed(4) + ',' + sq.toFixed(4) + ')';
      const f = Math.max(0, Math.min(1, F.x));
      hp.style.fill = 'rgba(255,77,109,' + f.toFixed(3) + ')';
      hp.style.stroke = f > 0.5 ? '#FF4D6D' : 'rgba(247,241,232,.82)';
      const k = Math.max(0, Math.min(1, bt / 0.55));
      const e = 1 - Math.pow(1 - k, 3);
      dots.forEach((d, i) => {
        const r = 10 + e * (22 + (i % 2) * 6);
        const a = i / dots.length * Math.PI * 2 + 0.2;
        d.style.opacity = k >= 1 ? '0' : (1 - k * k).toFixed(3);
        d.style.transform = 'translate(' + (Math.cos(a) * r).toFixed(2) + 'px,' + (Math.sin(a) * r).toFixed(2) + 'px) scale(' + (1 - 0.7 * k).toFixed(3) + ')';
      });
      col.style.transform = 'translateY(' + (-NUM_H * N.x).toFixed(2) + 'px)';
    }

    function frame(now) {
      if (!last) last = now;
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      for (let i = 0; i < 4; i++) {
        step(H, dt / 4);
        step(F, dt / 4);
        step(N, dt / 4);
      }
      bt += dt;
      render();
      const moving = Math.abs(H.x - H.t) > 0.001 || Math.abs(H.v) > 0.001 ||
        Math.abs(F.x - F.t) > 0.001 || Math.abs(F.v) > 0.001 ||
        Math.abs(N.x - N.t) > 0.001 || Math.abs(N.v) > 0.001 || bt < 0.6;
      if (moving && !reduceMotion()) raf = requestAnimationFrame(frame);
      else { raf = 0; last = 0; }
    }

    btn.addEventListener('click', () => {
      on = !on;
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.classList.toggle('is-liked', on);
      try { localStorage.setItem(key, on ? '1' : '0'); } catch (e) {}
      setLabel();

      if (on) { H.x = 0.6; H.v = 9; F.t = 1; N.t = 1; bt = 0; }
      else { H.x = 0.85; H.v = 3; F.t = 0; N.t = 0; bt = 9; }

      if (reduceMotion()) {
        H.x = H.t; H.v = 0;
        F.x = F.t; F.v = 0;
        N.x = N.t; N.v = 0;
        render();
        return;
      }
      render();
      if (!raf) { last = 0; raf = requestAnimationFrame(frame); }
    });

    setLabel();
    render();
    return btn;
  }

  function renderItem(item) {
    const likeable = !!item.likeable && !item.soldOut;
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

    if (likeable) {
      const wrap = el('div', 'item__row item__row--like');
      if (item.image) wrap.appendChild(makeThumb());
      wrap.appendChild(createLikeButton(item));
      wrap.appendChild(body);
      li.appendChild(wrap);
    } else if (item.image) {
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
      items.forEach((it) => list.appendChild(renderItem(it)));
      section.appendChild(list);
      main.appendChild(section);
    });
  }

  /* ---------- behaviour ---------- */

  function setupReveal() {
    const items = document.querySelectorAll('.item');
    if (!('IntersectionObserver' in window)) {
      items.forEach((i) => i.classList.add('is-in'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
    items.forEach((i, idx) => {
      i.style.transitionDelay = Math.min(idx % 7, 6) * 35 + 'ms';
      io.observe(i);
    });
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

      const activeTab = tabs.find((t) => t.dataset.target === id) || tabs[0];
      tabs.forEach((t) => {
        t.setAttribute('aria-selected', t === activeTab ? 'true' : 'false');
      });
      sections.forEach((s) => s.classList.toggle('is-current', s.id === id));

      if (nowName && activeTab) {
        nowName.textContent = activeTab.dataset.name || activeTab.textContent;
        if (nowCount) nowCount.textContent = pluralPositions(Number(activeTab.dataset.count || 0));
      }

      if (activeTab && track) {
        const left = activeTab.offsetLeft - (track.clientWidth - activeTab.offsetWidth) / 2;
        track.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
      }
    };

    const update = () => {
      raf = 0;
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
