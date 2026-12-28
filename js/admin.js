/* Cherry — menu admin.
   Static, no backend: edits go straight to the GitHub repository via the REST API.
   Only the MENU OWNER should ever open this page. */

(function () {
  'use strict';

  /* ------------------------------------------------------------------ *
   *  Смените пароль: введите свой пароль в PASS_INPUT и скопируйте
   *  хеш, который покажет консоль при первом входе.
   *  Пока PASS_HASH пуст — действует пароль по умолчанию из DEMO_PASS.
   * ------------------------------------------------------------------ */

  const DEMO_PASS = 'cherry2026';
  const PASS_HASH = ''; // установите здесь sha256(пароль), чтобы убрать пароль по умолчанию

  const STORE = {
    pass: 'cherry.admin.pass',
    token: 'cherry.admin.token',
    repo: 'cherry.admin.repo',
    branch: 'cherry.admin.branch',
    auth: 'cherry.admin.auth',
    draft: 'cherry.admin.draft',
    fx: 'cherry.fx.intensity'
  };

  const DEFAULTS = {
    repo: 'ALEXCHERRYVL/KALINAMENU',
    branch: 'main',
    path: 'data/menu.json'
  };

  const BADGE_KEYS = ['hit', 'signature', 'strong', 'soft', 'new'];
  const SEASONS = ['newyear', 'petals'];
  const DEFAULT_SEASON = 'newyear';

  /* ---------------------------- helpers ---------------------------- */

  const $ = (id) => document.getElementById(id);
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} },
    del: (k) => { try { localStorage.removeItem(k); } catch (e) {} }
  };

  async function sha256(text) {
    if (window.crypto && crypto.subtle) {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
      return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
    }
    // Fallback — не криптостойкий, только чтобы вход работал по http на локальном сервере.
    let h = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return 'fnv' + h.toString(16).padStart(8, '0');
  }

  let toastTimer = 0;
  function toast(msg, isError) {
    const t = $('toast');
    t.textContent = msg;
    t.className = 'toast' + (isError ? ' toast--error' : '');
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, isError ? 5200 : 2600);
  }

  function banner(msg, kind) {
    const b = $('banner');
    if (!msg) { b.hidden = true; return; }
    b.textContent = msg;
    b.className = 'banner' + (kind ? ' banner--' + kind : '');
    b.hidden = false;
  }

  const uid = () => 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  const clone = (o) => JSON.parse(JSON.stringify(o));

  function stars(n) {
    return '₽';
  }

  /* ---------------------------- state ---------------------------- */

  const state = {
    data: null,       // загруженное меню
    baseline: null,   // снимок «как на сервере» для отмены
    activeCat: null,
    sha: null,        // sha файла в репозитории (нужен для обновления)
    settings: { repo: DEFAULTS.repo, branch: DEFAULTS.branch, token: '', fx: 100 }
  };

  /* ---------------------------- auth ---------------------------- */

  let currentHash = null;

  async function resolveHash() {
    if (PASS_HASH) return PASS_HASH;
    const custom = store.get(STORE.pass);
    if (custom) return custom;
    return sha256(DEMO_PASS);
  }

  async function isAuthed() {
    if (sessionStorage.getItem(STORE.auth) === '1') return true;
    return false;
  }

  async function login(pass) {
    const hash = await sha256(pass);
    const expected = await resolveHash();
    if (hash === expected) {
      sessionStorage.setItem(STORE.auth, '1');
      return true;
    }
    return false;
  }

  function showApp() {
    $('gate').hidden = true;
    document.querySelector('.gate').hidden = true;
    $('app').hidden = false;
    start();
  }

  /* ---------------------------- data io ---------------------------- */

  function ghHeaders() {
    const h = { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
    if (state.settings.token) h.Authorization = 'Bearer ' + state.settings.token;
    return h;
  }

  const api = (p) => 'https://api.github.com/repos/' + state.settings.repo + p;

  function b64encode(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return btoa(bin);
  }

  function b64decode(b64) {
    const bin = atob(String(b64).replace(/\s/g, ''));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }

  async function loadMenu() {
    // 1. локально (быстро, всегда свежее локальное состояние)
    const localRes = await fetch(DEFAULTS.path + '?v=' + Date.now(), { cache: 'no-store' });
    if (!localRes.ok) throw new Error('HTTP ' + localRes.status);
    let remote = null;

    // 2. из репозитория, чтобы не затереть чужие правки
    if (state.settings.token) {
      try {
        const r = await fetch(api('/contents/' + DEFAULTS.path + '?ref=' + state.settings.branch), { headers: ghHeaders() });
        if (r.ok) {
          const json = await r.json();
          remote = { data: JSON.parse(b64decode(json.content)), sha: json.sha };
        }
      } catch (e) {
        // офлайн или нет прав — остаёмся на локальной копии
      }
    }

    if (remote) {
      state.data = remote.data;
      state.sha = remote.sha;
    } else {
      state.data = await localRes.json();
    }
    state.baseline = clone(state.data);
    state.activeCat = firstCatId();
    syncSeasonControl();
  }

  function firstCatId() {
    const c = (state.data.categories || []).find((x) => (x.items || []).length) || (state.data.categories || [])[0];
    return c ? c.id : null;
  }

  function findCat(id) {
    return (state.data.categories || []).find((c) => c.id === id) || null;
  }

  function findItem(catId, itemId) {
    const cat = findCat(catId);
    return cat ? (cat.items || []).find((i) => i.id === itemId) : null;
  }

  /* ---------------------------- season ---------------------------- */

  function normalizeSeason(value) {
    return SEASONS.includes(value) ? value : DEFAULT_SEASON;
  }

  function getSeason() {
    const effects = state.data && state.data.effects;
    return normalizeSeason(effects && typeof effects === 'object' ? effects.season : undefined);
  }

  function syncSeasonControl() {
    const sel = $('set-season');
    if (!sel) return;
    sel.value = getSeason();
  }

  function setSeason(value) {
    if (!state.data) return;
    const season = normalizeSeason(value);
    const effects = state.data.effects;
    if (!effects || typeof effects !== 'object' || Array.isArray(effects)) {
      state.data.effects = {};
    }
    state.data.effects.season = season;
  }

  /* ---------------------------- dirty ---------------------------- */

  function isDirty() {
    return JSON.stringify(state.data) !== JSON.stringify(state.baseline);
  }

  function refreshSavebar() {
    const info = $('savebar-info');
    const dirty = isDirty();
    const count = (state.data.categories || []).reduce((n, c) => n + (c.items || []).length, 0);
    if (dirty) {
      info.innerHTML = '<b>Есть несохранённые изменения</b><br>Нажмите «Сохранить»';
    } else {
      info.innerHTML = 'Всё сохранено · позиций: ' + count;
    }
    $('btn-save').disabled = !dirty;
    $('btn-revert').disabled = !dirty;
    $('btn-save').style.opacity = dirty ? '1' : '.45';
    $('btn-revert').style.opacity = dirty ? '1' : '.45';
  }

  /* ---------------------------- render ---------------------------- */

  function renderCats() {
    const nav = $('cats');
    nav.replaceChildren();
    (state.data.categories || []).forEach((cat) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'cat';
      b.textContent = cat.name;
      b.setAttribute('aria-current', cat.id === state.activeCat ? 'true' : 'false');
      b.addEventListener('click', () => {
        state.activeCat = cat.id;
        renderCats();
        renderRows();
      });
      nav.appendChild(b);
    });
  }

  function renderRows() {
    const ed = $('editor');
    ed.replaceChildren();

    const cat = findCat(state.activeCat);
    if (!cat) {
      ed.appendChild(elP('empty', 'Нет категорий'));
      return;
    }

    const head = document.createElement('div');
    head.className = 'editor__head';
    const title = document.createElement('h2');
    title.className = 'editor__title';
    title.textContent = cat.name;
    const count = document.createElement('span');
    count.className = 'editor__count';
    count.textContent = (cat.items || []).length + ' шт.';
    const add = document.createElement('button');
    add.type = 'button';
    add.className = 'btn-add';
    add.textContent = '+ Позиция';
    add.addEventListener('click', () => openItem(null));

    const wrap = document.createElement('div');
    wrap.appendChild(title);
    wrap.appendChild(count);
    head.appendChild(wrap);
    head.appendChild(add);
    ed.appendChild(head);

    if (!(cat.items || []).length) {
      ed.appendChild(elP('empty', 'В этой категории пока пусто. Нажмите «+ Позиция».'));
      return;
    }

    const list = document.createElement('ul');
    list.className = 'rows';

    cat.items.forEach((item) => {
      const li = document.createElement('li');
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'row' + (item.available === false ? ' row--off' : '') + (item.soldOut ? ' row--sold' : '');

      if (item.image) {
        const img = document.createElement('img');
        img.className = 'row__thumb';
        img.src = item.image;
        img.alt = '';
        img.loading = 'lazy';
        row.appendChild(img);
      }

      const body = document.createElement('div');
      body.className = 'row__body';
      const name = document.createElement('div');
      name.className = 'row__name';
      name.textContent = item.name || '—';
      const sub = document.createElement('div');
      sub.className = 'row__sub';
      const bits = [];
      if (item.soldOut) bits.push(item.note || 'временно нет');
      if (item.volume) bits.push(item.volume);
      if (item.desc) bits.push(item.desc);
      sub.textContent = bits.join(' · ') || 'без описания';
      body.appendChild(name);
      body.appendChild(sub);
      row.appendChild(body);

      const price = document.createElement('div');
      price.className = 'row__price';
      price.textContent = item.price != null ? item.price + ' ₽' : '—';
      row.appendChild(price);

      row.addEventListener('click', () => openItem(item.id));
      li.appendChild(row);
      list.appendChild(li);
    });

    ed.appendChild(list);
  }

  function elP(cls, text) {
    const p = document.createElement('p');
    p.className = cls;
    p.textContent = text;
    return p;
  }

  /* ---------------------------- item modal ---------------------------- */

  let editing = null; // { catId, itemId }  itemId === null => новый

  function fillCategorySelect(current) {
    const sel = $('f-category');
    sel.replaceChildren();
    (state.data.categories || []).forEach((c) => {
      const o = document.createElement('option');
      o.value = c.id;
      o.textContent = c.name;
      sel.appendChild(o);
    });
    sel.value = current;
  }

  function openItem(itemId) {
    const catId = state.activeCat;
    const item = itemId ? findItem(catId, itemId) : null;
    editing = { catId, itemId };

    $('item-title').textContent = item ? 'Изменить позицию' : 'Новая позиция';
    $('f-name').value = item ? item.name || '' : '';
    $('f-desc').value = item ? item.desc || '' : '';
    $('f-price').value = item && item.price != null ? item.price : '';
    $('f-volume').value = item ? item.volume || '' : '';
    fillCategorySelect(catId);

    const badges = (item && Array.isArray(item.badges)) ? item.badges : [];
    document.querySelectorAll('.badges input[type="checkbox"]').forEach((cb) => {
      cb.checked = badges.includes(cb.value);
    });

    $('f-available').checked = item ? item.available !== false : true;
    $('f-soldout').checked = item ? !!item.soldOut : false;
    $('f-note').value = item && item.note ? item.note : '';

    const preview = $('f-preview');
    if (item && item.image) {
      preview.src = item.image;
      preview.hidden = false;
    } else {
      preview.removeAttribute('src');
      preview.hidden = true;
    }
    $('f-image').value = '';
    $('btn-delete').style.display = item ? '' : 'none';

    $('item-modal').hidden = false;
  }

  function closeItem() {
    $('item-modal').hidden = true;
    editing = null;
  }

  let pendingImage = null; // { file } — файл ещё не загружен в репозиторий

  $('f-image').addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    pendingImage = { file };
    const url = URL.createObjectURL(file);
    const preview = $('f-preview');
    preview.src = url;
    preview.hidden = false;
  });

  function commitItem() {
    if (!editing) return;
    const name = $('f-name').value.trim();
    if (!name) { toast('Укажите название', true); return; }
    const priceRaw = $('f-price').value.trim();
    const price = priceRaw === '' ? null : Number(priceRaw);
    if (price != null && (!isFinite(price) || price < 0)) { toast('Некорректная цена', true); return; }

    const catId = $('f-category').value;
    const badges = Array.from(document.querySelectorAll('.badges input[type="checkbox"]'))
      .filter((cb) => cb.checked).map((cb) => cb.value);

    const targetCat = findCat(catId);
    if (!targetCat) { toast('Категория не найдена', true); return; }

    let item;
    if (editing.itemId) {
      item = findItem(editing.catId, editing.itemId);
      if (!item) { toast('Позиция не найдена', true); return; }
      // если категорию сменили — переносим
      if (catId !== editing.catId) {
        const from = findCat(editing.catId);
        from.items = from.items.filter((i) => i.id !== item.id);
        targetCat.items.push(item);
      }
    } else {
      item = { id: uid(), name: '', desc: '', price: 0, volume: '', badges: [], image: null, available: true, likeable: true };
      targetCat.items.push(item);
    }

    item.name = name;
    item.desc = $('f-desc').value.trim();
    item.price = price;
    item.volume = $('f-volume').value.trim() || '';
    item.badges = badges.filter((b) => BADGE_KEYS.includes(b));
    item.available = $('f-available').checked;
    item.soldOut = $('f-soldout').checked;
    const note = $('f-note').value.trim();
    if (item.soldOut && note) item.note = note;
    else if (!item.soldOut) delete item.note;
    if (pendingImage) item._pendingImage = pendingImage.file;

    state.activeCat = catId;
    closeItem();
    pendingImage = null;
    renderCats();
    renderRows();
    refreshSavebar();
    toast('Готово. Не забудьте нажать «Сохранить»');
  }

  function deleteItem() {
    if (!editing || !editing.itemId) return;
    const item = findItem(editing.catId, editing.itemId);
    const label = item ? item.name : 'позицию';
    if (!window.confirm('Удалить «' + label + '» из меню?')) return;
    const cat = findCat(editing.catId);
    cat.items = cat.items.filter((i) => i.id !== editing.itemId);
    closeItem();
    renderRows();
    refreshSavebar();
    toast('Удалено локально. Нажмите «Сохранить»');
  }

  /* ---------------------------- save ---------------------------- */

  async function fileToBase64(file) {
    const buf = await file.arrayBuffer();
    const bytes = new Uint8Array(buf);
    let bin = '';
    const CHUNK = 0x8000;
    for (let i = 0; i < bytes.length; i += CHUNK) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + CHUNK));
    }
    return btoa(bin);
  }

  function safeName(name) {
    return name.toLowerCase()
      .replace(/[^a-z0-9а-яё]+/gi, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'item';
  }

  async function putFile(path, contentB64, message) {
    const res = await fetch(api('/contents/' + path), {
      method: 'PUT',
      headers: Object.assign({ 'Content-Type': 'application/json' }, ghHeaders()),
      body: JSON.stringify({
        message: message,
        content: contentB64,
        branch: state.settings.branch
      })
    });
    if (!res.ok) {
      const t = await res.text();
      throw new Error('GitHub ' + res.status + ': ' + t.slice(0, 200));
    }
    return res.json();
  }

  async function uploadImages() {
    const jobs = [];
    (state.data.categories || []).forEach((cat) => {
      (cat.items || []).forEach((item) => {
        if (!item._pendingImage) return;
        jobs.push((async () => {
          const file = item._pendingImage;
          const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
          const path = 'assets/menu/' + safeName(item.name) + '-' + Date.now().toString(36) + '.' + ext;
          const b64 = await fileToBase64(file);
          await putFile(path, b64, 'Фото: ' + item.name);
          item.image = path;
          delete item._pendingImage;
        })());
      });
    });
    await Promise.all(jobs);
  }

  async function saveAll() {
    const btn = $('btn-save');
    btn.disabled = true;
    btn.textContent = 'Сохраняю…';
    banner('');

    try {
      if (state.settings.token) {
        await uploadImages();

        // Если токен добавили уже после открытия редактора, sha файла ещё не загружен —
        // получаем его перед сохранением, иначе GitHub отклонит обновление (422).
        if (!state.sha) {
          try {
            const head = await fetch(api('/contents/' + DEFAULTS.path + '?ref=' + encodeURIComponent(state.settings.branch)), {
              headers: ghHeaders(),
              cache: 'no-store'
            });
            if (head.ok) {
              const meta = await head.json();
              state.sha = meta.sha;
            }
          } catch (e) {}
        }

        const content = JSON.stringify(stripPrivate(state.data), null, 2) + '\n';
        const res = await fetch(api('/contents/' + DEFAULTS.path), {
          method: 'PUT',
          headers: Object.assign({ 'Content-Type': 'application/json' }, ghHeaders()),
          body: JSON.stringify({
            message: 'Меню: обновление ' + new Date().toLocaleString('ru-RU'),
            content: b64encode(content),
            branch: state.settings.branch,
            sha: state.sha || undefined
          })
        });

        if (!res.ok) {
          const t = await res.text();
          if (res.status === 409) {
            throw new Error('Файл на сервере изменился. Обновите страницу и повторите.');
          }
          throw new Error('GitHub ' + res.status + ': ' + t.slice(0, 180));
        }

        const json = await res.json();
        if (json.content && json.content.sha) state.sha = json.content.sha;

        state.baseline = clone(state.data);
        banner('Сохранено на сервере. Сайт обновится в течение минуты.', 'ok');
        toast('Опубликовано');
      } else {
        state.baseline = clone(state.data);
        banner('Сохранено только на этом устройстве — гости изменений не увидят. Добавьте GitHub-токен в ⚙ настройках и нажмите «Сохранить» ещё раз.', '');
        toast('Только на этом устройстве — не опубликовано');
      }

      syncSeasonControl();
      refreshSavebar();
    } catch (err) {
      banner(err.message || String(err), 'error');
      toast('Не удалось сохранить', true);
    } finally {
      syncSeasonControl();
      btn.textContent = 'Сохранить';
      refreshSavebar();
    }
  }

  function stripPrivate(data) {
    const copy = clone(data);
    (copy.categories || []).forEach((c) => {
      (c.items || []).forEach((i) => { delete i._pendingImage; });
    });
    return copy;
  }

  function revert() {
    if (!isDirty()) return;
    if (!window.confirm('Отменить все изменения и вернуть сохранённую версию?')) return;
    state.data = clone(state.baseline);
    syncSeasonControl();
    state.activeCat = findCat(state.activeCat) ? state.activeCat : firstCatId();
    renderCats();
    renderRows();
    refreshSavebar();
    toast('Изменения отменены');
  }

  /* ---------------------------- settings ---------------------------- */

  function openSettings() {
    $('set-token').value = state.settings.token || '';
    $('set-repo').value = state.settings.repo || DEFAULTS.repo;
    $('set-branch').value = state.settings.branch || DEFAULTS.branch;
    $('set-fx').value = String(Math.round(state.settings.fx));
    updateFxLabel();
    $('set-pass').value = '';
    $('settings').hidden = false;
  }

  function updateFxLabel() {
    const v = Number($('set-fx').value);
    const val = $('set-fx-val');
    if (val) val.textContent = v + '%';
    if ($('set-fx')) $('set-fx').style.setProperty('--range-fill', v + '%');
  }

  function closeSettings() {
    $('settings').hidden = true;
  }

  async function saveSettingsHandler() {
    const token = $('set-token').value.trim();
    const repo = $('set-repo').value.trim() || DEFAULTS.repo;
    const branch = $('set-branch').value.trim() || DEFAULTS.branch;
    const pass = $('set-pass').value;
    const fx = Math.max(0, Math.min(100, Number($('set-fx').value) || 0));

    state.settings.token = token;
    state.settings.repo = repo;
    state.settings.branch = branch;
    state.settings.fx = fx;
    store.set(STORE.token, token);
    store.set(STORE.repo, repo);
    store.set(STORE.branch, branch);
    store.set(STORE.fx, String(fx / 100));

    if (pass) {
      store.set(STORE.pass, await sha256(pass));
      toast('Пароль изменён на этом устройстве');
    } else {
      toast('Настройки сохранены');
    }
    closeSettings();
    banner('');
  }

  /* ---------------------------- boot ---------------------------- */

  function loadSettings() {
    state.settings.token = store.get(STORE.token) || '';
    state.settings.repo = store.get(STORE.repo) || DEFAULTS.repo;
    state.settings.branch = store.get(STORE.branch) || DEFAULTS.branch;
    const fx = parseFloat(store.get(STORE.fx));
    state.settings.fx = isFinite(fx) ? Math.max(0, Math.min(1, fx)) * 100 : 100;
  }

  async function start() {
    loadSettings();
    if (!state.settings.token) {
      banner('Режим без публикации: изменения сохраняются только на этом устройстве. Добавьте GitHub-токен в ⚙ настройках, чтобы менять меню для гостей.');
    }
    try {
      await loadMenu();
    } catch (err) {
      banner('Не удалось загрузить меню: ' + (err.message || err), 'error');
      return;
    }
    renderCats();
    renderRows();
    syncSeasonControl();
    refreshSavebar();
  }

  function bind() {
    // gate
    $('gate-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const pass = $('gate-pass').value;
      const ok = await login(pass);
      if (ok) {
        $('gate-error').textContent = '';
        showApp();
      } else {
        $('gate-error').textContent = 'Неверный пароль';
        $('gate-pass').value = '';
        $('gate-pass').focus();
      }
    });

    $('gate-help').addEventListener('click', () => {
      const box = $('gate-helpbox');
      box.hidden = !box.hidden;
    });

    $('btn-logout').addEventListener('click', () => {
      if (isDirty() && !window.confirm('Есть несохранённые изменения. Выйти?')) return;
      sessionStorage.removeItem(STORE.auth);
      location.reload();
    });

    $('btn-save').addEventListener('click', saveAll);
    $('btn-revert').addEventListener('click', revert);

    $('set-season').addEventListener('change', (e) => {
      setSeason(e.target.value);
      syncSeasonControl();
      refreshSavebar();
    });

    $('btn-settings').addEventListener('click', openSettings);
    $('btn-settings-cancel').addEventListener('click', closeSettings);
    $('btn-settings-save').addEventListener('click', saveSettingsHandler);
    $('set-fx').addEventListener('input', updateFxLabel);

    $('btn-item-done').addEventListener('click', commitItem);
    $('btn-delete').addEventListener('click', deleteItem);

    $('item-modal').addEventListener('click', (e) => {
      if (e.target === $('item-modal')) closeItem();
    });
    $('settings').addEventListener('click', (e) => {
      if (e.target === $('settings')) closeSettings();
    });

    window.addEventListener('beforeunload', (e) => {
      if (isDirty()) { e.preventDefault(); e.returnValue = ''; }
    });
  }

  async function boot() {
    bind();
    if (await isAuthed()) {
      showApp();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
