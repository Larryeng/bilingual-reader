/* 儲存層：每筆資料先寫進這個瀏覽器（IndexedDB），能用雲端時再同步到使用者私有的空間。
   雲端路徑在 data/users/<自己>/ 之下，其他人（包含頁面擁有者）都讀不到。 */
(function () {
  const mem = new Map();
  let opening = null, remote = null, base = '', trouble = () => {};
  const open = () => opening ||= new Promise(res => {
    try {
      const r = indexedDB.open('bilingual-reader', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => res(r.result);
      r.onerror = r.onblocked = () => res(null);
    } catch { res(null); }
  });
  async function kv(mode, fn, fallback) {
    const d = await open();
    if (!d) return fallback();
    return new Promise(res => {
      try {
        const t = d.transaction('kv', mode), q = fn(t.objectStore('kv'));
        q.onsuccess = () => res(q.result);
        q.onerror = t.onabort = () => res(fallback());
      } catch { res(fallback()); }
    });
  }
  const local = {
    get: k => mem.has(k) ? Promise.resolve(mem.get(k)) : kv('readonly', s => s.get(k), () => undefined),
    set: (k, v) => { const big = k.startsWith('file/'); if (!big) mem.set(k, v); return kv('readwrite', s => s.put(v, k), () => { if (big) mem.set(k, v); }); },
    del: k => { mem.delete(k); return kv('readwrite', s => s.delete(k), () => {}); },
    async keys(prefix) {
      const a = await kv('readonly', s => s.getAllKeys(IDBKeyRange.bound(prefix, prefix + '\uffff')), () => []) || [];
      return [...new Set([...a, ...[...mem.keys()].filter(k => k.startsWith(prefix))])];
    },
  };

  /* 檔案與縮圖只放本機，不佔資料庫 */
  const file = { get: id => local.get('file/' + id), set: (id, b) => local.set('file/' + id, b), del: id => local.del('file/' + id) };
  const thumb = { get: id => local.get('thumb/' + id), set: (id, b) => local.set('thumb/' + id, b), del: id => local.del('thumb/' + id) };

  const pend = new Map(), busy = new Set(), chain = new Map();
  const ref = p => remote.doc(base + '/' + p);
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  function queue(path, op) {
    const was = pend.get(path);
    if (op.merge && was && !was.del) {
      if (was.set) op = { set: { ...was.set, t: { ...was.set.t, ...op.merge.t }, ...(op.merge.o ? { o: op.merge.o } : {}) } };
      else op = { merge: { ...was.merge, ...op.merge, t: { ...was.merge.t, ...op.merge.t } } };
    }
    pend.set(path, op); flush(path);
  }
  async function flush(path, again) {
    if (!remote || busy.has(path) || !pend.has(path)) return;
    const op = pend.get(path);
    pend.delete(path); busy.add(path);
    try {
      if (op.del) await ref(path).delete();
      else if (op.set) await ref(path).set(op.set);
      else try { await ref(path).update(op.merge); } catch (e) {
        if (e?.code !== 'invalid_argument') throw e;
        await ref(path).set((await local.get(path))?.d || op.merge);
      }
      const l = await local.get(path);
      if (op.del) { if (l?.gone) await local.del(path); }
      else if (l && !pend.has(path)) await local.set(path, { d: l.d });
    } catch (e) {
      const code = e?.code;
      if (!again && code === 'unavailable') { busy.delete(path); if (!pend.has(path)) pend.set(path, op); await sleep(800 + Math.random() * 900); return flush(path, true); }
      if (['invalid_argument', 'revoked', 'not_granted', 'capability_disabled'].includes(code)) remote = null;
      trouble(code);
    } finally { busy.delete(path); if (pend.has(path)) flush(path); }
  }

  async function confirmed(read) { // 快取的空結果不代表雲端真的沒有資料
    let s;
    for (let i = 0; i < 3; i++) { s = await read(); if (!s.metadata.fromCache) return [s, true]; await sleep(900); }
    return [s, false];
  }

  const Store = {
    file, thumb,
    get cloud() { return !!remote; },
    onTrouble(f) { trouble = f; },
    connect(db, uid) { if (db && uid) { remote = db; base = 'data/users/' + uid; } return !!remote; },
    async local(path) { const l = await local.get(path); return l && !l.gone ? l.d : null; },
    async get(path) {
      const l = await local.get(path);
      if (remote) try {
        const [s, sure] = await confirmed(() => ref(path).get());
        if (s.exists && !l?.dirty) { const d = JSON.parse(JSON.stringify(s.data())); await local.set(path, { d }); return d; }
        if (!s.exists && sure && l && !l.gone && !l.dirty) { await local.del(path); return null; }
        if (l?.dirty) queue(path, l.gone ? { del: 1 } : { set: l.d });
      } catch { /* 讀不到雲端就用本機的 */ }
      return l && !l.gone ? l.d : null;
    },
    async set(path, d) { d = JSON.parse(JSON.stringify(d)); await local.set(path, { d, dirty: 1 }); queue(path, { set: d }); },
    /* 翻譯：只送新增的句子，避免兩台裝置互相覆蓋 */
    merge(path, part) { // 同一頁的寫入排隊進行，兩批翻譯同時完成也不會互相蓋掉
      const step = async () => {
        const l = await local.get(path), d = l && !l.gone ? l.d : {};
        await local.set(path, { d: { ...d, ...part, t: { ...d.t, ...part.t } }, dirty: 1 });
        queue(path, { merge: part });
      };
      const p = (chain.get(path) || Promise.resolve()).then(step, step); chain.set(path, p);
      return p.finally(() => { if (chain.get(path) === p) chain.delete(path); });
    },
    async del(path) { if (remote) { await local.set(path, { gone: 1, dirty: 1 }); queue(path, { del: 1 }); } else await local.del(path); },
    async list(coll) {
      const out = new Map(), dirty = new Set(), pre = coll + '/';
      for (const k of await local.keys(pre)) {
        const id = k.slice(pre.length); if (id.includes('/')) continue;
        const l = await local.get(k); if (!l) continue;
        if (l.dirty) dirty.add(id);
        if (!l.gone) out.set(id, l.d);
      }
      if (remote) try {
        const [q, sure] = await confirmed(() => remote.collection(base + '/' + coll).get());
        const seen = new Set();
        for (const s of q.docs) { seen.add(s.id); if (dirty.has(s.id)) continue; const d = JSON.parse(JSON.stringify(s.data())); out.set(s.id, d); local.set(pre + s.id, { d }); }
        for (const id of [...out.keys()]) if (sure && !seen.has(id) && !dirty.has(id)) { out.delete(id); local.del(pre + id); }
        for (const id of dirty) { const l = await local.get(pre + id); if (l) queue(pre + id, l.gone ? { del: 1 } : { set: l.d }); }
      } catch { /* 同上 */ }
      return out;
    },
  };
  window.Store = Store;
})();
