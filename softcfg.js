/* Настройка мягкой мебели (диван, кресло, кровать): окно с живой схемой.
   Подгружается при первом нажатии «Настроить …», первую загрузку сайта не утяжеляет.
   Оболочка окна общая с настройкой двери (стили doorcfg.css), рисунок мебели описан в softcfg.css. */
(() => {
  'use strict';
  const A = window.KOPIR_APP;
  const { t, esc } = A;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* границы, готовые размеры и подписи */
  const RANGE = { sofa: [140, 450], chair: [60, 130], bed: [80, 220] };
  const BED_L = [190, 220];
  const SIZES = {
    sofa: [[180, '2 места'], [230, '3 места'], [290, '4 места']],
    chair: [[70, 'Компактное'], [85, 'Стандартное'], [100, 'Широкое']],
    bed: [[90, 'Односпальная'], [120, 'Полуторная'], [160, 'Двуспальная'], [180, 'Самая частая'], [200, 'Большая']],
  };
  const NOUN = { sofa: 'диван', chair: 'кресло', bed: 'кровать' };
  const HEAD_H = { low: 95, mid: 115, high: 135 };
  const REF = { sofa: [240, 85], chair: [110, 85], bed: [190, 135] };   // ширина и высота, под которые подбирается масштаб схемы
  const BOOL = ['pillows', 'swivel', 'lift'];

  const COLORS = () => [
    ['white', t('Белый'), '#f2efe9'], ['milk', t('Молочный'), '#e4dccd'], ['beige', t('Бежевый'), '#cdb89a'], ['sand', t('Песочный'), '#b99d77'],
    ['camel', t('Карамель'), '#a9743f'], ['brown', t('Шоколад'), '#5b3a29'], ['grey', t('Серый'), '#9b9a98'], ['graphite', t('Графит'), '#4a4b4f'],
    ['black', t('Чёрный'), '#1f1f21'], ['green', t('Изумруд'), '#2f5a49'], ['blue', t('Синий'), '#34506e'], ['terra', t('Терракота'), '#a65c43'],
    ['wine', t('Бордо'), '#6e2a35'], ['rose', t('Пудровый'), '#d3aaa0'],
  ];
  const MATS = () => [['leather', t('Натуральная кожа')], ['semi', t('Полукожа')], ['velour', t('Велюр')], ['boucle', t('Букле')], ['chenille', t('Шенилл')], ['suede', t('Замша')]];
  const MAT_HINT = () => ({
    leather: t('Кожа целиком: долго служит, приятно стареет.'), semi: t('Кожа на сидениях и спинке, остальное имитация: надёжно и дешевле.'),
    velour: t('Мягкая бархатистая ткань, тёплая на ощупь.'), boucle: t('Объёмная ткань с «колечками»: модная и уютная.'),
    chenille: t('Плотная мягкая ткань, устойчива к царапинам лапами.'), suede: t('Матовая нежная поверхность, как замша.'),
  });
  const LEGS = () => [['wood', t('Тёмное дерево'), '#5a3d28'], ['black', t('Чёрный металл'), '#1d1d1f'], ['gold', t('Золото'), '#c9a574'], ['chrome', t('Хром'), '#cfd3d6'], ['none', t('Без ножек'), '#b9b4aa']];
  const FIRM = () => [['soft', t('Мягкая')], ['mid', t('Средняя')], ['firm', t('Жёсткая')]];
  const FIRM_HINT = () => ({ soft: t('Мягко проседает: удобно утонуть и расслабиться.'), mid: t('Подходит большинству: и мягко, и держит спину.'), firm: t('Держит форму: легко вставать, хорошо для спины.') });
  const DEPTH = { sofa: [[85, 'Компактная'], [95, 'Стандартная'], [110, 'Глубокая']], chair: [[75, 'Компактная'], [85, 'Стандартная'], [95, 'Глубокая']] };
  const HEADS = () => [['low', t('Низкое')], ['mid', t('Среднее')], ['high', t('Высокое')]];
  const HSTYLES = () => [['flat', t('Гладкое')], ['channel', t('С полосами')], ['tufted', t('Стёганое')]];
  const label = (list, id) => (list.find((x) => x[0] === id) || [])[1] || '';

  let item = null, cfg = null, root = null, opener = null, ro = null;
  let custom = false, raf = 0, pushed = false, colorTouched = false, key = '';
  const tintCache = new Map();

  const kindOf = (d) => (d.group === 'armchair' ? 'chair' : /^bed/.test(d.group || '') ? 'bed' : 'sofa');
  const nums = (s) => (String(s || '').match(/\d+/g) || []).map(Number);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const nearest = (list, v) => list.reduce((a, b) => (Math.abs(b[0] - v) < Math.abs(a[0] - v) ? b : a))[0];

  /* ------------------------------------------------ исходные значения по выбранной модели */
  function defaults(d) {
    const kind = kindOf(d);
    const n = nums(d.dims);
    const mat = String(d.mat || '').toLowerCase();
    let material = d.group === 'sofa_leather' ? 'leather' : d.group === 'sofa_push' ? 'semi' : 'velour';
    if (/полукож/.test(mat)) material = 'semi';
    else if (/кож/.test(mat)) material = 'leather';
    else if (/замш/.test(mat)) material = 'suede';
    else if (/букле/.test(mat)) material = 'boucle';
    else if (/синел|шенил/.test(mat)) material = 'chenille';
    const c = {
      id: d.id, code: d.code, kind, w: 230, l: 200, depth: kind === 'chair' ? 85 : 95,
      color: 'beige', material, legs: 'black', firm: 'mid', layout: 'straight', ott: 'right', mech: 'fixed',
      pillows: false, swivel: false, head: 'mid', hstyle: 'flat', lift: false, qty: 1, note: '',
    };
    if (kind === 'sofa') {
      if (n[0] >= RANGE.sofa[0] && n[0] <= RANGE.sofa[1]) c.w = n[0];
      if (n[1]) c.depth = nearest(DEPTH.sofa, n[1]);
    } else if (kind === 'chair') {
      c.w = 85;
      if (n[0] >= RANGE.chair[0] && n[0] <= RANGE.chair[1]) c.w = n[0];
      if (n[1]) c.depth = nearest(DEPTH.chair, n[1]);
    } else {
      const m = String((d.sizes || [])[0] || '').match(/(\d{2,3})\s*[×xх]\s*(\d{3})/);
      c.w = 180;
      if (m) { c.w = clamp(+m[1], RANGE.bed[0], RANGE.bed[1]); c.l = clamp(+m[2], BED_L[0], BED_L[1]); }
      if (n[2] >= 125) c.head = 'high'; else if (n[2] && n[2] < 105) c.head = 'low';
    }
    return c;
  }

  /* ------------------------------------------------ краткое описание для заявки */
  const colorName = (c) => (COLORS().find((x) => x[0] === c.color) || [])[1] || '';
  function summary(c) {
    const p = [];
    if (c.kind === 'sofa') {
      p.push(c.layout === 'corner' ? `${t('угловой')} (${c.ott === 'left' ? t('оттоманка слева') : t('оттоманка справа')})` : t('прямой'));
      p.push(`${t('длина')} ${c.w} ${t('см')}`, `${t('глубина')} ${c.depth} ${t('см')}`);
    } else if (c.kind === 'chair') {
      p.push(`${t('ширина')} ${c.w} ${t('см')}`, `${t('глубина')} ${c.depth} ${t('см')}`);
    } else {
      p.push(`${t('матрас')} ${c.w}×${c.l} ${t('см')}`, `${t('изголовье')}: ${label(HEADS(), c.head).toLowerCase()}, ${label(HSTYLES(), c.hstyle).toLowerCase()}`);
    }
    p.push(`${t('обивка')}: ${label(MATS(), c.material).toLowerCase()}`, `${t('цвет')}: ${colorName(c).toLowerCase()}`, `${t('ножки')}: ${label(LEGS(), c.legs).toLowerCase()}`);
    if (c.kind !== 'bed') p.push(`${t('жёсткость')}: ${label(FIRM(), c.firm).toLowerCase()}`);
    if (c.kind === 'sofa') { p.push(c.mech === 'fold' ? t('раскладной') : t('без раскладки')); if (c.pillows) p.push(t('с декоративными подушками')); }
    if (c.kind === 'chair') p.push(c.swivel ? t('вращающееся') : t('неподвижное'));
    if (c.kind === 'bed' && c.lift) p.push(t('с подъёмным механизмом и ящиком для белья'));
    p.push(`${c.qty} ${t('шт.')}`);
    if (c.note) p.push(`${t('пожелания')}: ${c.note}`);
    return `${c.code}: ${t(NOUN[c.kind])}, ${p.join(', ')}`;
  }

  /* цвет по умолчанию: ближайший из палитры к цвету мебели на фото (по центру нижней половины кадра) */
  function photoColor(src) {
    if (tintCache.has(src)) return Promise.resolve(tintCache.get(src));
    return new Promise((resolve) => {
      const im = new Image();
      im.onload = () => {
        let id = 'beige';
        try {
          const cv = document.createElement('canvas');
          cv.width = cv.height = 12;
          const cx = cv.getContext('2d', { willReadFrequently: true });
          const w = im.naturalWidth, h = im.naturalHeight;
          cx.drawImage(im, w * 0.3, h * 0.45, w * 0.4, h * 0.4, 0, 0, 12, 12);
          const px = cx.getImageData(0, 0, 12, 12).data;
          let r = 0, g = 0, b = 0;
          for (let i = 0; i < px.length; i += 4) { r += px[i]; g += px[i + 1]; b += px[i + 2]; }
          const n = px.length / 4; r /= n; g /= n; b /= n;
          let best = 1e9;
          COLORS().forEach(([cid, , hex]) => {
            const d = (r - parseInt(hex.slice(1, 3), 16)) ** 2 + (g - parseInt(hex.slice(3, 5), 16)) ** 2 + (b - parseInt(hex.slice(5, 7), 16)) ** 2;
            if (d < best) { best = d; id = cid; }
          });
        } catch { /* остаётся бежевый */ }
        tintCache.set(src, id);
        resolve(id);
      };
      im.onerror = () => resolve('beige');
      im.src = src;
    });
  }

  /* ------------------------------------------------ разметка окна */
  const chip = (name, id, title) => `<button type="button" class="dc-chip" aria-pressed="false" data-set="${name}" data-v="${esc(id)}">${esc(title)}</button>`;
  const chips = (name, list) => list.map(([id, title]) => chip(name, id, title)).join('');
  const step = (n, title, body) => `<section class="dc-step"><h4><i>${n}</i>${title}</h4>${body}</section>`;
  const sws = (name, list, small) => `<div class="dc-sws${small ? ' dc-sws-s' : ''}" role="group">${list.map(([id, title, hex]) => `<button type="button" class="dc-sw" aria-pressed="false" data-set="${name}" data-v="${esc(id)}"><i style="--c:${hex}"></i><em>${esc(title)}</em></button>`).join('')}</div>`;

  function sizeStep(kind) {
    const cards = SIZES[kind].map(([w, tag]) => {
      const val = kind === 'bed' ? `${w} × 200` : `${w} ${t('см')}`;
      return `<button type="button" class="dc-size-card" aria-pressed="false" data-size="${w}"><b>${val}</b><small>${t(tag)}</small></button>`;
    }).join('');
    const [a, b] = RANGE[kind];
    const wLbl = kind === 'sofa' ? t('Длина, см') : kind === 'bed' ? t('Ширина матраса, см') : t('Ширина, см');
    const lenRow = kind === 'bed' ? `
      <label class="dc-lbl" for="scLn">${t('Длина матраса, см')}</label>
      <div class="dc-size"><input type="range" id="scLr" min="${BED_L[0]}" max="${BED_L[1]}" step="10" aria-label="${t('Длина матраса, см')}"><input type="number" id="scLn" min="${BED_L[0]}" max="${BED_L[1]}" step="10" inputmode="numeric"></div>` : '';
    return step(1, t('Размер'), `
      <div class="dc-sizes" role="group" aria-label="${t('Размер')}">${cards}
        <button type="button" class="dc-size-card" aria-pressed="false" data-size="custom"><b>${t('Свой размер')}</b><small>${t('ввести вручную')}</small></button>
      </div>
      <div class="dc-custom" id="scCustom" hidden>
        <label class="dc-lbl" for="scWn">${wLbl}</label>
        <div class="dc-size"><input type="range" id="scWr" min="${a}" max="${b}" step="5" aria-label="${wLbl}"><input type="number" id="scWn" min="${a}" max="${b}" step="5" inputmode="numeric"></div>
        ${lenRow}
      </div>
      <p class="dc-hint" id="scSizeNote"></p>`);
  }

  function kindStep(kind) {
    if (kind === 'sofa') {
      return step(4, t('Форма и функции'), `
        <div class="dc-row" role="group" aria-label="${t('Форма')}">${chips('layout', [['straight', t('Прямой')], ['corner', t('Угловой (с оттоманкой)')]])}</div>
        <div class="dc-row dc-gap" id="scOttRow" role="group" aria-label="${t('Оттоманка')}">${chips('ott', [['left', t('Оттоманка слева')], ['right', t('Оттоманка справа')]])}</div>
        <p class="dc-hint">${t('Смотрите на диван спереди.')}</p>
        <div class="dc-row dc-gap" role="group" aria-label="${t('Раскладка')}">${chips('mech', [['fixed', t('Без раскладки')], ['fold', t('Раскладной (спальное место)')]])}</div>`);
    }
    if (kind === 'chair') {
      return step(4, t('Функции'), `
        <div class="dc-row" role="group" aria-label="${t('Вращение')}"><button type="button" class="dc-chip" aria-pressed="false" data-set="swivel" data-v="0">${t('Неподвижное')}</button><button type="button" class="dc-chip" aria-pressed="false" data-set="swivel" data-v="1">${t('Вращающееся')}</button></div>
        <p class="dc-hint">${t('Вращающееся кресло стоит на круглой опоре, без ножек.')}</p>`);
    }
    return step(4, t('Изголовье'), `
      <div class="dc-row" role="group" aria-label="${t('Высота изголовья')}">${chips('head', HEADS())}</div>
      <p class="dc-hint" id="scHeadHint"></p>
      <div class="dc-row dc-gap" role="group" aria-label="${t('Вид изголовья')}">${chips('hstyle', HSTYLES())}</div>`);
  }

  function moreBody(kind) {
    const parts = [`<fieldset><legend>${t('Ножки')}</legend>${sws('legs', LEGS(), true)}</fieldset>`];
    if (kind !== 'bed') {
      parts.push(`<fieldset><legend>${t('Жёсткость сиденья')}</legend><div class="dc-row" role="group">${chips('firm', FIRM())}</div><p class="dc-hint" id="scFirmHint"></p></fieldset>`);
      parts.push(`<fieldset><legend>${t('Глубина сиденья, см')}</legend><div class="dc-row" role="group">${DEPTH[kind].map(([v, tag]) => `<button type="button" class="dc-chip" aria-pressed="false" data-set="depth" data-v="${v}">${v} · ${t(tag)}</button>`).join('')}</div></fieldset>`);
    }
    if (kind === 'sofa') {
      parts.push(`<fieldset><legend>${t('Подушки')}</legend><div class="dc-row" role="group"><button type="button" class="dc-chip" aria-pressed="false" data-set="pillows" data-v="0">${t('Без подушек')}</button><button type="button" class="dc-chip" aria-pressed="false" data-set="pillows" data-v="1">${t('С декоративными подушками')}</button></div></fieldset>`);
    }
    if (kind === 'bed') {
      parts.push(`<fieldset><legend>${t('Основание')}</legend><div class="dc-row" role="group"><button type="button" class="dc-chip" aria-pressed="false" data-set="lift" data-v="0">${t('Обычное')}</button><button type="button" class="dc-chip" aria-pressed="false" data-set="lift" data-v="1">${t('С подъёмным механизмом')}</button></div><p class="dc-hint">${t('Основание поднимается, под ним ящик для белья.')}</p></fieldset>`);
    }
    parts.push(`<fieldset><legend>${t('Количество')}</legend><div class="dc-qty"><button type="button" data-qty="-1" aria-label="${t('Меньше')}">−</button><output id="scQty" aria-live="polite"></output><button type="button" data-qty="1" aria-label="${t('Больше')}">+</button></div></fieldset>`);
    parts.push(`<fieldset><legend><label for="scNote">${t('Пожелания')}</label></legend><textarea id="scNote" rows="2" maxlength="300" placeholder="${t('Например: размер подушек, цвет ниток, срок')}"></textarea></fieldset>`);
    return parts.join('');
  }

  function build() {
    const kind = cfg.kind;
    root = document.createElement('div');
    root.className = 'dc';
    root.id = 'scfg';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', t('Настройка мебели'));
    const thumb = (item.images && item.images[0]) || item.image;
    root.innerHTML = `
      <div class="dc-box">
        <header class="dc-head">
          <div><small id="scCode"></small><h3>${t('Настройка мебели')}</h3></div>
          <button class="dc-reset" type="button" data-act="reset">${t('Сбросить')}</button>
          <button class="dc-x" type="button" data-act="close" aria-label="${t('Закрыть')}">×</button>
        </header>
        <div class="dc-body">
          <div class="dc-view sc-view">
            <div class="dc-stage sc-stage" id="scStage" role="img" aria-label="${t('Схема мебели в масштабе')}">
              <div class="dc-floor"></div>
              <div class="sc-obj" id="scObj">
                <div class="sc-in" id="scIn"></div>
                <span class="dc-dim dc-dim-h" id="scDimHBox"><em id="scDimH"></em></span>
                <span class="dc-dim dc-dim-w"><em id="scDimW"></em></span>
              </div>
            </div>
            <p class="dc-live" id="scLive" aria-live="polite"></p>
            <figure class="dc-sample">
              <img src="${esc(thumb)}" alt="${esc(item.title)}" decoding="async">
              <figcaption><b>${t('Образец')}: ${esc(item.code)}</b><span>${t('Так выглядит выбранная модель. Цвет и форма на схеме ориентировочные.')}</span></figcaption>
            </figure>
          </div>
          <form class="dc-form" id="scForm">
            ${sizeStep(kind)}
            ${step(2, t('Цвет обивки'), sws('color', COLORS()))}
            ${step(3, t('Обивка'), `<div class="dc-row" role="group" aria-label="${t('Обивка')}">${chips('material', MATS())}</div><p class="dc-hint" id="scMatHint"></p>`)}
            ${kindStep(kind)}
            <details class="dc-more">
              <summary>${t('Ещё параметры')} <small>${t('ножки, жёсткость, количество')}</small></summary>
              <div class="dc-more-body">${moreBody(kind)}</div>
            </details>
          </form>
        </div>
        <footer class="dc-foot">
          <p class="dc-sum" id="scSum"></p>
          <div class="dc-btns">
            <button class="btn btn-sm btn-line" type="button" data-act="save">${t('Сохранить')}</button>
            <button class="btn btn-sm btn-primary" type="button" data-act="ask">${t('Запросить цену')}</button>
          </div>
        </footer>
      </div>`;
    document.body.appendChild(root);
    $('#scForm', root).addEventListener('submit', (e) => e.preventDefault());
    root.addEventListener('click', onClick);
    root.addEventListener('input', onInput);
    root.addEventListener('change', onInput);
    root.addEventListener('keydown', onKey);
    if ('ResizeObserver' in window) { ro = new ResizeObserver(schedule); ro.observe($('#scStage', root)); }
  }

  /* ------------------------------------------------ рисунок: строится заново только при смене состава деталей */
  function parts(c) {
    const e = (cls, inner = '') => `<i class="${cls}">${inner}</i>`;
    const legs = '<div class="sc-legs"><i></i><i></i></div>';
    if (c.kind === 'bed') {
      return `${e('sc-head up')}${e('sc-base up')}${e('sc-matt')}<div class="sc-pils">${c.w >= 140 ? `${e('sc-pil')}${e('sc-pil')}` : e('sc-pil')}</div>${legs}`;
    }
    const armW = c.kind === 'chair' ? 15 : 20;
    const inner = c.w - 2 * armW;
    const n = c.kind === 'chair' ? 1 : Math.max(2, Math.round(inner / 62));
    const cs = (cls) => `<div class="${cls}">${e(cls === 'sc-back' ? 'sc-bc up' : 'sc-sc up').repeat(n)}</div>`;
    const ott = c.kind === 'sofa' && c.layout === 'corner' ? e('sc-ott up') : '';
    const dp = c.kind === 'sofa' && c.pillows ? `${e('sc-dp up p1')}${e('sc-dp up p2')}` : '';
    return `${cs('sc-back')}${cs('sc-seat')}${dp}${e('sc-arm l up')}${e('sc-arm r up')}${ott}${legs}`;
  }

  function render() {
    const c = cfg, kind = c.kind;
    const stage = $('#scStage', root);
    const B = kind === 'bed' ? c.w + 10 : c.w;
    const H = kind === 'bed' ? HEAD_H[c.head] : 85;
    const [rw, rh] = REF[kind];
    const s = Math.max(0.05, Math.min((stage.clientWidth - 110) / Math.max(B, rw), (stage.clientHeight - 44 - 70) / rh));
    const obj = $('#scObj', root);
    const armW = kind === 'chair' ? 15 : 20;
    const n = kind === 'chair' ? 1 : Math.max(2, Math.round((c.w - 2 * armW) / 62));
    const k = [kind, n, c.layout, c.pillows, kind === 'bed' && c.w >= 140].join('|');
    if (k !== key) { key = k; $('#scIn', root).innerHTML = parts(c); }
    const col = (COLORS().find((x) => x[0] === c.color) || [])[2] || '#cdb89a';
    const lg = LEGS().find((x) => x[0] === c.legs) || [];
    const sw = kind === 'chair' && c.swivel;
    obj.className = `sc-obj k-${kind} m-${c.material} f-${c.firm} lg-${sw ? 'swivel' : c.legs} hs-${c.hstyle} o-${c.ott}`;
    obj.style.cssText = `--u:${s.toFixed(3)}px;--ow:${(B * s).toFixed(1)}px;--oh:${(H * s).toFixed(1)}px;--c:${col};--lc:${lg[2] || '#1d1d1f'}`;
    $('#scDimW', root).textContent = kind === 'bed' ? `${c.w}` : c.w;
    $('#scDimHBox', root).hidden = kind !== 'bed';
    $('#scDimH', root).textContent = H;
    $('#scCode', root).textContent = c.code;

    // нажатые кнопки
    $$('[data-set]', root).forEach((b) => {
      const kk = b.dataset.set;
      const v = BOOL.includes(kk) ? (c[kk] ? '1' : '0') : String(c[kk]);
      b.setAttribute('aria-pressed', b.dataset.v === v);
    });
    const std = SIZES[kind].find(([w]) => w === c.w && (kind !== 'bed' || c.l === 200));
    $$('[data-size]', root).forEach((b) => b.setAttribute('aria-pressed', b.dataset.size === 'custom' ? custom || !std : !custom && !!std && +b.dataset.size === std[0]));
    $('#scCustom', root).hidden = !(custom || !std);
    $('#scWr', root).value = c.w;
    if (document.activeElement !== $('#scWn', root)) $('#scWn', root).value = c.w;
    if (kind === 'bed') {
      $('#scLr', root).value = c.l;
      if (document.activeElement !== $('#scLn', root)) $('#scLn', root).value = c.l;
    }
    $('#scQty', root).textContent = c.qty;
    const oh = $('#scOttRow', root);
    if (oh) oh.hidden = c.layout !== 'corner';

    // подписи
    $('#scMatHint', root).textContent = MAT_HINT()[c.material] || '';
    const fh = $('#scFirmHint', root);
    if (fh) fh.textContent = FIRM_HINT()[c.firm] || '';
    const hh = $('#scHeadHint', root);
    if (hh) hh.textContent = `${t('Высота изголовья от пола')}: ${H} ${t('см')}.`;
    const note = $('#scSizeNote', root);
    note.textContent = kind === 'sofa' && c.layout === 'corner' && c.w < 240 ? t('Для углового дивана лучше от 240 см, иначе оттоманка займёт почти всё сиденье.')
      : t('Не знаете размер? Выберите ближайший, точный уточним при замере.');
    note.classList.toggle('warn', kind === 'sofa' && c.layout === 'corner' && c.w < 240);
    const size = kind === 'bed' ? `${c.w} × ${c.l} ${t('см')}` : `${c.w} ${t('см')}`;
    $('#scLive', root).textContent = `${size} · ${colorName(c)} · ${label(MATS(), c.material)}`;
    $('#scSum', root).textContent = summary(c);
  }

  function schedule() {
    if (raf || !root || root.hidden) return;
    raf = requestAnimationFrame(() => { raf = 0; render(); });
  }

  /* ------------------------------------------------ события */
  function setNum(prop, raw, soft) {
    const [a, b] = prop === 'l' ? BED_L : RANGE[cfg.kind];
    const n = Math.round(+raw / 5) * 5;
    if (!Number.isFinite(n) || n <= 0) return;
    if (soft && (n < a || n > b)) return;
    cfg[prop] = clamp(n, a, b);
  }

  function onInput(e) {
    const id = e.target.id;
    if (id === 'scWr') setNum('w', e.target.value);
    else if (id === 'scLr') setNum('l', e.target.value);
    else if (id === 'scWn') { setNum('w', e.target.value, e.type === 'input'); if (e.type === 'change') e.target.value = cfg.w; }
    else if (id === 'scLn') { setNum('l', e.target.value, e.type === 'input'); if (e.type === 'change') e.target.value = cfg.l; }
    else if (id === 'scNote') cfg.note = e.target.value.trim();
    else return;
    schedule();
  }

  function persist(withToast) {
    cfg.summary = summary(cfg);
    A.saveCfg(item.id, cfg);
    if (withToast) A.toast(t('Настройка сохранена. Она попадёт в заявку.'));
  }

  function onClick(e) {
    if (e.target === root) return close();
    const b = e.target.closest('button');
    if (!b) return;
    const act = b.dataset.act;
    if (act === 'close') return close();
    if (act === 'save') { persist(true); return close(); }
    if (act === 'reset') { cfg = defaults(item); custom = false; colorTouched = false; $('#scNote', root).value = ''; applyPhotoColor(); return schedule(); }
    if (act === 'ask') {
      persist(false);
      return close(A.toLead);
    }
    if (b.dataset.size) {
      if (b.dataset.size === 'custom') custom = true;
      else { custom = false; cfg.w = +b.dataset.size; if (cfg.kind === 'bed') cfg.l = 200; }
      return schedule();
    }
    if (b.dataset.qty) { cfg.qty = clamp(cfg.qty + +b.dataset.qty, 1, 99); return schedule(); }
    const k = b.dataset.set;
    if (!k) return;
    if (BOOL.includes(k)) cfg[k] = b.dataset.v === '1';
    else if (k === 'depth') cfg[k] = +b.dataset.v;
    else cfg[k] = b.dataset.v;
    if (k === 'color') colorTouched = true;
    schedule();
  }

  function onKey(e) {
    if (e.key === 'Escape') { e.stopPropagation(); close(); return; }
    if (e.key !== 'Tab') return;
    const f = $$('button, input, textarea, summary', root).filter((x) => !x.disabled && x.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  function applyPhotoColor() {
    const own = item.id;
    photoColor(item.image).then((id) => {
      if (!root || item.id !== own || colorTouched) return;
      cfg.color = id;
      schedule();
    });
  }

  /* ------------------------------------------------ открыть и закрыть */
  function onPop() { if (root && !root.hidden) { pushed = false; close(); } }

  function open(d) {
    item = d;
    const saved = A.getCfg(d.id);
    cfg = Object.assign(defaults(d), saved || {});
    colorTouched = !!saved;   // свой выбор цвета не перетираем цветом с фото
    key = '';
    const kind = cfg.kind;
    custom = !SIZES[kind].some(([w]) => w === cfg.w && (kind !== 'bed' || cfg.l === 200));
    if (root) { if (ro) ro.disconnect(); root.remove(); }
    build();
    $('#scNote', root).value = cfg.note || '';
    root.hidden = false;
    opener = document.activeElement;
    document.body.style.overflow = 'hidden';
    try { history.pushState({ sc: 1 }, ''); pushed = true; } catch { pushed = false; }
    addEventListener('popstate', onPop);
    render();
    if (!saved) applyPhotoColor();
    const f = $('.dc-size-card[aria-pressed="true"], .dc-form .dc-chip', root);
    if (f) f.focus({ preventScroll: true });
  }

  function close(after) {
    if (!root || root.hidden) return;
    root.hidden = true;
    if (ro) ro.disconnect();
    removeEventListener('popstate', onPop);
    document.body.style.overflow = A.lbOpen() ? 'hidden' : '';
    if (opener && opener.focus) opener.focus();
    if (pushed) {
      pushed = false;
      if (typeof after === 'function') addEventListener('popstate', () => setTimeout(after, 80), { once: true });
      try { history.back(); } catch { if (typeof after === 'function') after(); }
    } else if (typeof after === 'function') after();
  }

  window.KOPIR_SOFTCFG = { open, close, isOpen: () => !!root && !root.hidden, summary };
})();
