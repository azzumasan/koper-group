/* Настройка двери: окно с живой схемой.
   Подгружается при первом нажатии «Настроить дверь», поэтому первую загрузку сайта не утяжеляет. */
(() => {
  'use strict';
  const A = window.KOPIR_APP;
  const { t, esc } = A;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  const H_RANGE = [1900, 2800];
  const W_RANGE = [600, 1800];
  const SIZES = [[2000, 700, 'Узкая'], [2100, 800, 'Самая частая'], [2100, 900, 'Широкая'], [2100, 1400, 'Двустворчатая']];   // высота, ширина, подпись
  const THICK = [35, 40, 45];
  const KINDS = () => [['swing', t('Распашная')], ['sliding', t('Раздвижная')], ['hidden', t('Скрытого монтажа')]];
  const LEAFS = () => [['flat', t('Гладкое')], ['panel', t('С филёнкой')], ['glass', t('Со стеклом')]];
  const MATS = () => [['enamel', t('Эмаль (МДФ)')], ['eco', t('Экошпон')], ['veneer', t('Натуральный шпон')], ['solid', t('Массив дерева')], ['pvc', t('ПВХ-плёнка')]];
  const HANDLES = () => [['gold', t('Золото'), '#c9a574'], ['chrome', t('Хром'), '#cfd3d6'], ['black', t('Чёрный'), '#1f1f21'], ['bronze', t('Бронза'), '#7d5f37']];
  // короткие пояснения простыми словами
  const KIND_HINT = () => ({ swing: t('Обычная дверь на петлях.'), sliding: t('Едет по направляющей вдоль стены, место под открывание не нужно.'), hidden: t('Вровень со стеной, без наличников: почти не заметна.') });
  const MAT_HINT = () => ({
    enamel: t('Гладкая крашеная поверхность, цвет по палитре.'), eco: t('Прочная плёнка под дерево: практично и недорого.'),
    veneer: t('Тонкий слой настоящего дерева: живой рисунок.'), solid: t('Цельное дерево: самый долговечный вариант.'),
    pvc: t('Влагостойкая плёнка: подходит для кухни и санузла.'),
  });
  const label = (list, id) => (list.find((x) => x[0] === id) || [])[1] || '';

  let door = null;        // дверь из каталога, которую настраиваем
  let cfg = null;         // текущие настройки
  let root = null;        // корень окна
  let opener = null;      // кто открыл окно, чтобы вернуть фокус
  let photoTint = '';     // средний цвет фото двери
  let custom = false;     // открыт ли ввод своего размера
  let raf = 0;            // перерисовка не чаще одного раза за кадр
  let pushed = false;     // добавлена ли запись в историю (кнопка «Назад» на телефоне закрывает окно)
  let ro = null;          // следит за размером схемы
  const tintCache = new Map();

  /* ------------------------------------------------ исходные значения по выбранной двери */
  function defaults(d) {
    const style = d.style || '';
    const leaf = d.type || (style === 'glass' ? 'glass' : ['panel', 'classic', 'carved', 'double', 'arch', 'veneer'].includes(style) ? 'panel' : 'flat');
    const mat = ['panel', 'carved', 'classic', 'double', 'arch'].includes(style) ? 'solid' : style === 'veneer' ? 'veneer' : style === 'white' || style === 'morandi' ? 'enamel' : 'eco';
    return {
      id: d.id, code: d.code,
      kind: style === 'sliding' ? 'sliding' : 'swing',
      leaf, arch: style === 'arch',
      h: 2100, w: style === 'double' ? 1400 : 800, thick: 40,
      color: 'photo', material: mat, hinge: 'right', handle: 'chrome', frame: true, qty: 1, note: '',
    };
  }

  /* ------------------------------------------------ краткое описание для заявки */
  const colorName = (c) => (c.color === 'photo' ? t('как на фото') : ((A.colors().find((x) => x.id === c.color) || {}).title || ''));
  function summary(c) {
    const hingeWord = c.kind === 'sliding' ? (c.hinge === 'right' ? t('откат вправо') : t('откат влево')) : (c.hinge === 'right' ? t('петли справа') : t('петли слева'));
    const parts = [
      label(KINDS(), c.kind).toLowerCase(), label(LEAFS(), c.leaf).toLowerCase() + (c.arch ? ', ' + t('арочная') : ''),
      `${c.h}×${c.w} ${t('мм')}`, `${t('толщина')} ${c.thick} ${t('мм')}`,
      `${t('цвет')}: ${colorName(c).toLowerCase()}`, `${t('материал')}: ${label(MATS(), c.material).toLowerCase()}`,
      hingeWord, `${t('ручка')}: ${label(HANDLES(), c.handle).toLowerCase()}`,
      c.frame ? t('с коробкой и наличниками') : t('только полотно'), `${c.qty} ${t('шт.')}`,
    ];
    if (c.note) parts.push(`${t('пожелания')}: ${c.note}`);
    return `${c.code}: ${parts.join(', ')}`;
  }

  /* ------------------------------------------------ цвет полотна на схеме */
  function averageColor(src) {
    if (tintCache.has(src)) return Promise.resolve(tintCache.get(src));
    return new Promise((resolve) => {
      const im = new Image();
      im.onload = () => {
        try {
          const cv = document.createElement('canvas');
          cv.width = cv.height = 16;
          const cx = cv.getContext('2d', { willReadFrequently: true });
          const w = im.naturalWidth, h = im.naturalHeight;
          cx.drawImage(im, w * 0.38, h * 0.22, w * 0.24, h * 0.5, 0, 0, 16, 16);
          const px = cx.getImageData(0, 0, 16, 16).data;
          let r = 0, g = 0, b = 0;
          for (let i = 0; i < px.length; i += 4) { r += px[i]; g += px[i + 1]; b += px[i + 2]; }
          const n = px.length / 4;
          const v = `rgb(${Math.round(r / n)}, ${Math.round(g / n)}, ${Math.round(b / n)})`;
          tintCache.set(src, v);
          resolve(v);
        } catch { resolve('#9a7a58'); }
      };
      im.onerror = () => resolve('#9a7a58');
      im.src = src;
    });
  }

  /* образец: настоящее фото двери нужного цвета, если такое есть в каталоге */
  function sampleFor(c) {
    if (c.color === 'photo') return { door, exact: true };
    const items = A.modernItems();
    const hit = items.find((x) => x.color === c.color && x.type === c.leaf) || items.find((x) => x.color === c.color);
    return hit ? { door: hit, exact: true } : { door, exact: false };
  }

  /* ------------------------------------------------ разметка окна */
  const leafHTML = (n) => `<div class="dc-leaf l${n}"><i class="dc-pn p1"></i><i class="dc-pn p2"></i><i class="dc-gl"></i><b class="dc-handle"></b></div>`;
  const chip = (name, id, title) => `<button type="button" class="dc-chip" aria-pressed="false" data-set="${name}" data-v="${esc(id)}">${esc(title)}</button>`;
  const chips = (name, list) => list.map(([id, title]) => chip(name, id, title)).join('');
  const step = (n, title, body) => `<section class="dc-step"><h4><i>${n}</i>${title}</h4>${body}</section>`;

  function build() {
    const colors = A.colors();
    root = document.createElement('div');
    root.className = 'dc';
    root.id = 'dcfg';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', t('Настройка двери'));
    root.innerHTML = `
      <div class="dc-box">
        <header class="dc-head">
          <div><small id="dcCode"></small><h3>${t('Настройка двери')}</h3></div>
          <button class="dc-reset" type="button" data-act="reset">${t('Сбросить')}</button>
          <button class="dc-x" type="button" data-act="close" aria-label="${t('Закрыть')}">×</button>
        </header>
        <div class="dc-body">
          <div class="dc-view">
            <div class="dc-stage" id="dcStage" role="img" aria-label="${t('Схема двери в масштабе')}">
              <div class="dc-floor"></div>
              <div class="dc-door" id="dcDoor">
                <span class="dc-rail"></span>
                <div class="dc-leaves">${leafHTML(1)}${leafHTML(2)}</div>
                <i class="dc-hg hg-l"></i><i class="dc-hg hg-r"></i>
                <span class="dc-arr"></span>
                <span class="dc-dim dc-dim-h"><em id="dcDimH"></em></span>
                <span class="dc-dim dc-dim-w"><em id="dcDimW"></em></span>
              </div>
            </div>
            <p class="dc-live" id="dcLive" aria-live="polite"></p>
            <figure class="dc-sample">
              <img id="dcImg" alt="" decoding="async">
              <figcaption><b id="dcSampleCap"></b><span id="dcSampleNote"></span></figcaption>
            </figure>
          </div>
          <form class="dc-form" id="dcForm">
            ${step(1, t('Размер'), `
              <div class="dc-sizes" role="group" aria-label="${t('Размер')}">
                ${SIZES.map(([h, w, tag]) => `<button type="button" class="dc-size-card" aria-pressed="false" data-size="${h}x${w}"><b>${h} × ${w}</b><small>${t(tag)}</small></button>`).join('')}
                <button type="button" class="dc-size-card" aria-pressed="false" data-size="custom"><b>${t('Свой размер')}</b><small>${t('ввести вручную')}</small></button>
              </div>
              <div class="dc-custom" id="dcCustom" hidden>
                <label class="dc-lbl" for="dcHn">${t('Высота, мм')}</label>
                <div class="dc-size"><input type="range" id="dcHr" min="${H_RANGE[0]}" max="${H_RANGE[1]}" step="10" aria-label="${t('Высота, мм')}"><input type="number" id="dcHn" min="${H_RANGE[0]}" max="${H_RANGE[1]}" step="10" inputmode="numeric"></div>
                <label class="dc-lbl" for="dcWn">${t('Ширина, мм')}</label>
                <div class="dc-size"><input type="range" id="dcWr" min="${W_RANGE[0]}" max="${W_RANGE[1]}" step="10" aria-label="${t('Ширина, мм')}"><input type="number" id="dcWn" min="${W_RANGE[0]}" max="${W_RANGE[1]}" step="10" inputmode="numeric"></div>
              </div>
              <p class="dc-hint" id="dcSizeNote"></p>`)}
            ${step(2, t('Цвет'), `
              <div class="dc-sws" role="group" aria-label="${t('Цвет')}">
                <button type="button" class="dc-sw" aria-pressed="false" data-set="color" data-v="photo"><i class="dc-sw-photo" style="background-image:url('${esc(door.image)}')"></i><em>${t('Как на фото')}</em></button>
                ${colors.map((c) => `<button type="button" class="dc-sw" aria-pressed="false" data-set="color" data-v="${esc(c.id)}"><i style="--c:${esc(c.hex)}"></i><em>${esc(c.title)}</em></button>`).join('')}
              </div>`)}
            ${step(3, t('Материал'), `
              <div class="dc-row" role="group" aria-label="${t('Материал')}">${chips('material', MATS())}</div>
              <p class="dc-hint" id="dcMatHint"></p>`)}
            ${step(4, t('Вид двери'), `
              <div class="dc-row" role="group" aria-label="${t('Тип двери')}">${chips('kind', KINDS())}</div>
              <p class="dc-hint" id="dcKindHint"></p>
              <div class="dc-row dc-gap" role="group" aria-label="${t('Полотно')}">${chips('leaf', LEAFS())}</div>
              <label class="dc-check"><input type="checkbox" id="dcArch"> ${t('Арочный верх')}</label>`)}
            <details class="dc-more" id="dcMore">
              <summary>${t('Ещё параметры')} <small>${t('петли, ручка, толщина, количество')}</small></summary>
              <div class="dc-more-body">
                <fieldset><legend id="dcHingeLg"></legend>
                  <div class="dc-row" role="group" aria-labelledby="dcHingeLg">${chip('hinge', 'left', '')}${chip('hinge', 'right', '')}</div>
                  <p class="dc-hint" id="dcHingeHint"></p>
                </fieldset>
                <fieldset><legend>${t('Ручка')}</legend>
                  <div class="dc-sws dc-sws-s" role="group">${HANDLES().map(([id, title, hex]) => `<button type="button" class="dc-sw" aria-pressed="false" data-set="handle" data-v="${id}"><i style="--c:${hex}"></i><em>${esc(title)}</em></button>`).join('')}</div>
                </fieldset>
                <fieldset><legend>${t('Толщина полотна, мм')}</legend><div class="dc-row" role="group">${THICK.map((v) => `<button type="button" class="dc-chip" aria-pressed="false" data-set="thick" data-v="${v}">${v}</button>`).join('')}</div></fieldset>
                <fieldset><legend>${t('Комплектация')}</legend>
                  <div class="dc-row" role="group">
                    <button type="button" class="dc-chip" aria-pressed="false" data-set="frame" data-v="1">${t('С коробкой и наличниками')}</button>
                    <button type="button" class="dc-chip" aria-pressed="false" data-set="frame" data-v="0">${t('Только полотно')}</button>
                  </div>
                </fieldset>
                <fieldset><legend>${t('Количество')}</legend>
                  <div class="dc-qty"><button type="button" data-qty="-1" aria-label="${t('Меньше')}">−</button><output id="dcQty" aria-live="polite"></output><button type="button" data-qty="1" aria-label="${t('Больше')}">+</button></div>
                </fieldset>
                <fieldset><legend><label for="dcNote">${t('Пожелания')}</label></legend><textarea id="dcNote" rows="2" maxlength="300" placeholder="${t('Например: замок, порог, стекло, срок')}"></textarea></fieldset>
              </div>
            </details>
          </form>
        </div>
        <footer class="dc-foot">
          <p class="dc-sum" id="dcSum"></p>
          <div class="dc-btns">
            <button class="btn btn-sm btn-line" type="button" data-act="save">${t('Сохранить')}</button>
            <button class="btn btn-sm btn-primary" type="button" data-act="ask">${t('Запросить цену')}</button>
          </div>
        </footer>
      </div>`;
    document.body.appendChild(root);
    $('#dcForm', root).addEventListener('submit', (e) => e.preventDefault());   // Enter в поле размера не отправляет страницу
    root.addEventListener('click', onClick);
    root.addEventListener('input', onInput);
    root.addEventListener('change', onInput);
    root.addEventListener('keydown', onKey);
    if ('ResizeObserver' in window) { ro = new ResizeObserver(schedule); ro.observe($('#dcStage', root)); }
  }

  /* ------------------------------------------------ перерисовка: не чаще одного раза за кадр */
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  function schedule() {
    if (raf || !root || root.hidden) return;
    raf = requestAnimationFrame(() => { raf = 0; render(); });
  }

  function render() {
    const stage = $('#dcStage', root);
    const s = Math.max(0.05, (stage.clientHeight - 84) / (H_RANGE[1] + 120));   // пикселей на миллиметр
    const el = $('#dcDoor', root);
    const colors = A.colors();
    const fill = cfg.color === 'photo' ? (photoTint || '#9a7a58') : ((colors.find((x) => x.id === cfg.color) || {}).hex || '#9a7a58');
    const hc = (HANDLES().find((x) => x[0] === cfg.handle) || [])[2] || '#cfd3d6';
    const dbl = cfg.w >= 1100;
    el.className = `dc-door k-${cfg.kind} l-${cfg.leaf} m-${cfg.material} h-${cfg.hinge}${cfg.arch ? ' dc-arch' : ''}${dbl ? ' dc-dbl' : ''}${cfg.frame && cfg.kind === 'swing' ? ' dc-fr' : ''}`;
    el.style.cssText = `--s:${s};--dw:${(cfg.w * s).toFixed(1)}px;--dh:${(cfg.h * s).toFixed(1)}px;--c:${fill};--hc:${hc}`;
    $('#dcDimH', root).textContent = cfg.h;
    $('#dcDimW', root).textContent = cfg.w;
    $('.dc-arr', el).textContent = cfg.hinge === 'right' ? '→' : '←';

    // кнопки: нажатое состояние
    $$('[data-set]', root).forEach((b) => {
      const v = b.dataset.set === 'frame' ? (cfg.frame ? '1' : '0') : String(cfg[b.dataset.set]);
      b.setAttribute('aria-pressed', b.dataset.v === v);
    });
    const std = SIZES.find(([h, w]) => h === cfg.h && w === cfg.w);
    $$('[data-size]', root).forEach((b) => b.setAttribute('aria-pressed', b.dataset.size === 'custom' ? custom || !std : !custom && std && b.dataset.size === `${std[0]}x${std[1]}`));
    $('#dcCustom', root).hidden = !(custom || !std);
    $('#dcHr', root).value = cfg.h;
    $('#dcWr', root).value = cfg.w;
    // пока человек печатает размер, поле не перезаписываем
    if (document.activeElement !== $('#dcHn', root)) $('#dcHn', root).value = cfg.h;
    if (document.activeElement !== $('#dcWn', root)) $('#dcWn', root).value = cfg.w;
    $('#dcArch', root).checked = cfg.arch;
    $('#dcQty', root).textContent = cfg.qty;
    $('#dcCode', root).textContent = cfg.code;

    // подписи, которые зависят от выбора
    const sliding = cfg.kind === 'sliding';
    const hl = $$('[data-set="hinge"]', root);
    hl[0].textContent = sliding ? t('Влево') : t('Слева');
    hl[1].textContent = sliding ? t('Вправо') : t('Справа');
    $('#dcHingeLg', root).textContent = sliding ? t('Куда откатывается') : t('Петли');
    $('#dcHingeHint', root).textContent = sliding ? '' : t('Смотрите на дверь с той стороны, куда она открывается к вам.');
    $('#dcKindHint', root).textContent = KIND_HINT()[cfg.kind] || '';
    $('#dcMatHint', root).textContent = MAT_HINT()[cfg.material] || '';
    const ok = cfg.h <= 2100 && cfg.w <= 900;
    $('#dcSizeNote', root).textContent = dbl ? t('Двустворчатая дверь: две одинаковые створки.') : ok ? t('Не знаете размер? Оставьте частый, точный уточним при замере.') : t('Нестандартный размер: срок и стоимость уточним отдельно.');
    $('#dcSizeNote', root).classList.toggle('warn', !ok && !dbl);
    $('#dcLive', root).textContent = `${cfg.h} × ${cfg.w} ${t('мм')} · ${colorName(cfg)} · ${label(MATS(), cfg.material)}`;

    // образец на фото
    const sm = sampleFor(cfg);
    const img = $('#dcImg', root);
    if (!img.src.endsWith(sm.door.image)) img.src = sm.door.image;
    img.alt = sm.door.title;
    $('#dcSampleCap', root).textContent = `${t('Образец')}: ${sm.door.code}`;
    $('#dcSampleNote', root).textContent = cfg.color === 'photo' ? t('Так выглядит выбранная модель.')
      : sm.door !== door ? t('Фото двери этого цвета из нашего каталога.') : t('Для этого цвета фото нет: оттенок на схеме ориентировочный.');
    $('#dcSum', root).textContent = summary(cfg);
  }

  /* ------------------------------------------------ события */
  function setNum(key, raw, soft) {
    const [a, b] = key === 'h' ? H_RANGE : W_RANGE;
    const n = Math.round(+raw / 10) * 10;
    if (!Number.isFinite(n) || n <= 0) return;
    if (soft && (n < a || n > b)) return;   // пока печатает, не мешаем
    cfg[key] = clamp(n, a, b);
  }

  function onInput(e) {
    const id = e.target.id;
    if (id === 'dcHr') setNum('h', e.target.value);
    else if (id === 'dcWr') setNum('w', e.target.value);
    else if (id === 'dcHn') { setNum('h', e.target.value, e.type === 'input'); if (e.type === 'change') e.target.value = cfg.h; }
    else if (id === 'dcWn') { setNum('w', e.target.value, e.type === 'input'); if (e.type === 'change') e.target.value = cfg.w; }
    else if (id === 'dcArch') cfg.arch = e.target.checked;
    else if (id === 'dcNote') cfg.note = e.target.value.trim();
    else return;
    schedule();
  }

  function persist(withToast) {
    cfg.summary = summary(cfg);
    A.saveCfg(door.id, cfg);
    if (withToast) A.toast(t('Настройка сохранена. Она попадёт в заявку.'));
  }

  function onClick(e) {
    if (e.target === root) return close();
    const b = e.target.closest('button');
    if (!b) return;
    const act = b.dataset.act;
    if (act === 'close') return close();
    if (act === 'save') { persist(true); return close(); }
    if (act === 'reset') { cfg = defaults(door); custom = false; $('#dcNote', root).value = ''; photoColor(); return schedule(); }
    if (act === 'ask') {
      persist(false);
      // к форме заявки уходим после того, как браузер вернул историю назад, иначе он собьёт прокрутку
      return close(() => {
        A.closeLb();
        const lead = document.getElementById('lead');
        if (lead) lead.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
    if (b.dataset.size) {
      if (b.dataset.size === 'custom') custom = true;
      else { custom = false; [cfg.h, cfg.w] = b.dataset.size.split('x').map(Number); }
      return schedule();
    }
    if (b.dataset.qty) { cfg.qty = clamp(cfg.qty + +b.dataset.qty, 1, 99); return schedule(); }
    const k = b.dataset.set;
    if (!k) return;
    cfg[k] = k === 'frame' ? b.dataset.v === '1' : k === 'thick' ? +b.dataset.v : b.dataset.v;
    if (k === 'kind') cfg.frame = cfg.kind === 'swing';   // у раздвижной и скрытой дверей наличников нет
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

  function photoColor() {
    averageColor(door.image).then((v) => { photoTint = v; schedule(); });
  }

  /* ------------------------------------------------ открыть и закрыть */
  function onPop() { if (root && !root.hidden) { pushed = false; close(); } }

  function open(d) {
    door = d;
    cfg = Object.assign(defaults(d), A.getCfg(d.id) || {});
    custom = !SIZES.some(([h, w]) => h === cfg.h && w === cfg.w);
    photoTint = tintCache.get(d.image) || '';
    if (root) { if (ro) ro.disconnect(); root.remove(); }
    build();
    $('#dcNote', root).value = cfg.note || '';
    root.hidden = false;
    opener = document.activeElement;
    document.body.style.overflow = 'hidden';
    // кнопка «Назад» на телефоне закрывает окно, а не уводит с сайта
    try { history.pushState({ dc: 1 }, ''); pushed = true; } catch { pushed = false; }
    addEventListener('popstate', onPop);
    render();                       // окно уже в DOM, стили загружены: схема сразу нужного размера
    photoColor();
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
      // браузер возвращает прежнюю прокрутку уже после popstate, поэтому ждём чуть дольше
      if (typeof after === 'function') addEventListener('popstate', () => setTimeout(after, 80), { once: true });
      try { history.back(); } catch { if (typeof after === 'function') after(); }
    } else if (typeof after === 'function') after();
  }

  window.KOPIR_DOORCFG = { open, close, isOpen: () => !!root && !root.hidden, summary };
})();
