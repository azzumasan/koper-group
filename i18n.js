/* Два языка сайта: русский (в разметке и коде) и казахский (словарь kk.js: русская строка -> казахская). */
(() => {
  'use strict';
  let lang = new URLSearchParams(location.search).get('lang');
  try {
    if (lang) localStorage.setItem('koper_lang', lang);
    else lang = localStorage.getItem('koper_lang');
  } catch { /* приватный режим */ }
  lang = lang === 'kk' ? 'kk' : 'ru';

  const KK = window.KOPIR_KK || {};
  const GLOSS = window.KOPIR_KK_GLOSS || [];
  const CYR = /[А-Яа-яЁё]/;
  const ATTRS = ['aria-label', 'placeholder', 'alt', 'title'];
  const norm = (s) => s.replace(/\s+/g, ' ').trim();

  // t('Показать ещё {n}', { n: 5 })
  function t(s, vars) {
    let r = lang === 'kk' && Object.prototype.hasOwnProperty.call(KK, s) ? KK[s] : s;
    if (vars) r = r.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
    return r;
  }
  // «Кожаный диван · KOP-S-001»: переводим по частям
  const tTitle = (s) => String(s || '').split(' · ').map((p) => t(p)).join(' · ');
  // материалы и размеры из каталога: замена по словарю терминов (длинные фразы первыми)
  function tSpec(s) {
    if (lang !== 'kk' || !s) return s;
    let r = String(s);
    GLOSS.forEach(([re, to]) => { r = r.replace(re, to); });
    return r;
  }

  // элементы, у которых есть собственный русский текст
  function units(root) {
    const out = [];
    const walk = (el) => {
      if (/^(script|style|svg)$/i.test(el.tagName)) return;
      if ([...el.childNodes].some((n) => n.nodeType === 3 && CYR.test(n.nodeValue))) { out.push(el); return; }
      [...el.children].forEach(walk);
    };
    walk(root);
    return out;
  }

  function translateDOM() {
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.lang === lang));
    if (lang !== 'kk') return;
    units(document.body).forEach((el) => {
      if (el.querySelector('input, select, textarea')) {   // поля ввода не пересоздаём
        el.childNodes.forEach((n) => {
          const k = n.nodeType === 3 ? norm(n.nodeValue) : '';
          if (k && KK[k]) n.nodeValue = KK[k] + ' ';
        });
        return;
      }
      const k = norm(el.innerHTML);
      if (KK[k]) el.innerHTML = KK[k];
    });
    document.querySelectorAll('[aria-label], [placeholder], [alt], [title]').forEach((el) => ATTRS.forEach((a) => {
      const v = el.getAttribute(a);
      if (v && KK[v]) el.setAttribute(a, KK[v]);
    }));
    document.title = t(document.title);
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.content = t(meta.content);
  }

  function setLang(next) {
    if (next === lang) return;
    try { localStorage.setItem('koper_lang', next); } catch { /* приватный режим */ }
    const u = new URL(location.href);
    u.searchParams.set('lang', next);
    location.replace(u.toString());
  }

  window.KOPIR_I18N = { lang, t, tTitle, tSpec, translateDOM, setLang, units };
})();
