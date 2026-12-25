/* 桌面版：把 Electron 的功能接成畫面需要的樣子，並提供「翻譯設定」頁。
   瀏覽器裡沒有 window.bridge，這個檔案就什麼都不做。 */
(function () {
  const B = window.bridge; if (!B) return;
  document.body.classList.add('desk');
  let V = null, ctx = null, seq = 0, tab = null, note = '';
  const ready = B.view().then(v => (V = v));

  /* ---- 讓共用的前端以為自己在 Claude 裡 ---- */
  async function ask(input, o = {}) {
    const id = 'j' + ++seq, stop = () => B.stop(id);
    const prompt = typeof input === 'string' ? input : input.map(m => m.content).join('\n\n');
    const images = await Promise.all([].concat(o.images || []).map(async b => ({ type: b.type || 'image/jpeg', data: new Uint8Array(await b.arrayBuffer()) })));
    if (o.signal?.aborted) throw { code: 'cancelled' };
    o.signal?.addEventListener('abort', stop, { once: true });
    try {
      const r = await B.run({ id, prompt, images }, text => o.onText?.({ text, delta: '' }));
      B.view().then(v => { V = v; });
      if (!r.ok) throw { code: r.code, message: r.message };
      return { text: r.text, truncated: r.truncated };
    } finally { o.signal?.removeEventListener('abort', stop); }
  }
  ask.limits = async () => ({ maxPromptBytes: 262144, images: { maxCount: 1, mediaTypes: ['image/jpeg'] } });
  ask.json = async (input, o) => {
    const { text } = await ask(input, o), a = text.search(/[[{]/), z = Math.max(text.lastIndexOf(']'), text.lastIndexOf('}'));
    try { return JSON.parse(text.slice(a, z + 1)); } catch { throw { code: 'invalid_json', text }; }
  };
  const downloads = { async save(f) { const r = await B.save(f); if (!r.ok) throw { code: r.code }; ctx?.toast($t('已存到 ') + r.path, null, null, 6000); } };
  window.claude = { use: async n => ({ sample: ask, downloads })[n] ?? null };

  /* ---- 說明文字 ---- */
  const cur = () => V?.engines[V.engine], mod = e => e.models.find(m => m.id === e.model) || { id: e.model, name: e.model };
  const usd = v => 'US$' + (v < 0.1 ? v.toFixed(3) : v < 10 ? v.toFixed(2) : v.toFixed(0));
  const cost = (m, pages) => pages * (V.page.in * m.in + V.page.out * m.out) / 1e6;
  const either = o => $t.either(o), extra = c => Object.values(V?.engines || {}).map(e => either(e.ui?.errors?.[c])).find(Boolean); // 外掛引擎可以自帶說明文字
  const TEXT = () => ({
    no_key: $t('還沒有設定翻譯引擎。照下面的步驟做，大約兩分鐘。'), lost_key: $t('這台電腦讀不到之前存的金鑰，請重新貼上一次。'), bad_key: $t('金鑰無效或已停用，請檢查有沒有複製完整，或重新建立一把。'),
    no_vault: $t('這台電腦的加密保管功能無法使用，為了安全沒有存下金鑰。'),
    no_credit: $t('Claude API 的點數用完了，請到 Console 儲值，或在翻譯設定換成 Gemini。'), forbidden: $t('這把金鑰沒有使用這個服務的權限，請換一把。'), region: $t('你所在的地區目前不能使用這項服務，請換另一個引擎。'),
    bad_model: $t('這個型號已經不能用了，請在下面換一個。'), rate_limited: $t('請求太頻繁，等一分鐘再按翻譯。已完成的部分都保留著。'),
    daily_limit: $t('Gemini 今天的免費額度用完了，台灣時間下午三、四點會重置。急著用的話，可以在翻譯設定換成自己的 Claude 金鑰。'),
    busy: $t('翻譯服務暫時忙碌，過一會再按翻譯。已完成的部分都保留著。'), offline: $t('連不上翻譯服務，請檢查網路後再試。'),
    invalid: $t('翻譯服務不接受這次的請求。可以換一個型號再試。'), refused: $t('這一段被翻譯服務擋下來了，常見原因是內容和已出版的文字太像。可以在翻譯設定換另一個引擎試試。'), images_unavailable: '',
  });
  const say = c => TEXT()[c] ?? extra(c);
  const FIX = ['no_key', 'lost_key', 'bad_key', 'no_credit', 'bad_model', 'forbidden', 'region'];
  window.Desk = {
    get version() { return V?.version; },
    quota: () => ({ gemini: $t('你的 Gemini 額度'), claude: $t('你的 Claude API 點數') })[V?.engine] || either(cur()?.ui?.quota) || $t('你的翻譯額度'),
    current: () => { const e = cur(); return !e ? '' : e.ready ? $t`目前使用 ${e.name === either(mod(e).name) ? '' : e.name + $t('，')}${either(mod(e).name)}` : $t('還沒設定，從這裡開始'); },
    estimate: pages => { const e = cur(), m = e && mod(e); return m?.in ? $t`，粗估約 ${usd(cost(m, pages))}${m.free ? $t('（免費額度內不用錢）') : ''}` : ''; },
    error: e => say(e?.code) || null,
    handle(e) { if (!FIX.includes(e?.code) && !extra(e?.code)) return false; note = say(e.code); settings(V.engine); return true; },
    settings: () => { note = ''; settings(); },
    attach(c) {
      ctx = c;
      B.onPdf(m => c.addFile(new File([m.data], m.name, { type: 'application/pdf' })));
      $t.on(() => { if (!root.hidden) { note = ''; draw(); } });
      ready.then(() => { if (!Object.values(V.engines).some(e => e.ready)) setTimeout(() => c.toast($t('先設定翻譯引擎，就能翻譯自己的 PDF。'), $t('去設定'), () => window.Desk.settings(), 15000), 1200); });
    },
  };

  /* ---- 翻譯設定 ---- */
  const root = document.createElement('section'); root.id = 'desk'; root.hidden = true; document.body.append(root);
  const close = () => { root.hidden = true; };
  addEventListener('keydown', e => { if (root.hidden) return; if (e.key === 'Escape') { e.stopImmediatePropagation(); close(); } else if (!e.target.closest('input,select')) e.stopImmediatePropagation(); }, true);
  async function settings(id) { V = await B.view(); tab = id || V.engine; draw(); root.hidden = false; root.scrollTop = 0; }

  const ABOUT = () => ({ gemini: $t('有免費額度，先從這裡開始'), claude: $t('用自己的 API 金鑰，按用量付費') });
  function guide(id, h, go) {
    const L = V.engines[id].links, btn = (t, k) => h('button', { class: 'lnk', onclick: () => B.open(L[k]) }, t);
    if (id === 'gemini') return [
      [$t('開啟 Google AI Studio，用 Google 帳號登入並同意條款。'), btn($t('開啟 AI Studio'), 'key')],
      [$t('按「Create API key」建立金鑰，再按複製。第一次使用時，通常已經自動建好一把。')],
      [$t('回到這裡貼上，按「測試並儲存」。')],
    ];
    if (id === 'claude') return [
      [$t('到 Claude Console 登入或註冊。它和 claude.ai 的訂閱分開計費，有訂閱也要另外儲值。'), btn($t('開啟 Console'), 'key')],
      [$t('在 Billing 頁買點數。先買最低金額試用就好，買了不能退。'), btn($t('開啟儲值頁'), 'billing')],
      [$t('在 API keys 頁按「Create key」。金鑰以 sk-ant- 開頭，只會顯示一次，馬上複製。'), btn($t('開啟金鑰頁'), 'key')],
      [$t('回到這裡貼上，按「測試並儲存」。')],
    ];
    return (V.engines[id].ui?.steps || []).map(([t, b, k]) => [either(t), k ? btn(either(b), k) : null]);
  }
  function draw() {
    const { h, ico } = ctx, e = V.engines[tab], m = mod(e), used = Object.entries(V.usage).filter(([k]) => k.startsWith(tab + '/'));
    const card = id => { const x = V.engines[id]; return h('button', { class: 'eng', role: 'radio', 'aria-checked': tab === id, onclick: async () => { note = ''; tab = id; if (V.engines[id].ready) V = await B.pick({ engine: id }); draw(); } },
      h('b', {}, x.name), h('span', {}, ABOUT()[id] || either(x.ui?.about)), h('small', { class: x.ready ? 'ok' : '' }, V.engine === id && x.ready ? $t('使用中') : x.ready ? $t('已設定') : $t('尚未設定'))); };
    const msg = h('p', { class: 'say2', role: 'status', hidden: !note }, note);
    const input = h('input', { id: 'desk-key', class: 'field', type: 'password', autocomplete: 'off', spellcheck: false, placeholder: tab === 'claude' ? $t('貼上 sk-ant- 開頭的金鑰') : $t('貼上 Gemini API 金鑰'), 'aria-label': $t(e.keyName) });
    const save = async () => {
      if (!input.value.trim()) { input.focus(); return; }
      btn.disabled = true; btn.textContent = $t('測試中…'); const r = await B.key({ engine: tab, key: input.value }); input.value = '';
      if (r.ok) { V = r.view; note = ''; draw(); ctx.toast($t`${e.name} 已連線，可以開始翻譯了。`); } else { btn.disabled = false; btn.textContent = $t('測試並儲存'); msg.hidden = false; msg.textContent = say(r.code) || say('offline'); }
    };
    input.addEventListener('keydown', x => { if (x.key === 'Enter') save(); });
    const btn = h('button', { class: 'go', onclick: save }, $t('測試並儲存'));
    const steps = h('ol', { class: 'steps' }, guide(tab, h).map(([t, b]) => h('li', {}, h('span', {}, t), b || null)));
    const connected = e.keyless
      ? h('div', { class: 'conn' }, h('p', {}, h('b', {}, $t('已連線')), h('span', {}, either(e.ui?.connected))))
      : h('div', { class: 'conn' }, h('p', {}, h('b', {}, $t('已連線')), h('span', {}, $t`金鑰結尾 ${e.key}，加密存在這台電腦。`)), h('button', { class: 'btn', onclick: async () => { const r = await B.key({ engine: tab, key: '' }); V = r.view; draw(); } }, $t('移除')));
    const table = e.models.some(x => x.in) ? h('table', { class: 'cost' },
      h('thead', {}, h('tr', {}, [$t('型號'), $t('1 頁'), $t('15 頁論文'), $t('300 頁的書')].map(t => h('th', {}, t)))),
      h('tbody', {}, e.models.map(x => h('tr', { class: x.id === e.model ? 'now' : '' }, h('td', {}, either(x.name)), [1, 15, 300].map(n => h('td', {}, usd(cost(x, n)))))))) : null;
    const sum = used.reduce((a, [k, u]) => { const x = e.models.find(y => tab + '/' + y.id === k); return { in: a.in + u.in, out: a.out + u.out, usd: a.usd + (x?.in ? (u.in * x.in + u.out * x.out) / 1e6 : 0) }; }, { in: 0, out: 0, usd: 0 });
    const pick = h('select', { id: 'desk-model', class: 'field', 'aria-label': $t('型號'), onchange: async x => { let v = x.target.value; V = await B.pick({ engine: e.ready ? tab : undefined, model: v }); draw(); } }, e.models.map(x => h('option', { value: x.id }, either(x.name))), e.models.some(x => x.id === e.model) ? null : h('option', { value: e.model }, e.model));
    pick.value = e.model; if (!e.ready) pick.disabled = true;
    root.setAttribute('aria-label', $t('翻譯設定')); root.replaceChildren(h('div', { class: 'lib' },
      h('header', {}, h('h2', {}, $t('翻譯設定')), h('button', { class: 'ic', title: $t('關閉'), 'aria-label': $t('關閉翻譯設定'), onclick: close }, document.querySelector('#b-close svg').cloneNode(true))),
      h('div', { class: 'engs', role: 'radiogroup', 'aria-label': $t('翻譯引擎') }, Object.keys(V.engines).map(card)),
      h('div', { class: 'two' },
        h('section', {}, h('h3', {}, e.ready ? $t('連線') : e.keyless ? $t`設定 ${e.name}` : $t`取得 ${$t(e.keyName)}`), msg, e.ready ? connected : steps,
          e.keyless ? (e.ready ? null : h('div', { class: 'row' }, h('button', { class: 'go', onclick: async () => { V = await B.view(); if (V.engines[tab].ready) V = await B.pick({ engine: tab }); note = V.engines[tab].ready ? '' : either(e.ui?.missing); draw(); } }, $t('重新偵測')))) : h('div', { class: 'row keyrow' }, input, btn),
          e.ready ? h('label', { class: 'pickm' }, h('span', {}, $t('型號')), pick) : null,
          tab === 'gemini' ? [h('p', { class: 'hint' }, $t('免費額度送出的內容，Google 可能會拿去改進產品。未發表的論文或機密文件，請改用付費額度或自己的 Claude 金鑰。')), h('button', { class: 'lnk', onclick: () => { note = ''; tab = 'claude'; draw(); } }, $t('改用自己的 Claude 金鑰'))] : null,
          tab === 'claude' ? h('p', { class: 'hint' }, $t('金鑰等於付款權限，不要傳給別人或放上網。建議在 Console 設定每月花費上限。')) : null),
        h('section', {}, h('h3', {}, $t('大概要花多少')), 
          tab === 'gemini' ? h('p', { class: 'hint' }, $t('沒有開通付費的專案不會扣錢，用完當天或每分鐘的免費額度就會先停下來。下表是開通付費之後的價格。')) : null,
          e.ui?.cost ? h('p', { class: 'hint' }, either(e.ui.cost)) : null,
          table, table ? h('p', { class: 'hint' }, $t`粗估。以密集的雙欄論文計算，一頁約 ${V.page.in.toLocaleString($t.locale)} 個輸入、${V.page.out.toLocaleString($t.locale)} 個輸出 token；字少的書會更低，模型思考較久時會更高。價格查於 ${$t(V.priceDate)}，以官網為準。${e.models.filter(x => x.later && new Date(x.later.from) > new Date()).map(x => $t`${x.name} 的付費價從 ${x.later.from.replace(/-/g, '/')} 起，輸入調為 ${usd(x.later.in)}、輸出 ${usd(x.later.out)}（每百萬 token）。`).join('')}`) : null,
          h('p', { class: 'spent' }, h('b', {}, $t('這個月實際用量')), h('span', {}, sum.in + sum.out ? $t`輸入 ${sum.in.toLocaleString($t.locale)}、輸出 ${sum.out.toLocaleString($t.locale)} token${sum.usd ? $t`，依牌價約 ${usd(sum.usd)}` : ''}` : $t('還沒有翻譯'))),
          h('div', { class: 'row links' }, e.links.price ? h('button', { class: 'lnk', onclick: () => B.open(e.links.price) }, $t('官方價格')) : null, e.links.limits ? h('button', { class: 'lnk', onclick: () => B.open(e.links.limits) }, $t('查看我的額度')) : null, e.links.billing ? h('button', { class: 'lnk', onclick: () => B.open(e.links.billing) }, $t('查看帳單')) : null))),
      h('p', { class: 'where' }, $t`翻譯時只會把該頁的文字送到你選的服務，PDF 原檔、筆記和標籤都留在這台電腦。版本 ${V.version}`)));
    root.querySelectorAll('.null').forEach(x => x.remove());
  }
})();
