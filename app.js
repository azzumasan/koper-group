(() => {
  'use strict';

  const CFG = window.KOPER_CONFIG || {};
  const { t, tTitle, tSpec, lang, translateDOM, setLang } = window.KOPIR_I18N;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const state = {
    products: [], cats: [], byId: new Map(),
    user: null, favs: new Set(), leads: [], doorCfg: {},
    cat: 'korpus', tab: 'saved', authMode: 'login', mode: 'usual',
    calcText: '',
  };

  /* ---------------------------------------------------------------- иконки товаров */
  const ICONS = {
    wardrobe: '<rect x="38" y="14" width="84" height="88" rx="3"/><path d="M80 14v88M72 52v14M88 52v14M44 102v8M116 102v8"/>',
    kitchen: '<rect x="22" y="16" width="116" height="24" rx="2"/><path d="M60 16v24M100 16v24"/><path d="M18 62h124" stroke-width="3.4"/><rect x="26" y="66" width="108" height="40" rx="2"/><path d="M62 66v40M98 66v40"/>',
    shelf: '<rect x="50" y="22" width="60" height="36" rx="3"/><path d="M80 58v8"/><rect x="26" y="66" width="108" height="32" rx="3"/><path d="M80 66v32M26 98v8M134 98v8"/>',
    sofa: '<path d="M38 60V50a12 12 0 0 1 12-12h60a12 12 0 0 1 12 12v10"/><rect x="22" y="58" width="116" height="32" rx="9"/><path d="M80 60v30M36 90v10M124 90v10"/>',
    armchair: '<path d="M54 64V44a12 12 0 0 1 12-12h28a12 12 0 0 1 12 12v20"/><rect x="38" y="62" width="14" height="30" rx="6"/><rect x="108" y="62" width="14" height="30" rx="6"/><rect x="50" y="68" width="60" height="24" rx="6"/><path d="M52 92v10M108 92v10"/>',
    table: '<ellipse cx="80" cy="46" rx="56" ry="11"/><path d="M80 57v43"/><ellipse cx="80" cy="102" rx="26" ry="5"/>',
    chair: '<path d="M52 64V22h56v42"/><path d="M80 22v42"/><rect x="46" y="64" width="68" height="9" rx="3"/><path d="M52 73l-3 32M108 73l3 32"/>',
    desk: '<rect x="20" y="42" width="120" height="9" rx="3"/><rect x="26" y="51" width="38" height="50" rx="2"/><path d="M26 76h38M45 62v2M45 88v2M134 51v50"/>',
    door: '<rect x="50" y="12" width="60" height="98" rx="2"/><rect x="59" y="22" width="42" height="34" rx="1"/><rect x="59" y="64" width="42" height="36" rx="1"/><circle cx="102" cy="62" r="2.6"/>',
    'door-arch': '<path d="M50 110V48a30 30 0 0 1 60 0v62z"/><path d="M80 18v92"/><circle cx="72" cy="66" r="2.6"/><circle cx="88" cy="66" r="2.6"/>',
    parquet: '<rect x="22" y="16" width="116" height="88" rx="3"/><path d="M22 40l14-9 14 9 14-9 14 9 14-9 14 9 14-9 14 9M22 62l14-9 14 9 14-9 14 9 14-9 14 9 14-9 14 9M22 84l14-9 14 9 14-9 14 9 14-9 14 9 14-9 14 9" fill="none"/>',
    planks: '<rect x="22" y="18" width="116" height="84" rx="3"/><path d="M22 46h116M22 74h116M70 18v28M112 46v28M52 74v28"/>',
    wallpaper: '<path d="M30 28v62"/><path d="M78 28v62"/><ellipse cx="54" cy="28" rx="24" ry="8"/><ellipse cx="54" cy="28" rx="6" ry="2"/><path d="M30 90a24 8 0 0 0 48 0"/><path d="M78 90h58V40H92"/><circle cx="104" cy="56" r="3"/><circle cx="122" cy="56" r="3"/><circle cx="113" cy="72" r="3"/>',
    bucket: '<path d="M38 42h84l-8 58H46z"/><ellipse cx="80" cy="42" rx="42" ry="7"/><path d="M42 42a38 28 0 0 1 76 0"/><path d="M72 70c0-8 6-12 12-12 0 8-4 14-12 12zM72 70v8"/>',
    panels: '<rect x="24" y="16" width="112" height="88" rx="3"/><path d="M42 16v88M58 16v88M80 16v88M98 16v88M116 16v88"/><path d="M32 40c4 6 2 14-2 20M68 50c-3 8-1 16 3 22M108 34c4 8 2 16-2 24"/>',
    plinth: '<path d="M18 92h124"/><rect x="18" y="74" width="124" height="18" rx="2"/><path d="M18 82h124"/><path d="M26 30h108M26 46h108M26 62h108" stroke-dasharray="3 7"/>',
    faucet: '<path d="M60 100V50a24 24 0 0 1 24-24h24v22"/><rect x="104" y="48" width="10" height="7" rx="2"/><path d="M60 40l-16-7"/><rect x="48" y="100" width="24" height="8" rx="2"/><path d="M109 66v4M109 78v4"/>',
    bathtub: '<path d="M18 58h124v10a24 24 0 0 1-24 24H42a24 24 0 0 1-24-24z"/><path d="M40 92l-3 10M120 92l3 10"/><path d="M118 58V34h-16"/><path d="M30 44c0-6 6-8 6-14M46 44c0-6 6-8 6-14"/>',
    toilet: '<rect x="86" y="18" width="40" height="34" rx="6"/><path d="M38 58h78v8c0 24-18 32-39 32S38 90 38 66z"/><path d="M62 98v8h30v-8"/><path d="M100 34h12"/><path d="M46 28v14M39 35h14"/>',
    vanity: '<rect x="24" y="58" width="112" height="46" rx="3"/><path d="M80 58v46M70 80v4M90 80v4"/><rect x="18" y="48" width="124" height="10" rx="3"/><path d="M56 48a24 16 0 0 1 48 0z"/><path d="M80 20v10h10"/>',
    sink: '<path d="M26 48h108c0 26-24 40-54 40S26 74 26 48z"/><path d="M80 48V28h14"/><path d="M80 88v14M60 102h40"/><circle cx="128" cy="26" r="13"/><path d="M121 26l5 5 9-10"/>',
    counter: '<path d="M34 72l20-32h88l-20 32z"/><path d="M34 72h88v14H34z"/><path d="M122 72l20-32v14l-20 32"/><circle cx="64" cy="54" r="1.6"/><circle cx="84" cy="48" r="1.6"/><circle cx="102" cy="58" r="1.6"/><circle cx="116" cy="48" r="1.6"/><path d="M40 86v18M116 86v18"/>',
    box: '<rect x="34" y="34" width="92" height="64" rx="4"/><path d="M34 54h92"/>',
  };
  const icon = (name) => `<svg viewBox="0 0 160 120" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.box}</svg>`;
  const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2Z"/></svg>';

  /* ---------------------------------------------------------------- сервер */
  async function api(path, opts = {}) {
    const o = { method: opts.method || 'GET', headers: {}, credentials: 'same-origin' };
    if (opts.body !== undefined) {
      o.headers['Content-Type'] = 'application/json';
      o.body = JSON.stringify(opts.body);
    }
    let res;
    try { res = await fetch(path, o); }
    catch { throw new Error(t('Нет связи с сервером. Проверьте интернет и попробуйте ещё раз.')); }
    let data = null;
    try { data = await res.json(); } catch { /* ответ без тела */ }
    if (!res.ok) throw new Error((data && data.error) || t('Что-то пошло не так. Попробуйте ещё раз.'));
    return data;
  }

  /* ---------------------------------------------------------------- помощники */
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* приватный режим */ } },
    del(k) { try { localStorage.removeItem(k); } catch { /* ничего */ } },
  };

  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 3200);
  }

  const FORMATS = { vip: t('PRIVATE: индивидуальная поездка'), group: t('Group: групповая поездка'), office: t('Выбор в офисе'), unknown: t('Формат не выбран') };
  const BUDGETS = { lt5: t('до 5 млн ₸'), '5-15': '5–15 млн ₸', '10-20': '10–20 млн ₸', '20-40': '20–40 млн ₸', gt40: t('более 40 млн ₸'), unknown: t('бюджет не указан') };
  const STATUS = { new: [t('Принята'), 'st-new'], work: [t('В работе'), 'st-work'], done: [t('Закрыта'), 'st-done'] };

  const fmtDate = (iso) => {
    const d = new Date(iso);
    return isNaN(d) ? '' : d.toLocaleDateString(lang === 'kk' ? 'kk-KZ' : 'ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
  };

  /* ---------------------------------------------------------------- избранное */
  function loadLocalFavs() {
    const ids = store.get('koper_favs');
    if (Array.isArray(ids)) ids.forEach((id) => state.byId.has(id) && state.favs.add(id));
    const cfgs = store.get('koper_door_cfg');
    if (cfgs && typeof cfgs === 'object') Object.keys(cfgs).forEach((id) => { if (state.favs.has(id)) state.doorCfg[id] = cfgs[id]; });
  }
  const saveLocalFavs = () => store.set('koper_favs', [...state.favs]);
  const saveCfgs = () => store.set('koper_door_cfg', state.doorCfg);
  const cfgNote = (id) => (state.doorCfg[id] || {}).summary || '';

  /* ---------------------------------------------------------------- вопрос по товару и подборка в мессенджер */
  // как товар называется в сообщении: настроенный вариант целиком, иначе код, стиль и размер
  function itemText(id) {
    const p = state.byId.get(id);
    if (!p) return '';
    const n = cfgNote(id);
    if (n) return n;
    if (!p.code) return p.title;
    const extra = [p.styleTitle, p.dims].filter(Boolean).join(', ');
    return p.code + (extra ? ` (${extra})` : '');
  }
  const askMessage = (id) => t('Здравствуйте! Интересует товар с сайта KÖPIR GROUP: {item}. Подскажите, пожалуйста, детали и условия.', { item: itemText(id) });
  // ссылка на подборку: открывается у получателя с готовым списком
  function shareUrl(ids) {
    const u = new URL(location.href);
    return u.origin + u.pathname + '?fav=' + ids.map(encodeURIComponent).join(',') + (lang === 'kk' ? '&lang=kk' : '');
  }
  function shareMessage(ids) {
    const list = ids.map((id, i) => `${i + 1}. ${itemText(id)}`).join('\n');
    return t('Подборка товаров с сайта KÖPIR GROUP:') + '\n' + list + '\n\n' + t('Посмотреть: ') + shareUrl(ids);
  }
  async function copyText(text, okMsg) {
    try { await navigator.clipboard.writeText(text); toast(okMsg); return true; }
    catch {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch { /* ничего */ }
      ta.remove();
      toast(ok ? okMsg : t('Не удалось скопировать. Выделите текст вручную.'));
      return ok;
    }
  }
  const telegramIsPhone = () => !!CFG.telegram && CFG.telegram.startsWith('+');
  // настройка двери из окна «Настроить дверь»: сохраняем вместе с подборкой
  function saveDoorCfg(id, cfg) {
    state.doorCfg[id] = cfg;
    saveCfgs();
    if (!state.favs.has(id)) toggleFav(id); else renderFavUI();
  }

  let syncChain = Promise.resolve();
  function syncFavs() {
    if (!state.user) return;
    const ids = [...state.favs];
    syncChain = syncChain
      .then(() => api('/api/favorites', { method: 'PUT', body: { ids } }))
      .catch(() => toast(t('Не удалось сохранить подборку в кабинете. Проверьте связь.')));
  }

  function toggleFav(id, btn) {
    if (!state.byId.has(id)) return;
    const on = !state.favs.has(id);
    on ? state.favs.add(id) : state.favs.delete(id);
    if (!on && state.doorCfg[id]) { delete state.doorCfg[id]; saveCfgs(); }
    saveLocalFavs();
    syncFavs();
    if (btn) {
      btn.setAttribute('aria-pressed', on);
      btn.setAttribute('aria-label', (on ? t('Убрать из сохранённого: ') : t('Сохранить: ')) + state.byId.get(id).title);
      if (on && !reduceMotion) { btn.classList.remove('pop-anim'); void btn.offsetWidth; btn.classList.add('pop-anim'); }
    }
    renderFavUI();
    if (on && state.favs.size === 1 && !state.user) toast(CFG.static ? t('Сохранено в этом браузере. Подборка попадёт в сообщение нам.') : t('Сохранено. Войдите в кабинет, чтобы подборка осталась с вами.'));
  }

  function renderFavUI() {
    const n = state.favs.size;
    $('#favCount').textContent = n;
    $('#openFav').classList.toggle('has', n > 0);
    $('#favbarCount').textContent = n;
    $('#tabSavedN').textContent = n;
    const drawerOpen = $('#drawer').classList.contains('open');
    $('#favbar').hidden = n === 0 || drawerOpen;
    updateMcta();
    $$('#grid .fav, #doorGrid .fav').forEach((b) => b.setAttribute('aria-pressed', state.favs.has(b.dataset.id)));
    syncLb();
    renderLeadItems();
    if (drawerOpen) renderDrawer(true);
  }

  /* ---------------------------------------------------------------- каталог */
  function cardHTML(p) {
    const cat = state.cats.find((c) => c.id === p.cat);
    const on = state.favs.has(p.id);
    const media = p.image
      ? `<img src="${esc(p.image)}" alt="${esc(p.title)}" loading="lazy">`
      : icon(p.icon);
    return `<article class="card">
      <div class="tile t${(p.tone || 0) % 4}">${media}${p.tag ? `<span class="card-tag">${esc(p.tag)}</span>` : ''}</div>
      <button class="fav" type="button" data-id="${esc(p.id)}" aria-pressed="${on}" aria-label="${on ? t('Убрать из сохранённого: ') : t('Сохранить: ')}${esc(p.title)}">${HEART}</button>
      <div class="card-b"><span class="card-cat">${esc(cat ? cat.title : '')}</span><h3>${esc(p.title)}</h3><p>${esc(p.desc)}</p></div>
    </article>`;
  }

  /* ---------------------------------------------------------------- мобильный каталог: отдельный экран */
  const mq = matchMedia('(max-width: 720px)');
  const isMob = () => mq.matches;
  const PAGE = () => (isMob() ? 24 : 48);
  let catY = 0;
  function updateCatBar() {
    const c = state.cats.find((x) => x.id === state.cat);
    const t = $('#catBarTitle');
    if (t) t.textContent = c ? c.title : (state.cat.includes('+') ? t('Мебель для дома и офиса') : t('Каталог'));
  }
  function openCat(push = true) {
    if (!isMob()) return;
    if (!document.body.classList.contains('cat-open')) {
      catY = scrollY;
      document.body.classList.add('cat-open');
      if (push) history.pushState({ cat: 1 }, '');
    }
    $('#catalog').scrollTop = 0;
    updateCatBar();
  }
  function closeCat(fromPop = false) {
    if (!document.body.classList.contains('cat-open')) return;
    document.body.classList.remove('cat-open');
    if (!fromPop && history.state && history.state.cat) history.back();
    requestAnimationFrame(() => scrollTo({ top: catY, behavior: 'auto' }));
  }
  function pickCat(id) {
    state.cat = id;
    renderCatalog();
    if (isMob()) openCat();
  }
  function renderHeroCats() {
    const box = $('#heroCats');
    if (!box || !state.cats.length) return;
    box.innerHTML = state.cats.map((c) => `<button type="button" data-cat="${esc(c.id)}">${esc(c.title)}</button>`).join('');
  }

  function renderCatalog() {
    const nDoors = (state.doors || []).length + (state.modern ? state.modern.items.length : 0);
    const furnN = (id) => (state.furn ? state.furn.items.filter((d) => d.fcat === id).length : 0);
    const chips = [...state.cats];
    $('#chips').innerHTML = chips.map((c) => {
      const n = c.id === 'all' ? state.products.length : c.id === 'doors' ? nDoors : state.products.filter((p) => p.cat === c.id).length + furnN(c.id);
      if (!n && c.id !== 'all') return '';  // пустые категории не показываем
      return `<button class="chip" type="button" role="tab" aria-selected="${c.id === state.cat}" data-cat="${esc(c.id)}">${esc(c.title)}<span>${n}</span></button>`;
    }).join('');
    const isDoors = state.cat === 'doors' && nDoors > 0;   // «Двери»: фото-каталог, сразу разбитый по стилям
    $('#grid').hidden = isDoors;
    $('#doorsPane').hidden = !isDoors;
    if (isDoors) $('#fPane').hidden = true, $('#gridH').hidden = true;
    if (isDoors) { renderDoorsPane(); return; }
    const group = state.cat.split('+');  // «soft+tables»: направление из нескольких категорий
    const fAll = state.furn && state.cat !== 'all' ? state.furn.items.filter((d) => group.includes(d.fcat)) : [];
    $('#fPane').hidden = !fAll.length;
    if (fAll.length) renderFurniture(group, fAll);
    const items = state.cat === 'all' ? state.products : state.products.filter((p) => group.includes(p.cat));
    $('#gridH').hidden = !(fAll.length && items.length);
    $('#grid').hidden = !!fAll.length && !items.length;
    $('#grid').innerHTML = items.length ? items.map(cardHTML).join('') : `<p class="empty">${t('В этой категории пока пусто.')}</p>`;
    updateCatBar();
  }

  /* ---------------------------------------------------------------- цепочка цены */
  const FOUR = {
    usual: [
      ['Посредники', 'Дизайнеры работают со своими поставщиками и закладывают наценку.'],
      ['Сопровождение и гиды', 'Услуги гидов и агентов добавляют свою маржу к цене товара.'],
      ['Доставка и логистика', 'Цепочка из нескольких звеньев удорожает каждую позицию.'],
      ['Нет прозрачности', 'Клиент не знает реальной цены завода и за что именно платит.'],
    ],
    kopir: [
      ['Напрямую с заводом', 'Переговоры о цене и скидках мы ведём на стороне клиента.'],
      ['Эксперт рядом', 'Знание китайского языка, ремонта и интерьера. Только интересы клиента.'],
      ['Карго на вашей стороне', 'Доставка идёт карго, клиент оплачивает её сам.'],
      ['Прозрачность', 'Клиент видит реальные цены завода и понимает, из чего складывается стоимость.'],
    ],
  };

  function setMode(mode) {
    state.mode = mode;
    $('#chain').dataset.mode = mode;
    $('.bar').dataset.mode = mode;
    $$('.seg button').forEach((b) => b.setAttribute('aria-selected', b.dataset.mode === mode));
    $('#cargoTitle').textContent = mode === 'kopir' ? t('Карго') : t('Логистика');
    $('#cargoSub').textContent = mode === 'kopir' ? t('платит клиент') : t('несколько звеньев');
    $('#barCap').innerHTML = mode === 'kopir'
      ? t('Вы платите <b>цену завода</b>, доставку карго и сопровождение по выбранному формату. Все цены видны.')
      : t('Совокупные наценки цепочки: <b>до 50%</b> сверх цены завода.');
    const ul = $('#four');
    ul.classList.toggle('is-kopir', mode === 'kopir');
    ul.innerHTML = FOUR[mode].map(([h, d]) => `<li><h3>${esc(t(h))}</h3><p>${esc(t(d))}</p></li>`).join('');
  }

  /* ---------------------------------------------------------------- эффекты страницы */
  const navLinks = new Map();

  // на телефоне внизу висит кнопка «Оставить заявку»; прячем её у формы, при сохранённом и в кабинете
  function updateMcta() {
    const m = $('#mcta');
    if (!m) return;
    const leadTop = $('#lead').getBoundingClientRect().top;
    m.classList.toggle('show', scrollY > 640 && leadTop > innerHeight - 120 && $('#favbar').hidden && !$('#drawer').classList.contains('open'));
  }

  function setupPage() {
    const prog = $('#prog'), hdr = $('#hdr');
    $$('#nav a').forEach((a) => navLinks.set(a.getAttribute('href').slice(1), a));
    const tick = () => {
      hdr.classList.toggle('scrolled', scrollY > 24);
      const max = document.documentElement.scrollHeight - innerHeight;
      prog.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
      // подсветка текущего раздела в меню: раздел, пересекающий линию на 45% высоты окна
      const mid = innerHeight * 0.45;
      let cur = null;
      navLinks.forEach((_, id) => {
        const s = document.getElementById(id);
        if (!s) return;
        const r = s.getBoundingClientRect();
        if (r.top <= mid && r.bottom > mid) cur = id;
      });
      navLinks.forEach((l, id) => l.classList.toggle('on', id === cur && scrollY >= 300));
      updateMcta();
    };
    addEventListener('scroll', tick, { passive: true });
    tick();


    // лёгкий параллакс арки в hero (только с мышью и без «уменьшения движения»)
    const hero = $('#top'), fig = $('#heroFig');
    if (fig && !reduceMotion && matchMedia('(hover: hover)').matches) {
      hero.addEventListener('pointermove', (e) => {
        const r = hero.getBoundingClientRect();
        fig.style.setProperty('--px', ((e.clientX - r.left) / r.width * 2 - 1).toFixed(3));
        fig.style.setProperty('--py', ((e.clientY - r.top) / r.height * 2 - 1).toFixed(3));
      });
      hero.addEventListener('pointerleave', () => { fig.style.setProperty('--px', 0); fig.style.setProperty('--py', 0); });
    }

    // иконки в «популярных направлениях»
    $$('.pop-ic').forEach((el) => { el.innerHTML = icon(el.dataset.icon); });
  }

  /* ---------------------------------------------------------------- расчёт */
  const nf = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1, minimumFractionDigits: 0 });
  const rng = (a, b) => `${nf.format(a)}–${nf.format(b)} млн ₸`;

  function calc() {
    const area = +$('#area').value;
    const withRepair = $('#withRepair').checked;
    const goods = [area * 0.138, area * 0.161];   // закупка в Китае: прежние 0,12–0,14 млн ₸/м² плюс 15%
    const repair = [area * 0.07, area * 0.08];
    const total = withRepair ? [goods[0] + repair[0], goods[1] + repair[1]] : goods;
    $('#areaOut').textContent = area;
    const rg = $('#area');
    rg.style.setProperty('--p', ((area - rg.min) / (rg.max - rg.min) * 100) + '%');
    $('#resGoods').textContent = rng(goods[0], goods[1]);
    $('#resRepair').textContent = rng(repair[0], repair[1]);
    $('#rowRepair').hidden = !withRepair;
    $('#resTotal').textContent = rng(total[0], total[1]);
    state.calcText = t('{head}: {area} м², товары из Китая {goods}', { head: t('Предварительный расчёт на сайте'), area, goods: rng(goods[0], goods[1]) })
      + (withRepair ? t(', ремонт партнёрами {repair}, итого {total}.', { repair: rng(repair[0], repair[1]), total: rng(total[0], total[1]) }) : '.');
  }

  /* ---------------------------------------------------------------- заявка */
  function renderLeadItems() {
    const box = $('#leadItems');
    if (!state.favs.size) {
      box.innerHTML = `<p class="lead-hint">${t('Сохраняйте позиции в каталоге: они приложатся к заявке.')}</p>`;
    } else {
      box.innerHTML = [...state.favs].map((id) => {
        const p = state.byId.get(id);
        return p ? `<span class="lead-chip"${cfgNote(id) ? ` title="${esc(cfgNote(id))}"` : ''}>${esc(p.title)}${cfgNote(id) ? ' ⚙' : ''}<button type="button" data-unsave="${esc(id)}" aria-label="${t('Убрать: ')}${esc(p.title)}">×</button></span>` : '';
      }).join('');
    }
    const acc = $('#leadAcc');
    acc.innerHTML = state.user
      ? t('Заявка сохранится в вашем кабинете: <button type="button" data-open="leads">открыть заявки</button>.')
      : t('Хотите следить за заявкой и хранить подборку? <button type="button" data-open="account">Создайте кабинет</button> до или после отправки.');
    renderStaticLead();
  }

  /* ---------------------------------------------------------------- статический режим (без сервера) */
  // Текст сообщения собирается из сохранённых товаров, выбранного формата и расчёта
  function leadMessage() {
    // у настроенной двери вместо названия идёт её описание со всеми параметрами
    const titles = [...state.favs].map((id) => cfgNote(id) || (state.byId.get(id) || {}).title).filter(Boolean);
    const lines = [t('Здравствуйте! Хочу обсудить комплектацию ремонта из Китая (сайт KÖPIR GROUP).')];
    const fmt = $('#fFormat').value;
    if (fmt && fmt !== 'unknown') lines.push(t('Формат: ') + FORMATS[fmt] + '.');
    if (titles.length) lines.push(t('Интересуют товары: ') + titles.join(', ') + '.');
    const extra = $('#fComment').value.trim();
    if (extra) lines.push(extra);
    return lines.join('\n');
  }

  function renderStaticLead() {
    if (!CFG.static) return;
    const msg = leadMessage();
    const a = [];
    if (CFG.whatsapp) a.push(`<a class="btn btn-primary" href="https://wa.me/${esc(CFG.whatsapp)}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">${t('Написать в WhatsApp')}</a>`);
    if (CFG.telegram) a.push(`<a class="btn btn-primary" href="https://t.me/${esc(CFG.telegram)}" target="_blank" rel="noopener">${t('Написать в Telegram')}</a>`);
    if (CFG.phone) a.push(`<a class="btn btn-line" href="tel:${esc(CFG.phone.replace(/[^\d+]/g, ''))}">${t('Позвонить')}</a>`);
    if (CFG.email) a.push(`<a class="btn btn-line" href="mailto:${esc(CFG.email)}?subject=${encodeURIComponent(t('Заявка с сайта KÖPIR GROUP'))}&body=${encodeURIComponent(msg)}">${t('Написать на email')}</a>`);
    $('#staticActions').innerHTML = a.join('') || `<p class="static-empty">${t('Контакты скоро появятся на этой странице.')}</p>`;
  }

  async function copyMessage() {
    const msg = leadMessage();
    try {
      await navigator.clipboard.writeText(msg);
      toast(t('Текст сообщения скопирован. Вставьте его в мессенджер.'));
    } catch {
      const t = document.createElement('textarea');
      t.value = msg; t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch { /* ничего */ }
      t.remove();
      toast(ok ? t('Текст сообщения скопирован. Вставьте его в мессенджер.') : t('Не удалось скопировать. Выделите текст вручную.'));
    }
  }

  function showErr(msg, field) {
    const e = $('#formErr');
    e.textContent = msg;
    e.hidden = !msg;
    $$('#leadForm .bad').forEach((n) => n.classList.remove('bad'));
    if (field) { field.classList.add('bad'); field.focus(); }
  }

  async function submitLead(ev) {
    ev.preventDefault();
    const f = ev.target;
    const name = f.name.value.trim();
    const phone = f.phone.value.trim();
    if (!name) return showErr(t('Укажите, как к вам обращаться.'), f.name);
    if (phone.replace(/\D/g, '').length < 10) return showErr(t('Проверьте номер телефона: нужно минимум 10 цифр.'), f.phone);
    if (f.area.value.trim() && !/^\d{1,5}([.,]\d{1,2})?$/.test(f.area.value.trim())) return showErr(t('Площадь укажите числом, например 85.'), f.area);
    if (!$('#fConsent').checked) return showErr(t('Подтвердите согласие на обработку данных, чтобы отправить заявку.'), $('#fConsent'));
    showErr('');
    const btn = $('#sendBtn');
    btn.disabled = true;
    btn.textContent = t('Отправляем…');
    try {
      const res = await api('/api/leads', {
        method: 'POST',
        body: {
          name, phone,
          city: f.city.value.trim(),
          area: f.area.value.trim().replace(',', '.'),
          format: f.format.value, budget: f.budget.value,
          contact: f.contact.value,
          comment: [f.comment.value.trim(), ...[...state.favs].map(cfgNote)].filter(Boolean).join('\n').slice(0, 2000),
          items: [...state.favs], website: f.website.value,
        },
      });
      showDone(res.id, name, phone, f.contact.value);
      if (state.user) refreshMe();
    } catch (e) {
      showErr(e.message);
    } finally {
      btn.disabled = false;
      btn.textContent = t('Отправить заявку');
    }
  }

  function showDone(id, name, phone, contact) {
    const via = { whatsapp: t('в WhatsApp'), telegram: t('в Telegram'), call: t('по телефону') }[contact] || '';
    $('#leadForm').hidden = true;
    const d = $('#leadDone');
    d.hidden = false;
    d.innerHTML = `
      <div class="tick"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div>
      <h3 class="big">${t('Заявка №{id} принята', { id: esc(id || '') })}</h3>
      <p>${t('{name}, мы свяжемся с вами {via} по номеру {phone}. Товары из подборки уже в заявке.', { name: esc(name), via: esc(via), phone: esc(phone) })}</p>
      <div class="row">
        ${state.user
          ? `<button class="btn btn-primary" type="button" data-open="leads">${t('Открыть мои заявки')}</button>`
          : `<button class="btn btn-primary" type="button" data-open="account" data-prefill-name="${esc(name)}" data-prefill-phone="${esc(phone)}">${t('Создать кабинет и следить за заявкой')}</button>`}
        <button class="btn btn-line" type="button" id="againBtn">${t('Отправить ещё одну')}</button>
      </div>`;
    d.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
  }

  function resetLead() {
    $('#leadDone').hidden = true;
    $('#leadForm').hidden = false;
    $('#leadForm').comment.value = '';
    $('#fConsent').checked = false;
  }

  /* ---------------------------------------------------------------- кабинет */
  let lastFocus = null;

  function openDrawer(tab) {
    if (tab) state.tab = tab;
    lastFocus = document.activeElement;
    renderDrawer();
    const d = $('#drawer'), v = $('#veil');
    v.hidden = false;
    requestAnimationFrame(() => { v.classList.add('show'); d.classList.add('open'); });
    d.setAttribute('aria-hidden', 'false');
    $('#favbar').hidden = true;
    document.body.style.overflow = 'hidden';
    setTimeout(() => d.focus(), 50);
  }

  function closeDrawer() {
    const d = $('#drawer'), v = $('#veil');
    d.classList.remove('open');
    v.classList.remove('show');
    d.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    setTimeout(() => { v.hidden = true; }, 260);
    renderFavUI();
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function savedItemsHTML(ids, removable) {
    return ids.map((id) => {
      const p = state.byId.get(id);
      const cat = state.cats.find((c) => c.id === p.cat);
      return `<li class="saved-item${removable ? '' : ' no-x'}">
        <div class="tile t${(p.tone || 0) % 4}">${p.image ? `<img class="${(p.coll === 'modern' || p.coll === 'furn') ? 'mod' : ''}" src="${esc(p.image)}" alt="">` : icon(p.icon)}</div>
        <div><small>${esc(cat ? cat.title : (p.styleTitle || ''))}</small><h4>${esc(p.title)}</h4>${cfgNote(id) ? `<p class="saved-cfg">⚙ ${esc(cfgNote(id).replace(/^[^:]*:\s*/, ''))}</p>` : ''}</div>
        ${removable ? `<button class="x" type="button" data-unsave="${esc(id)}" aria-label="${t('Убрать: ')}${esc(p.title)}">×</button>` : ''}
      </li>`;
    }).join('');
  }

  function savedHTML() {
    const ids = [...state.favs].filter((id) => state.byId.has(id));
    if (!ids.length) {
      return `<div class="empty-box"><b>${t('Пока ничего не сохранено')}</b>${t('Нажмите сердечко на карточке товара, и он появится здесь.')}</div>
        <a class="btn btn-line btn-wide" href="#catalog" data-close>${t('Перейти в каталог')}</a>`;
    }
    const nudge = state.user ? '' : `<div class="nudge">${t('Подборка хранится только в этом браузере. Войдите в кабинет, чтобы она осталась с вами на любом устройстве.')}
      <br><button class="btn btn-sm btn-primary" type="button" data-tab-go="account">${t('Войти или создать кабинет')}</button></div>`;
    return `<ul class="saved-list">${savedItemsHTML(ids, true)}</ul>
      <div class="share-box">
        <b>${t('Поделиться подборкой')}</b>
        <div class="share-row">
          <button class="btn btn-sm btn-line" type="button" data-share="wa">WhatsApp</button>
          <button class="btn btn-sm btn-line" type="button" data-share="link">${t('Скопировать ссылку')}</button>
          <button class="btn btn-sm btn-line" type="button" data-share="print">${t('Печать или PDF')}</button>
        </div>
      </div>
      <a class="btn btn-primary btn-wide" href="#lead" data-close>${t('Отправить подборку в заявку')}</a>${nudge}`;
  }

  // подборка, которую прислали по ссылке
  function sharedHTML() {
    const ids = (state.shared || []).filter((id) => state.byId.has(id));
    if (!ids.length) return `<div class="empty-box"><b>${t('Подборка недоступна')}</b>${t('Возможно, товары убрали из каталога.')}</div>`;
    return `<p class="shared-note">${t('Вам прислали подборку. Её можно сохранить к себе и обсудить с нами.')}</p>
      <ul class="saved-list">${savedItemsHTML(ids, false)}</ul>
      <button class="btn btn-primary btn-wide" type="button" data-share="adopt">${t('Сохранить подборку себе')}</button>
      <button class="btn btn-line btn-wide" type="button" data-share="ask">${t('Спросить в WhatsApp')}</button>`;
  }

  // подборка для печати или сохранения в PDF: без цен, с контактами компании
  function printSheet(ids) {
    document.getElementById('printSheet')?.remove();
    const rows = ids.map((id) => {
      const p = state.byId.get(id);
      const cat = state.cats.find((c) => c.id === p.cat);
      const note = cfgNote(id) ? cfgNote(id).replace(/^[^:]*:\s*/, '') : '';
      const meta = [p.code, p.styleTitle || (cat && cat.title), p.dims].filter(Boolean).join(' · ');
      return `<li>${p.image ? `<img src="${esc(p.image)}" alt="">` : '<span class="ps-ph"></span>'}<div><b>${esc(p.title)}</b><small>${esc(meta)}</small>${note ? `<p>${esc(note)}</p>` : ''}</div></li>`;
    }).join('');
    const contacts = [CFG.phone, CFG.address && t(CFG.address), location.origin + location.pathname].filter(Boolean).map((x) => `<span>${esc(x)}</span>`).join('');
    const el = document.createElement('div');
    el.id = 'printSheet';
    el.innerHTML = `<h1>KÖPIR GROUP</h1><h2>${t('Подборка товаров')}</h2><ol>${rows}</ol><p class="ps-foot">${contacts}</p>`;
    document.body.appendChild(el);
    const imgs = [...el.querySelectorAll('img')];
    const ready = Promise.all(imgs.map((i) => (i.complete ? 1 : new Promise((r) => { i.onload = i.onerror = r; }))));
    const done = () => { el.remove(); removeEventListener('afterprint', done); };
    addEventListener('afterprint', done);
    Promise.race([ready, new Promise((r) => setTimeout(r, 2500))]).then(() => print());
  }

  function shareAction(kind) {
    const mine = [...state.favs].filter((id) => state.byId.has(id));
    if (kind === 'wa') window.open('https://wa.me/?text=' + encodeURIComponent(shareMessage(mine)), '_blank', 'noopener');
    else if (kind === 'link') copyText(shareUrl(mine), t('Ссылка на подборку скопирована.'));
    else if (kind === 'print') printSheet(mine);
    else if (kind === 'adopt') {
      (state.shared || []).filter((id) => state.byId.has(id) && !state.favs.has(id)).forEach((id) => state.favs.add(id));
      saveLocalFavs(); syncFavs();
      state.tab = 'saved'; renderFavUI(); renderCatalog();
      toast(t('Подборка сохранена.'));
    } else if (kind === 'ask') {
      const ids = (state.shared || []).filter((id) => state.byId.has(id));
      const msg = t('Здравствуйте! Хочу обсудить подборку с сайта KÖPIR GROUP:') + '\n' + ids.map((id, i) => `${i + 1}. ${itemText(id)}`).join('\n');
      window.open(`https://wa.me/${CFG.whatsapp || ''}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
    }
  }

  function leadsHTML() {
    if (!state.user) {
      return `<div class="empty-box"><b>${t('Заявки появятся здесь')}</b>${t('Войдите в кабинет, чтобы следить за статусом ваших заявок.')}</div>
        <button class="btn btn-primary btn-wide" type="button" data-tab-go="account">${t('Войти или создать кабинет')}</button>`;
    }
    if (!state.leads.length) {
      return `<div class="empty-box"><b>${t('Заявок пока нет')}</b>${t('Отправьте заявку, и мы покажем её статус здесь.')}</div>
        <a class="btn btn-primary btn-wide" href="#lead" data-close>${t('Оставить заявку')}</a>`;
    }
    return state.leads.map((l) => {
      const [label, cls] = STATUS[l.status] || STATUS.new;
      const titles = l.items.map((id) => (state.byId.get(id) || {}).title).filter(Boolean);
      return `<article class="lead-li">
        <header><div><strong>${t('Заявка №')}${l.id}</strong><small>${esc(fmtDate(l.created))}</small></div><span class="st ${cls}">${label}</span></header>
        <small>${esc(FORMATS[l.format] || '')} · ${esc(BUDGETS[l.budget] || '')}${l.area ? ' · ' + esc(l.area) + ' м²' : ''}</small>
        ${titles.length ? `<p>${t('Товары: ')}${esc(titles.join(', '))}</p>` : ''}
        ${l.comment ? `<p>«${esc(l.comment.length > 160 ? l.comment.slice(0, 157) + '…' : l.comment)}»</p>` : ''}
      </article>`;
    }).join('');
  }

  function accountHTML() {
    if (state.user) {
      const u = state.user;
      return `<div class="profile"><dl>
        <div><dt>${t('Имя')}</dt><dd>${esc(u.name)}</dd></div>
        <div><dt>Email</dt><dd>${esc(u.email)}</dd></div>
        ${u.phone ? `<div><dt>${t('Телефон')}</dt><dd>${esc(u.phone)}</dd></div>` : ''}
      </dl></div>
      <button class="btn btn-line btn-wide" type="button" id="logoutBtn">${t('Выйти из кабинета')}</button>`;
    }
    const reg = state.authMode === 'register';
    return `<form class="auth" id="authForm" novalidate>
      <h3>${reg ? t('Создайте кабинет') : t('Вход в кабинет')}</h3>
      <p>${reg ? t('Хранит подборку товаров и историю заявок. Всё, что вы уже сохранили, перенесём.') : t('Войдите, чтобы увидеть сохранённые товары и заявки.')}</p>
      ${reg ? `<div class="f"><label for="aName">${t('Имя')}</label><input id="aName" name="name" type="text" autocomplete="name" maxlength="80" required></div>` : ''}
      <div class="f"><label for="aEmail">Email</label><input id="aEmail" name="email" type="text" inputmode="email" autocomplete="email" maxlength="120" required></div>
      ${reg ? `<div class="f"><label for="aPhone">${t('Телефон')} <i>${t('(по желанию)')}</i></label><input id="aPhone" name="phone" type="tel" autocomplete="tel" maxlength="30"></div>` : ''}
      <div class="f"><label for="aPass">${t('Пароль')}${reg ? ` <i>${t('(от 8 символов)')}</i>` : ''}</label><input id="aPass" name="password" type="password" autocomplete="${reg ? 'new-password' : 'current-password'}" maxlength="200" required></div>
      <p class="form-err" id="authErr" role="alert" hidden></p>
      <button class="btn btn-primary btn-wide" type="submit">${reg ? t('Создать кабинет') : t('Войти')}</button>
      <p class="switch">${reg ? t('Уже есть кабинет?') : t('Первый раз у нас?')} <button type="button" id="authSwitch">${reg ? t('Войти') : t('Создать кабинет')}</button></p>
    </form>`;
  }

  function renderDrawer(background) {
    $$('#drawerTabs button').forEach((b) => b.setAttribute('aria-selected', b.dataset.tab === state.tab));
    $('#tabAccount').textContent = state.user ? t('Профиль') : t('Вход');
    $('#drawerTitle').textContent = state.tab === 'shared' ? t('Подборка для вас') : CFG.static ? t('Сохранённое') : state.user ? t('Здравствуйте, {name}', { name: state.user.name.split(' ')[0] }) : t('Личный кабинет');
    const body = $('#drawerBody');
    // фоновое обновление (например, из избранного) не должно стирать то, что человек печатает в форме
    if (background && state.tab === 'account' && !state.user && body.querySelector('#authForm') && body.contains(document.activeElement)) return;
    body.innerHTML = state.tab === 'saved' ? savedHTML() : state.tab === 'shared' ? sharedHTML() : state.tab === 'leads' ? leadsHTML() : accountHTML();
    if (state.prefill && state.tab === 'account' && !state.user) {
      const n = $('#aName'), p = $('#aPhone');
      if (n && state.prefill.name) n.value = state.prefill.name;
      if (p && state.prefill.phone) p.value = state.prefill.phone;
    }
    // перерисовка удаляет кнопку, на которой стоял фокус: возвращаем его в кабинет
    if (!background && $('#drawer').classList.contains('open') && !$('#drawer').contains(document.activeElement)) {
      const first = state.tab === 'account' && !state.user ? body.querySelector('input') : null;
      (first || $('#drawer')).focus({ preventScroll: true });
    }
  }

  function renderUser() {
    $('#cabLabel').textContent = state.user ? state.user.name.split(' ')[0] : t('Войти');
    if (state.user) {  // вошедшему клиенту не нужно вводить имя и телефон заново
      const n = $('#fName'), p = $('#fPhone');
      if (!n.value) n.value = state.user.name;
      if (!p.value && state.user.phone) p.value = state.user.phone;
    }
  }

  async function submitAuth(ev) {
    ev.preventDefault();
    const f = ev.target;
    const err = $('#authErr');
    const reg = state.authMode === 'register';
    const body = { email: f.email.value.trim(), password: f.password.value, favorites: [...state.favs] };
    if (reg) { body.name = f.name.value.trim(); body.phone = f.phone.value.trim(); }
    const btn = f.querySelector('button[type="submit"]');
    btn.disabled = true;
    err.hidden = true;
    try {
      const me = await api(reg ? '/api/register' : '/api/login', { method: 'POST', body });
      applyMe(me, true);
      state.prefill = null;
      state.tab = 'saved';
      renderUser();
      renderFavUI();
      renderDrawer();
      toast(reg ? t('Кабинет создан. Подборка сохранена.') : t('Вы вошли в кабинет.'));
    } catch (e) {
      err.textContent = e.message;
      err.hidden = false;
      btn.disabled = false;
    }
  }

  async function logout() {
    try { await api('/api/logout', { method: 'POST', body: {} }); } catch { /* всё равно выходим локально */ }
    state.user = null; state.leads = []; state.favs.clear();
    store.del('koper_favs');
    state.tab = 'saved';
    renderUser(); renderCatalog(); renderFavUI(); renderDrawer();
    toast(t('Вы вышли из кабинета.'));
  }

  function applyMe(me, fromAuth) {
    state.user = me.user;
    state.leads = me.leads || [];
    if (me.user) {
      const server = (me.favorites || []).filter((id) => state.byId.has(id));
      state.favs = new Set(fromAuth ? server : [...server, ...state.favs]);
      saveLocalFavs();
      if (!fromAuth && state.favs.size !== server.length) syncFavs();
    }
    renderCatalog();
  }

  async function refreshMe() {
    try { const me = await api('/api/me'); applyMe(me, true); renderUser(); renderFavUI(); } catch { /* офлайн */ }
  }

  /* ---------------------------------------------------------------- контакты */
  function renderContacts() {
    const items = [];
    if (CFG.phone) items.push(`<li><a href="tel:${esc(CFG.phone.replace(/[^\d+]/g, ''))}">${esc(CFG.phone)}</a></li>`);
    if (CFG.whatsapp) items.push(`<li><a href="https://wa.me/${esc(CFG.whatsapp)}" rel="noopener">WhatsApp</a></li>`);
    if (CFG.telegram) items.push(`<li><a href="https://t.me/${esc(CFG.telegram)}" rel="noopener">Telegram${CFG.telegram.startsWith('+') ? '' : ' @' + esc(CFG.telegram)}</a></li>`);
    if (CFG.address) items.push(`<li class="addr">${esc(t(CFG.address))}</li>`);
    if (CFG.map && /^https:\/\/2gis\.kz\//.test(CFG.map)) items.push(`<li><a href="${esc(CFG.map)}" target="_blank" rel="noopener">${t('Открыть в 2ГИС')}</a></li>`);
    if (CFG.instagram) items.push(`<li><a href="https://instagram.com/${esc(CFG.instagram)}" rel="noopener">Instagram @${esc(CFG.instagram)}</a></li>`);
    if (CFG.email) items.push(`<li><a href="mailto:${esc(CFG.email)}">${esc(CFG.email)}</a></li>`);
    const html = items.join('');
    $('#contactsTop').innerHTML = html;
    $('#contactsFoot').innerHTML = html || (CFG.city ? `<li>${esc(CFG.city)}, ${t('Казахстан')}</li>` : '');
    if (CFG.city) $('#fCity').value = CFG.city;
  }

  /* ---------------------------------------------------------------- события */
  function bind() {
    // каталог
    $('#chips').addEventListener('click', (e) => {
      const b = e.target.closest('.chip');
      if (!b) return;
      pickCat(b.dataset.cat);
      if (!isMob()) $(`.chip[data-cat="${state.cat}"]`).focus({ preventScroll: true });
    });
    $('#grid').addEventListener('click', (e) => {
      const b = e.target.closest('.fav');
      if (b) toggleFav(b.dataset.id, b);
    });

    $('#catBack').addEventListener('click', () => closeCat());
    // ссылки на разделы страницы, нажатые при открытом каталоге: сначала закрываем его, потом переходим
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a || !document.body.classList.contains('cat-open')) return;
      const id = a.getAttribute('href');
      const t = id.length > 1 ? document.querySelector(id) : null;
      if (!t) return;
      e.preventDefault();
      closeCat();
      setTimeout(() => t.scrollIntoView({ behavior: 'auto', block: 'start' }), 90);
    }, true);
    // назад из окна настройки возвращает на запись каталога: каталог при этом остаётся открытым
    addEventListener('popstate', () => { if (!(history.state && history.state.cat)) closeCat(true); });
    const cat = $('#catalog'), up = $('#toTop');
    cat.addEventListener('scroll', () => { up.hidden = !(document.body.classList.contains('cat-open') && cat.scrollTop > 700); }, { passive: true });
    up.addEventListener('click', () => cat.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }));
    $('#heroCats').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-cat]');
      if (!b) return;
      pickCat(b.dataset.cat);
      if (!isMob()) $('#catalog').scrollIntoView({ behavior: 'smooth' });
    });
    $('#modMore').addEventListener('click', () => { modState.shown = (modState.shown || PAGE()) + PAGE(); renderModern(); });

    // шапка
    $('#openFav').addEventListener('click', () => openDrawer('saved'));
    $('#openCab').addEventListener('click', () => openDrawer(state.user ? 'leads' : 'account'));
    $('#favbarOpen').addEventListener('click', () => openDrawer('saved'));
    const burger = $('#burger'), nav = $('#nav');
    burger.addEventListener('click', () => {
      const open = !nav.classList.contains('open');
      nav.classList.toggle('open', open);
      burger.setAttribute('aria-expanded', open);
    });
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) { nav.classList.remove('open'); burger.setAttribute('aria-expanded', false); } });
    // популярные направления: сразу фильтруют каталог
    $('.pop').addEventListener('click', (e) => {
      const c = e.target.closest('.pop-card');
      if (!c) return;
      pickCat(c.dataset.cats);
      if (!isMob()) $('#chips').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    });

    // цепочка цены
    $$('.seg button').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));

    // расчёт
    $('#area').addEventListener('input', calc);
    $('#withRepair').addEventListener('change', calc);
    $('#calcSend').addEventListener('click', () => {
      const c = $('#fComment');
      const lines = c.value.split('\n').filter((l) => !l.startsWith(t('Предварительный расчёт на сайте')));
      c.value = [state.calcText, ...lines].join('\n').trim();
      const a = $('#fArea');
      if (!a.value) a.value = $('#area').value;
      renderStaticLead();
      $('#lead').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
      toast(CFG.static ? t('Расчёт добавлен в текст сообщения.') : t('Расчёт добавлен в заявку.'));
    });

    // форматы
    $$('.pick-format').forEach((b) => b.addEventListener('click', () => {
      $('#fFormat').value = b.dataset.format;
      renderStaticLead();
      $('#lead').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
      toast(t('Формат выбран: {f}.', { f: FORMATS[b.dataset.format] }));
    }));

    // заявка
    $('#leadForm').addEventListener('submit', submitLead);
    $('#leadForm').addEventListener('input', (e) => e.target.classList.remove('bad'));
    $('#fPhone').addEventListener('blur', (e) => {
      const d = e.target.value.replace(/\D/g, '');
      if (d.length === 11 && /^[78]/.test(d)) e.target.value = `+7 ${d.slice(1, 4)} ${d.slice(4, 7)} ${d.slice(7, 9)} ${d.slice(9)}`;
    });
    $('#leadCard').addEventListener('click', (e) => {
      if (e.target.id === 'againBtn') return resetLead();
      const o = e.target.closest('[data-open]');
      if (o) {
        if (o.dataset.prefillName !== undefined) state.prefill = { name: o.dataset.prefillName, phone: o.dataset.prefillPhone };
        openDrawer(o.dataset.open);
      }
    });

    // кабинет
    $('#drawerClose').addEventListener('click', closeDrawer);
    $('#veil').addEventListener('click', closeDrawer);
    addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && $('#drawer').classList.contains('open')) closeDrawer();
      if (e.key === 'Tab' && $('#drawer').classList.contains('open')) {
        const f = $$('#drawer button, #drawer a[href], #drawer input, #drawer select, #drawer textarea').filter((n) => !n.disabled && n.offsetParent !== null);
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === $('#drawer'))) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    $('#drawerTabs').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (b) { state.tab = b.dataset.tab; renderDrawer(); }
    });
    $('#drawerBody').addEventListener('click', (e) => {
      const t = e.target;
      const un = t.closest('[data-unsave]');
      if (un) return toggleFav(un.dataset.unsave);
      const sh = t.closest('[data-share]');
      if (sh) return shareAction(sh.dataset.share);
      const go = t.closest('[data-tab-go]');
      if (go) { state.tab = go.dataset.tabGo; return renderDrawer(); }
      if (t.closest('[data-close]')) return closeDrawer();
      if (t.id === 'logoutBtn') return logout();
      if (t.id === 'authSwitch') { state.authMode = state.authMode === 'login' ? 'register' : 'login'; renderDrawer(); }
    });
    $('#drawerBody').addEventListener('submit', (e) => { if (e.target.id === 'authForm') submitAuth(e); });

    // быстрые действия в блоке заявки
    $('#leadItems').addEventListener('click', (e) => {
      const un = e.target.closest('[data-unsave]');
      if (un) { toggleFav(un.dataset.unsave); renderCatalog(); }
    });
    $('#leadAcc').addEventListener('click', (e) => {
      const o = e.target.closest('[data-open]');
      if (o) { state.authMode = 'register'; openDrawer(o.dataset.open); }
    });

    // плавное появление блоков
    if ('IntersectionObserver' in window && !reduceMotion) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
      $$('.rv').forEach((el, i) => { el.style.transitionDelay = ((i % 3) * 70) + 'ms'; io.observe(el); });
    } else {
      $$('.rv').forEach((el) => el.classList.add('in'));
    }
  }

  /* ---------------------------------------------------------------- каталог дверей */
  const doorState = { style: 'all', coll: 'modern', list: [], lb: -1 };

  function loadDoors(data) {
    state.doorStyles = (data.styles || []).map((x) => ({ ...x, title: t(x.title) }));
    state.doors = (data.items || []).map((d) => ({
      ...d, title: tTitle(d.title), cat: 'door', icon: 'door', tone: 0, desc: '',
      styleTitle: (state.doorStyles.find((s) => s.id === d.style) || {}).title || '',
    }));
    state.doors.forEach((d) => state.byId.set(d.id, d));
    loadModern(data.modern);
  }

  /* современные двери: цвета и тип полотна */
  const modState = { color: 'all', type: 'all', shown: 0, key: '' };
  const TYPE_ONE = { flat: t('Гладкая'), panel: t('С филёнкой'), glass: t('Со стеклом') };
  const plural = (n, a, b, c) => { const m = n % 100, k = n % 10; return (m > 10 && m < 15) ? c : k === 1 ? a : (k > 1 && k < 5) ? b : c; };

  function loadModern(m) {
    if (!m || !m.items || !m.items.length) return;
    const colors = m.colors.map((c) => ({ ...c, title: t(c.title) }));
    const ct = Object.fromEntries(colors.map((c) => [c.id, c]));
    state.modern = {
      colors, types: m.types.map((x) => ({ ...x, title: t(x.title) })), byColor: ct,
      items: m.items.map((d) => ({
        ...d, title: tTitle(d.title), cat: 'door', icon: 'door', tone: 0, desc: '', coll: 'modern',
        styleTitle: `${ct[d.color].title} · ${TYPE_ONE[d.type] || ''}`,
      })),
    };
    state.modern.items.forEach((d) => state.byId.set(d.id, d));
  }

  function renderModern() {
    const m = state.modern;
    if (!m) return;
    const inType = (d) => modState.type === 'all' || d.type === modState.type;
    const inColor = (d) => modState.color === 'all' || d.color === modState.color;
    // цвета: числа учитывают выбранный тип; пустые затемняются
    const nType = m.items.filter(inType);
    const sw = [{ id: 'all', title: t('Все'), count: nType.length }, ...m.colors.map((c) => ({ ...c, count: nType.filter((d) => d.color === c.id).length }))];
    $('#swatches').innerHTML = sw.map((c) => {
      const off = !c.count && c.id !== modState.color;
      return `<button class="sw${off ? ' off' : ''}" type="button" role="radio" aria-checked="${c.id === modState.color}" data-color="${esc(c.id)}"${off ? ' disabled' : ''} title="${esc(c.title)}: ${c.count}" aria-label="${esc(c.title)}, ${c.count}">
        <i class="${c.hex ? '' : 'sw-all'}"${c.hex ? ` style="--c:${c.hex}"` : ''}></i><em>${esc(c.title)}</em></button>`;
    }).join('');
    // типы: числа учитывают выбранный цвет
    const nColor = m.items.filter(inColor);
    const ty = [{ id: 'all', title: t('Все'), count: nColor.length }, ...m.types.map((t) => ({ ...t, count: nColor.filter((d) => d.type === t.id).length }))];
    $('#typeChips').innerHTML = ty.map((t) => {
      const off = !t.count && t.id !== modState.type;
      return `<button class="chip${off ? ' off' : ''}" type="button" role="radio" aria-checked="${t.id === modState.type}" data-type="${esc(t.id)}"${off ? ' disabled' : ''}>${esc(t.title)}<span>${t.count}</span></button>`;
    }).join('');
    const list = m.items.filter((d) => inColor(d) && inType(d));
    const mkey = modState.color + '|' + modState.type;
    if (modState.key !== mkey) { modState.key = mkey; modState.shown = 0; }
    const lim = modState.shown || PAGE();
    doorState.list = list;   // порядок показа = порядок листания в лайтбоксе
    const col = modState.color === 'all' ? '' : ` · ${m.byColor[modState.color].title}`;
    $('#mfInfo').innerHTML = `<b>${list.length}</b> ${t(plural(list.length, 'модель', 'модели', 'моделей'))}${esc(col)}`;
    $('#mfReset').hidden = modState.color === 'all' && modState.type === 'all';
    $('#modernGrid').innerHTML = list.length ? list.slice(0, lim).map((d, i) => {
      const on = state.favs.has(d.id);
      const hex = m.byColor[d.color].hex;
      return `<figure class="mcard">
        <button class="mopen" type="button" data-i="${i}" aria-label="${t('Открыть фото: ')}${esc(d.title)}"><span class="mtile"><img src="${esc(d.image)}" width="${d.w}" height="${d.h}" loading="lazy" alt="${esc(d.title)}"></span></button>
        <button class="fav" type="button" data-id="${esc(d.id)}" aria-pressed="${on}" aria-label="${on ? t('Убрать из сохранённого: ') : t('Сохранить: ')}${esc(d.title)}">${HEART}</button>
        <figcaption><b>${esc(d.code)}</b><span><i class="dot" style="--c:${hex}"></i>${esc(d.styleTitle)}</span></figcaption>
      </figure>`;
    }).join('') : `<p class="empty">${t('Для этого сочетания моделей пока нет. Сбросьте один из фильтров.')}</p>`;
    const leftM = list.length - lim;
    $('#modMore').hidden = leftM <= 0;
    $('#modMore').textContent = t('Показать ещё {n} из {m}', { n: Math.min(leftM, PAGE()), m: leftM });
  }

  function renderDoorsPane() {
    const hasM = !!state.modern, hasC = !!(state.doors && state.doors.length);
    if (doorState.coll === 'modern' && !hasM) doorState.coll = 'classic';
    if (doorState.coll === 'classic' && !hasC) doorState.coll = 'modern';
    $('#cntModern').textContent = hasM ? state.modern.items.length : '';
    $('#cntClassic').textContent = hasC ? state.doors.length : '';
    $$('#collTabs .ctab').forEach((b) => b.setAttribute('aria-selected', b.dataset.coll === doorState.coll));
    $('#collTabs').hidden = !(hasM && hasC);
    $('#collModern').hidden = doorState.coll !== 'modern';
    $('#collClassic').hidden = doorState.coll !== 'classic';
    if (doorState.coll === 'modern') renderModern(); else renderDoors();
  }

  function renderDoors() {
    const box = $('#doorGrid');
    if (!box || !state.doors || !state.doors.length) return;
    const all = [{ id: 'all', title: t('Все стили'), count: state.doors.length }, ...state.doorStyles];
    $('#doorChips').innerHTML = all.map((c) =>
      `<button class="chip" type="button" role="tab" aria-selected="${c.id === doorState.style}" data-style="${esc(c.id)}">${esc(c.title)}<span>${c.count}</span></button>`).join('');
    const styles = doorState.style === 'all' ? state.doorStyles : state.doorStyles.filter((s) => s.id === doorState.style);
    doorState.list = [];   // порядок показа = порядок листания в лайтбоксе
    box.innerHTML = styles.map((s, si) => {
      const items = state.doors.filter((d) => d.style === s.id);
      const cards = items.map((d) => {
        const i = doorState.list.length;
        doorState.list.push(d);
        const on = state.favs.has(d.id);
        return `<figure class="dcard fit-${esc(d.fit || 'cover')}">
          <button class="dopen" type="button" data-i="${i}" aria-label="${t('Открыть фото: ')}${esc(d.title)}"><img src="${esc(d.image)}" width="${d.w}" height="${d.h}" loading="lazy" alt="${esc(d.title)}"></button>
          <figcaption><b>${esc(d.code)}</b><span>${esc(d.styleTitle)}</span></figcaption>
          <button class="fav" type="button" data-id="${esc(d.id)}" aria-pressed="${on}" aria-label="${on ? t('Убрать из сохранённого: ') : t('Сохранить: ')}${esc(d.title)}">${HEART}</button>
        </figure>`;
      }).join('');
      if (isMob() && doorState.style === 'all') {
        return `<details class="dgroup dgroup-fold"${si === 0 ? ' open' : ''}><summary class="dgroup-h">${esc(s.title)}<span>${items.length}</span></summary><div class="dgrid">${cards}</div></details>`;
      }
      return `<section class="dgroup"><h3 class="dgroup-h">${esc(s.title)}<span>${items.length}</span></h3><div class="dgrid">${cards}</div></section>`;
    }).join('');
  }

  let lbShot = 0;
  function syncLb() {
    if (doorState.lb < 0) return;
    const d = doorState.list[doorState.lb];
    if (!d) return;
    const shots = d.images && d.images.length ? d.images : [d.image];
    lbShot = Math.min(lbShot, shots.length - 1);
    const img = $('#lbImg');
    if (!img.src.endsWith(shots[lbShot])) img.src = shots[lbShot];
    img.alt = d.title;
    img.classList.toggle('tall', d.coll === 'modern');
    $('#lbCode').textContent = d.code;
    $('#lbStyle').textContent = d.styleTitle;
    const th = $('#lbThumbs');
    th.hidden = shots.length < 2;
    th.innerHTML = shots.length < 2 ? '' : shots.map((u, i) => `<button type="button" class="lb-th${i === lbShot ? ' on' : ''}" data-s="${i}" aria-label="${t('Фото {n}', { n: i + 1 })}"><img src="${esc(u)}" alt=""></button>`).join('');
    const sp = $('#lbSpecs');
    const rows = [];
    if (d.dims) rows.push([t('Размер'), d.dims]);
    (d.sizes || []).forEach((v) => rows.push([t('Кровать'), v]));
    if (d.mat) rows.push([t('Материалы'), d.mat]);
    sp.hidden = !rows.length;
    sp.innerHTML = rows.map(([k, v]) => `<li><span>${esc(k)}</span>${esc(v)}</li>`).join('');
    const on = state.favs.has(d.id);
    const b = $('#lbFav');
    b.setAttribute('aria-pressed', on);
    b.textContent = on ? t('Сохранено ✓') : t('Сохранить');
    const row = $('#lbAskRow');
    if (row) {
      const msg = askMessage(d.id);
      row.hidden = !(CFG.whatsapp || CFG.telegram);
      $('#lbWa').hidden = !CFG.whatsapp;
      $('#lbTg').hidden = !CFG.telegram;
      if (CFG.whatsapp) $('#lbWa').href = `https://wa.me/${CFG.whatsapp}?text=${encodeURIComponent(msg)}`;
      // у номера телефона в Telegram текст в ссылку не вставить: копируем его по нажатию
      if (CFG.telegram) $('#lbTg').href = telegramIsPhone() ? `https://t.me/${CFG.telegram}` : `https://t.me/${CFG.telegram}?text=${encodeURIComponent(msg)}`;
    }
    const cb = $('#lbCfg');
    if (cb) {   // настраиваются двери и мягкая мебель
      cb.hidden = !cfgKind(d);
      cb.textContent = t(CFG_LABEL[d.cat === 'door' ? 'door' : d.group] || 'Настроить дверь');
    }
  }

  /* окна настройки подгружаются при первом открытии: дверь (doorcfg.js) и мягкая мебель (softcfg.js).
     Оболочка окна и её стили общие, поэтому doorcfg.css нужен обоим */
  const cfgKind = (d) => (d.cat === 'door' ? 'door' : d.cat === 'furn' && d.fcat === 'soft' ? 'soft' : '');
  const CFG_LABEL = { door: 'Настроить дверь', sofa_leather: 'Настроить диван', sofa_fabric: 'Настроить диван', sofa_push: 'Настроить диван', armchair: 'Настроить кресло', bed: 'Настроить кровать', bed_min: 'Настроить кровать' };
  const cfgAssets = {};
  const cssLoaded = {};
  function loadCfgAssets(kind) {
    if (cfgAssets[kind]) return cfgAssets[kind];
    const load = (el) => new Promise((resolve, reject) => {
      el.onload = resolve;
      el.onerror = () => reject(new Error('cfg'));
      document.head.appendChild(el);
    });
    const css = (href) => cssLoaded[href] || (cssLoaded[href] = (() => {
      const el = document.createElement('link');
      el.rel = 'stylesheet'; el.href = href;
      return load(el).catch((e) => { delete cssLoaded[href]; throw e; });
    })());
    const js = document.createElement('script');
    js.src = kind === 'door' ? 'doorcfg.js' : 'softcfg.js';
    const styles = kind === 'door' ? [css('doorcfg.css')] : [css('doorcfg.css'), css('softcfg.css')];
    // окно открывается, только когда загружены и стили, и скрипт: иначе схема считала бы размеры по недорисованной странице
    cfgAssets[kind] = Promise.all([...styles, load(js)]).catch((e) => { delete cfgAssets[kind]; throw e; });
    return cfgAssets[kind];
  }
  async function openCfg() {
    const d = doorState.list[doorState.lb];
    const kind = d && cfgKind(d);
    if (!kind) return;
    const b = $('#lbCfg');
    b.disabled = true;
    try { await loadCfgAssets(kind); (kind === 'door' ? window.KOPIR_DOORCFG : window.KOPIR_SOFTCFG).open(d); }
    catch { toast(t('Не удалось открыть настройку. Проверьте связь и попробуйте ещё раз.')); }
    b.disabled = false;
  }
  const cfgOpen = () => !!((window.KOPIR_DOORCFG && window.KOPIR_DOORCFG.isOpen()) || (window.KOPIR_SOFTCFG && window.KOPIR_SOFTCFG.isOpen()));
  // из окна настройки к форме заявки: закрываем просмотр и, на телефоне, каталог на весь экран
  function toLead() {
    closeLb();
    const go = () => { const l = $('#lead'); if (l) l.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
    if (document.body.classList.contains('cat-open')) { closeCat(); setTimeout(go, 120); } else go();
  }
  window.KOPIR_APP = {
    t, esc, toast, closeLb, toLead,
    colors: () => (state.modern ? state.modern.colors : []),
    modernItems: () => (state.modern ? state.modern.items : []),
    getCfg: (id) => state.doorCfg[id],
    saveCfg: saveDoorCfg,
    lbOpen: () => doorState.lb >= 0,
  };
  function openLb(i) {
    doorState.lb = i;
    lbShot = 0;
    syncLb();
    $('#lb').hidden = false;
    document.body.style.overflow = 'hidden';
    $('#lbClose').focus();
  }
  function closeLb() {
    $('#lb').hidden = true;
    doorState.lb = -1;
    document.body.style.overflow = '';
  }
  function stepLb(dir) {
    const n = doorState.list.length;
    if (!n) return;
    doorState.lb = (doorState.lb + dir + n) % n;
    lbShot = 0;
    syncLb();
  }

  function bindDoors() {
    if (!$('#doorGrid')) return;
    $('#doorChips').addEventListener('click', (e) => {
      const b = e.target.closest('.chip');
      if (!b) return;
      doorState.style = b.dataset.style;
      renderDoors();
      $(`#doorChips .chip[data-style="${doorState.style}"]`).focus({ preventScroll: true });
    });
    $('#doorGrid').addEventListener('click', (e) => {
      const f = e.target.closest('.fav');
      if (f) return toggleFav(f.dataset.id, f);
      const o = e.target.closest('.dopen');
      if (o) openLb(+o.dataset.i);
    });
    $('#collTabs').addEventListener('click', (e) => {
      const b = e.target.closest('.ctab');
      if (!b || b.dataset.coll === doorState.coll) return;
      doorState.coll = b.dataset.coll;
      renderDoorsPane();
    });
    $('#swatches').addEventListener('click', (e) => {
      const b = e.target.closest('.sw');
      if (!b || b.disabled) return;
      modState.color = b.dataset.color;
      renderModern();
      $(`#swatches .sw[data-color="${modState.color}"]`).focus({ preventScroll: true });
    });
    $('#typeChips').addEventListener('click', (e) => {
      const b = e.target.closest('.chip');
      if (!b || b.disabled) return;
      modState.type = b.dataset.type;
      renderModern();
      $(`#typeChips .chip[data-type="${modState.type}"]`).focus({ preventScroll: true });
    });
    $('#mfReset').addEventListener('click', () => { modState.color = 'all'; modState.type = 'all'; renderModern(); });
    $('#modernGrid').addEventListener('click', (e) => {
      const f = e.target.closest('.fav');
      if (f) return toggleFav(f.dataset.id, f);
      const o = e.target.closest('.mopen');
      if (o) openLb(+o.dataset.i);
    });
    $('#fChips').addEventListener('click', (e) => {
      const b = e.target.closest('.chip');
      if (!b) return;
      furnState.group = b.dataset.group;
      furnState.shown = PAGE();
      renderCatalog();
      $(`#fChips .chip[data-group="${furnState.group}"]`).focus({ preventScroll: true });
    });
    $('#fGrid').addEventListener('click', (e) => {
      const f = e.target.closest('.fav');
      if (f) return toggleFav(f.dataset.id, f);
      const o = e.target.closest('.fopen');
      if (o) openLb(+o.dataset.i);
    });
    $('#fMore').addEventListener('click', () => { furnState.shown += PAGE(); renderCatalog(); });
    $('#lbThumbs').addEventListener('click', (e) => {
      const t = e.target.closest('.lb-th');
      if (!t) return;
      lbShot = +t.dataset.s;
      syncLb();
    });
    $('#lbClose').addEventListener('click', closeLb);
    $('#lb').addEventListener('click', (e) => { if (e.target.id === 'lb') closeLb(); });
    $('#lbPrev').addEventListener('click', () => stepLb(-1));
    $('#lbNext').addEventListener('click', () => stepLb(1));
    $('#lbFav').addEventListener('click', () => { const d = doorState.list[doorState.lb]; if (d) toggleFav(d.id); });
    const cfgBtn = document.createElement('button');
    cfgBtn.type = 'button'; cfgBtn.id = 'lbCfg'; cfgBtn.className = 'btn btn-sm btn-primary';
    cfgBtn.textContent = t('Настроить дверь');
    $('.lb-act').prepend(cfgBtn);
    $('#lbFav').classList.replace('btn-primary', 'btn-line-light');
    cfgBtn.addEventListener('click', openCfg);
    ['pointerenter', 'focus', 'touchstart'].forEach((ev) => cfgBtn.addEventListener(ev, () => { const d = doorState.list[doorState.lb]; if (d && cfgKind(d)) loadCfgAssets(cfgKind(d)).catch(() => {}); }, { passive: true }));
    $('#lbTg').addEventListener('click', () => {
      const d = doorState.list[doorState.lb];
      if (d && telegramIsPhone()) copyText(askMessage(d.id), t('Текст вопроса скопирован. Вставьте его в чат Telegram.'));
    });
    $('#lbAsk').addEventListener('click', () => {  // «Запросить цену»: добавляем модель в подборку и уходим к заявке
      const d = doorState.list[doorState.lb];
      if (d && !state.favs.has(d.id)) toggleFav(d.id);
      closeLb();
    });
    // панель фильтров прячется при прокрутке вниз и возвращается при прокрутке вверх
    const mf = $('.mfilters');
    let lastY = scrollY;
    addEventListener('scroll', () => {
      const y = scrollY, dy = y - lastY;
      if (!mf || Math.abs(dy) < 6) return;
      lastY = y;
      if (dy < 0 || mf.getBoundingClientRect().top > 100) mf.classList.remove('is-hidden');
      else mf.classList.add('is-hidden');
    }, { passive: true });
    addEventListener('keydown', (e) => {
      if (doorState.lb < 0 || cfgOpen()) return;
      if (e.key === 'Escape') closeLb();
      else if (e.key === 'ArrowLeft') stepLb(-1);
      else if (e.key === 'ArrowRight') stepLb(1);
    });
  }

  /* ---------------------------------------------------------------- мебель завода: фото-каталог */
  const furnState = { group: 'all', shown: 48, key: '' };

  function loadFurn(data) {
    if (!data || !data.items || !data.items.length) return;
    const groups = data.groups.map((g) => ({ ...g, title: t(g.title) }));
    const gt = Object.fromEntries(groups.map((g) => [g.id, g.title]));
    state.furn = {
      groups,
      items: data.items.map((d) => ({ ...d, title: tTitle(d.title), dims: tSpec(d.dims), mat: tSpec(d.mat), sizes: (d.sizes || []).map(tSpec), cat: 'furn', icon: 'sofa', tone: 0, desc: '', coll: 'furn', styleTitle: gt[d.group] || '' })),
    };
    state.furn.items.forEach((d) => state.byId.set(d.id, d));
  }

  function renderFurniture(cats, all) {
    const key = cats.join('+');
    if (furnState.key !== key) { furnState.key = key; furnState.group = 'all'; furnState.shown = PAGE(); }
    const gs = state.furn.groups.filter((g) => cats.includes(g.cat));
    const chips = [{ id: 'all', title: t('Все'), count: all.length }, ...gs.map((g) => ({ ...g, count: all.filter((d) => d.group === g.id).length }))];
    $('#fChips').innerHTML = gs.length > 1 ? chips.map((c) => `<button class="chip" type="button" role="tab" aria-selected="${c.id === furnState.group}" data-group="${esc(c.id)}">${esc(c.title)}<span>${c.count}</span></button>`).join('') : '';
    $('#fChips').hidden = gs.length <= 1;
    const list = furnState.group === 'all' ? all : all.filter((d) => d.group === furnState.group);
    doorState.list = list;   // порядок показа = порядок листания в лайтбоксе
    $('#fGrid').innerHTML = list.slice(0, furnState.shown).map((d, i) => {
      const on = state.favs.has(d.id);
      const more = d.images && d.images.length > 1 ? `<i class="fcount">+${d.images.length - 1}</i>` : '';
      return `<figure class="fcard">
        <button class="fopen" type="button" data-i="${i}" aria-label="${t('Открыть фото: ')}${esc(d.title)}"><span class="ftile${d.cut ? '' : ' scene'}"><img src="${esc(d.image)}" width="${d.w}" height="${d.h}" loading="lazy" alt="${esc(d.title)}">${more}</span></button>
        <button class="fav" type="button" data-id="${esc(d.id)}" aria-pressed="${on}" aria-label="${on ? t('Убрать из сохранённого: ') : t('Сохранить: ')}${esc(d.title)}">${HEART}</button>
        <figcaption><b>${esc(d.code)}</b><span>${esc(d.styleTitle)}</span>${d.dims ? `<em>${esc(d.dims)}</em>` : ''}</figcaption>
      </figure>`;
    }).join('');
    const left = list.length - furnState.shown;
    $('#fMore').hidden = left <= 0;
    $('#fMore').textContent = t('Показать ещё {n} из {m}', { n: Math.min(left, PAGE()), m: left });
  }

  /* ---------------------------------------------------------------- запуск */
  async function init() {
    // три файла каталога качаются одновременно, а не по очереди
    const getJson = (url) => fetch(url).then((r) => { if (!r.ok) throw new Error(url); return r.json(); });
    const pending = { products: getJson('products.json'), doors: getJson('doors.json'), furn: getJson('furniture.json') };
    Object.values(pending).forEach((p) => p.catch(() => {}));
    translateDOM();
    $$('[data-lang]').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));
    try {
      const data = await pending.products;
      state.cats = data.categories.map((c) => ({ ...c, title: t(c.title) }));
      state.products = data.items.map((p) => ({ ...p, title: t(p.title), desc: t(p.desc), tag: p.tag ? t(p.tag) : p.tag }));
      state.products.forEach((p) => state.byId.set(p.id, p));
    } catch {
      $('#grid').innerHTML = `<p class="empty">${t('Не удалось загрузить каталог. Обновите страницу.')}</p>`;
    }
    try { loadDoors(await pending.doors); } catch { /* каталога дверей нет: раздел скрывается */ }
    try { loadFurn(await pending.furn); } catch { /* фото-каталога мебели нет: остаются обычные карточки */ }
    renderHeroCats();
    loadLocalFavs();
    renderContacts();
    setupPage();
    setMode('usual');
    calc();
    renderCatalog();
    renderFavUI();
    bind();
    bindDoors();
    if (CFG.static) {
      // сайт без сервера: нет кабинета и формы, вместо них кнопки связи
      document.documentElement.classList.add('static');
      $('#copyMsg').addEventListener('click', copyMessage);
      $('.lead-copy h2').textContent = t('Напишите нам');
      $('.lead-copy p:not(.eyebrow):not(.lead-acc)').textContent = t('Расскажите о проекте в удобном мессенджере. Сохранённые товары и расчёт добавим в сообщение.');
      $('#drawerTitle').textContent = t('Сохранённое');
    } else {
      try { applyMe(await api('/api/me')); } catch { /* сервер недоступен: сайт работает как гость */ }
    }
    renderUser();
    renderFavUI();
    openSharedFromUrl();
  }

  // ?fav=id1,id2 : человеку прислали подборку, показываем её сразу
  function openSharedFromUrl() {
    const u = new URL(location.href);
    const raw = u.searchParams.get('fav');
    if (raw === null) return;
    u.searchParams.delete('fav');
    history.replaceState(history.state, '', u.pathname + u.search + u.hash);
    const ids = [...new Set(raw.split(',').map((x) => x.trim()).filter((x) => state.byId.has(x)))].slice(0, 60);
    if (!ids.length) return;
    state.shared = ids;
    openDrawer('shared');
  }

  init();
})();
