/* 介面語言。程式裡的文字以中文當索引：$t('中文') 或 $t`第 ${n} 頁`，其他語言查字典檔（en.js）。
   Interface language. Strings are keyed by the Chinese text; other languages live in a dictionary file.
   To add a language, copy en.js, translate the values, and add it to LANGS below. */
(function () {
  const LANGS = { zh: { name: '中文', tag: 'zh-Hant', locale: 'zh-TW' }, en: { name: 'English', tag: 'en', locale: 'en-US' } };
  const dict = window.Lang || {}, keys = new WeakMap(), subs = [];
  const saved = () => { try { return JSON.parse(localStorage.getItem('br.lang')); } catch { return null; } };
  let lang = saved(); if (!LANGS[lang]) lang = /^zh/i.test(navigator.language || '') ? 'zh' : 'en';

  function $t(s, ...v) {
    let k = s;
    if (Array.isArray(s)) { k = keys.get(s); if (!k) { k = s.map((x, i) => x + (i < v.length ? `{${i}}` : '')).join(''); keys.set(s, k); } }
    const hit = dict[lang]?.[k];
    if (typeof hit === 'function') return hit(...v);
    return k === s ? hit ?? k : (hit ?? k).replace(/\{(\d)\}/g, (_, i) => v[i]);
  }
  /* 寫在 index.html 裡的固定文字 */
  const fixed = [], CJK = /[\u3001-\u303f\u4e00-\u9fff\uff00-\uffef]/;
  for (const e of [document.querySelector('title'), ...document.body.querySelectorAll('*')]) {
    if (!e || e.closest('script,style')) continue;
    for (const a of ['title', 'aria-label', 'placeholder']) { const x = e.getAttribute(a); if (x && CJK.test(x)) fixed.push(v => e.setAttribute(a, v($t(x)))); }
    for (const n of e.childNodes) if (n.nodeType === 3 && CJK.test(n.data)) { const x = n.data; fixed.push(v => { n.data = v($t(x)); }); }
  }
  const apply = () => { document.documentElement.lang = LANGS[lang].tag; for (const f of fixed) f(x => x); };

  Object.defineProperties($t, { lang: { get: () => lang }, locale: { get: () => LANGS[lang].locale } });
  $t.langs = Object.entries(LANGS).map(([k, l]) => [k, l.name]);
  $t.set = l => { if (!LANGS[l] || l === lang) return; lang = l; apply(); for (const f of subs) f(); };
  $t.on = f => { subs.push(f); };
  $t.either = o => typeof o === 'object' && o ? o[lang] ?? o.zh : o; // { zh, en } 這種直接帶兩種語言的文字
  $t.same = (text, zh) => text === zh || Object.values(dict).some(d => d[zh] === text); // 判斷是不是某個預設名稱
  window.$t = $t; apply();
})();
