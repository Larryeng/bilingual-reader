/* PDF 文字擷取：文字項目 → 行 → 欄 → 段落 → 句子，並保留每個字在頁面上的位置。
   座標一律是「頁面單位、左上角為原點」，y 是基線。 */
(function () {
  const ctx = document.createElement('canvas').getContext('2d');
  ctx.font = '40px "Times New Roman", Times, serif';
  const measure = s => ctx.measureText(s).width;

  const LIG = { '\uFB00': 'ff', '\uFB01': 'fi', '\uFB02': 'fl', '\uFB03': 'ffi', '\uFB04': 'ffl', '\uFB05': 'st', '\uFB06': 'st' };
  const COMB = { '¨': '\u0308', '´': '\u0301', 'ˆ': '\u0302', '˜': '\u0303', '¸': '\u0327', 'ˇ': '\u030C' };
  const clean = s => s.replace(/[\uFB00-\uFB06]/g, c => LIG[c]).replace(/([¨´ˆ˜¸ˇ])\s?([A-Za-zı])/g, (_, a, c) => ((c === 'ı' ? 'i' : c) + COMB[a]).normalize('NFC')).replace(/[\u00A0\u2000-\u200A\u202F\t\r\n]/g, ' ').replace(/[\u200B-\u200D\uFEFF\u0000-\u0008]/g, '');
  const median = a => { if (!a.length) return 0; const b = [...a].sort((x, y) => x - y); return b[b.length >> 1]; };

  const TERMINAL = /[.!?:;。][”"’')\]]*\s*$/;
  const BULLET = /^([•◦▪‣●○∙·–—*-]|\(?\d{1,2}[.)]|\([a-z]\)|\[\d{1,3}\]|\[[A-Za-z+]{2,12}\d{2}[a-z]?\])(\s|$)/;
  const CAPTION = /^(Figure|Fig\.|FIGURE|FIG\.|Table|TABLE|Algorithm|Listing|Exhibit|Box|Plate)\s*[A-Z]?\d+([.\-]\d+)*\s*[.:|–—]?/;
  const KEEP_HYPHEN = new Set('well self high low real long short two three four five six seven eight nine ten half fine state end cross large small open time data hand single human machine so-called one full part first second third left right top bottom deep context domain task language problem decision goal model user computer content rule energy cost'.split(' '));

  /* ---------- 項目 → 行段 ---------- */
  function toSegments(items) {
    const segs = [];
    let cur = null;
    const end = s => s.x1;
    for (const it of items) {
      if (!it.s.trim()) continue;
      const h = it.h;
      if (cur) {
        const H = Math.max(cur.h, h), dy = Math.abs(it.y - cur.y), gap = it.x - end(cur);
        if (dy < 0.55 * H && gap > -0.9 * H && gap < 1.1 * H && Math.min(cur.h, h) > 0.4 * H) { add(cur, it); continue; }
      }
      cur = { parts: [], x0: it.x, x1: it.x, y: it.y, h, wmax: 0 };
      segs.push(cur);
      add(cur, it);
    }
    // 內容順序被打散時，把同一基線上相鄰的片段接回來
    segs.sort((a, b) => a.y - b.y || a.x0 - b.x0);
    for (let i = 0; i < segs.length; i++) {
      const a = segs[i];
      if (!a) continue;
      for (let j = i + 1; j < segs.length; j++) {
        const b = segs[j];
        if (!b) continue;
        if (b.y - a.y > 0.6 * Math.max(a.h, b.h)) break;
        const H = Math.max(a.h, b.h), tol = Math.min(a.h, b.h) < 0.8 * H ? 0.55 : 0.25;
        if (Math.abs(a.y - b.y) > tol * H) continue;
        const [l, r] = a.x0 <= b.x0 ? [a, b] : [b, a];
        const gap = r.x0 - l.x1;
        if (gap > -0.5 * H && gap < 1.1 * H) {
          const main = a.wmax >= b.wmax ? a : b;
          a.parts = l.parts.concat(r.parts);
          a.y = main.y; a.h = main.h; a.wmax = main.wmax;
          a.x0 = l.x0; a.x1 = Math.max(l.x1, r.x1);
          segs[j] = null; j = i;
        }
      }
    }
    return segs.filter(Boolean).map(finish);
  }
  function add(seg, it) {
    seg.parts.push(it);
    if (it.w > seg.wmax) { seg.wmax = it.w; seg.y = it.y; seg.h = it.h; }
    seg.x0 = Math.min(seg.x0, it.x);
    seg.x1 = Math.max(seg.x1, it.x + it.w);
  }
  function finish(seg) {
    let t = '', bold = 0, n = 0;
    const parts = [];
    let px = null;
    for (const it of seg.parts) {
      let s = clean(it.s);
      const acc = t[t.length - 1], last = parts[parts.length - 1];
      if (COMB[acc] && last && last.s.endsWith(acc) && /^[A-Za-zı]/.test(s)) { // TeX 把重音拆成獨立字元
        t = t.slice(0, -1); last.s = last.s.slice(0, -1);
        s = ((s[0] === 'ı' ? 'i' : s[0]) + COMB[acc]).normalize('NFC') + s.slice(1);
      }
      if (px !== null && it.x - px > 0.13 * seg.h && !/\s$/.test(t) && !/^\s/.test(s)) t += ' ';
      parts.push({ a: t.length, s, x: it.x, w: it.w });
      t += s;
      px = it.x + it.w;
      const k = s.replace(/\s/g, '').length;
      n += k; if (it.b) bold += k;
    }
    seg.parts = parts; seg.t = t; seg.bold = n > 0 && bold / n > 0.8;
    return seg;
  }

  /* ---------- 頁首頁尾 ---------- */
  const norm = t => t.replace(/\d+/g, '#').replace(/\s+/g, ' ').trim().toLowerCase();
  function marginKeys(segs, H) {
    const s = new Set();
    for (const g of segs) if (g.y < H * 0.095 || g.y > H * 0.915) s.add(norm(g.t));
    return s;
  }
  function dropFurniture(segs, H, neighbours) {
    return segs.filter(g => {
      if (!(g.y < H * 0.095 || g.y > H * 0.915)) return true;
      const k = norm(g.t);
      if (/^[-–—\s]*(#|[ivxlc]+)[-–—\s]*$/.test(k)) return false;
      return !neighbours.some(n => n.has(k));
    });
  }

  /* ---------- 欄位 ---------- */
  function bodySize(segs) {
    const w = {};
    for (const g of segs) { const k = Math.round(g.h * 2) / 2; w[k] = (w[k] || 0) + g.t.length; }
    return +Object.entries(w).sort((a, b) => b[1] - a[1])[0]?.[0] || 10;
  }
  function findGutter(segs, W, body) {
    const L = segs.filter(g => g.h > body * 0.72 && g.h < body * 1.3 && g.t.length > 3);
    if (L.length < 14) return null;
    let best = null, run = [];
    const cands = [];
    for (let x = W * 0.3; x <= W * 0.7; x += 2) {
      let l = 0, r = 0, c = 0, lw = 0, rw = 0;
      for (const g of L) {
        if (g.x1 <= x + 1) { l++; lw += g.x1 - g.x0; }
        else if (g.x0 >= x - 1) { r++; rw += g.x1 - g.x0; }
        else c++;
      }
      if (l >= 6 && r >= 6 && c <= 0.45 * L.length && lw / l > W * 0.16 && rw / r > W * 0.16) cands.push({ x, c });
    }
    if (!cands.length) return null;
    const min = Math.min(...cands.map(c => c.c));
    for (const c of cands) {
      if (c.c !== min) continue;
      if (run.length && c.x - run[run.length - 1] > 2.1) { if (!best || run.length > best.length) best = run; run = []; }
      run.push(c.x);
    }
    if (!best || run.length > best.length) best = run;
    return best[best.length >> 1];
  }
  function toRuns(segs, W, body) {
    const g = findGutter(segs, W, body);
    const sorted = [...segs].sort((a, b) => a.y - b.y || a.x0 - b.x0);
    if (g === null) return [{ segs: sorted }];
    const runs = [];
    let left = [], right = [], full = [];
    const flushCols = () => { if (left.length) runs.push({ segs: left }); if (right.length) runs.push({ segs: right }); left = []; right = []; };
    const flushFull = () => { if (full.length) runs.push({ segs: full }); full = []; };
    for (const s of sorted) {
      if (s.x0 < g - 3 && s.x1 > g + 3) { flushCols(); full.push(s); }
      else { flushFull(); (s.x1 <= g + 3 ? left : right).push(s); }
    }
    flushFull(); flushCols();
    return runs;
  }

  /* ---------- 行 → 段落 ---------- */
  function toParagraphs(run, body, words) {
    // 同一基線的「編號 + 文字」接起來
    const lines = [];
    for (const s of run.segs) {
      const p = lines[lines.length - 1];
      if (p && Math.abs(p.y - s.y) < 0.4 * s.h && s.x0 > p.x1 && s.x0 - p.x1 < 3.2 * s.h &&
          /^([•◦▪‣●○∙·–—*-]|\(?[0-9A-Z]{1,2}(\.\d+)*[.)]?|\([a-z]\)|\[\d{1,3}\])$/.test(p.t.trim())) {
        const off = p.t.length + 1;
        p.t = p.t + ' ' + s.t;
        p.parts = p.parts.concat(s.parts.map(q => ({ ...q, a: q.a + off })));
        p.x1 = s.x1; p.h = s.h; p.bold = p.bold && s.bold || s.bold; p.marker = true;
        continue;
      }
      lines.push({ ...s });
    }
    if (!lines.length) return [];
    const bodyLines = lines.filter(l => Math.abs(l.h - body) < 0.12 * body && l.t.length > 12);
    const ref = bodyLines.length > 2 ? bodyLines : lines;
    const right = [...ref].map(l => l.x1).sort((a, b) => a - b)[Math.floor(ref.length * 0.9)];
    const left = [...ref].map(l => l.x0).sort((a, b) => a - b)[Math.floor(ref.length * 0.2)];
    const ratios = [];
    for (let i = 1; i < lines.length; i++) {
      const d = (lines[i].y - lines[i - 1].y) / lines[i].h;
      if (d > 0.8 && d < 2.4 && Math.abs(lines[i].h - lines[i - 1].h) < 0.1 * lines[i].h) ratios.push(d);
    }
    const lead = Math.min(median(ratios) || 1.2, 2.1);
    const paras = [];
    let P = null;
    for (const l of lines) {
      const prev = P && P.lines[P.lines.length - 1];
      if (!prev || breaks(P, prev, l)) { P = { lines: [l] }; paras.push(P); } else P.lines.push(l);
    }
    function breaks(P, a, b) {
      const h = Math.max(a.h, b.h), dy = b.y - a.y;
      if (dy < 0.5 * h) return true;                                   // 表格同列
      if (Math.abs(a.h - b.h) > 0.13 * h) return true;                 // 字級改變
      if (dy > (lead * 1.32 + 0.12) * h) return true;                  // 段距
      if (a.bold !== b.bold && (a.bold ? a.t.length < 90 : b.t.length < 90) && !/-\s*$/.test(a.t)) {
        if (a.bold && P.lines.every(l => l.bold)) return true;
        if (b.bold && TERMINAL.test(a.t)) return true;
      }
      if (CAPTION.test(b.t) && TERMINAL.test(a.t)) return true;
      const first = P.lines[0], hang = P.lines.length > 1 && P.lines[1].x0 > first.x0 + 0.7 * h;
      if (BULLET.test(b.t) && (TERMINAL.test(a.t) || BULLET.test(first.t)) && b.x0 < a.x0 + 0.5 * h + (hang ? 0 : 3 * h)) return true;
      if (BULLET.test(first.t) || first.marker) {                       // 條列與文獻的懸掛縮排
        if (b.x0 > first.x0 + 0.5 * h) return false;
      }
      if (hang && b.x0 < P.lines[1].x0 - 0.7 * h && b.x0 < first.x0 + 0.5 * h) return true;
      const word = b.t.split(' ')[0], ww = (b.x1 - b.x0) * (word.length / Math.max(b.t.length, 1));
      const roomy = a.x1 + ww + 0.6 * h < right;
      const indent = b.x0 - a.x0;
      if (indent > 0.7 * h && indent < 5 * h && b.x0 > left + 0.7 * h && (TERMINAL.test(a.t) || roomy)) return true;
      if (roomy && TERMINAL.test(a.t) && /^["“‘(\[]?[A-Z0-9]/.test(b.t.trim())) return true;
      return false;
    }
    return paras.map(p => compose(p.lines, words));
  }

  const HYPHEN = /([\p{Script=Latin}\p{Script=Cyrillic}]+)[-\u2010]$/u; // 行尾斷字
  function compose(lines, words) {
    let t = '';
    const out = [];
    for (const l of lines) {
      let lead = l.t.length - l.t.trimStart().length;
      const body = l.t.trim();
      if (t) {
        if (HYPHEN.test(t) && /^[\p{Script=Latin}\p{Script=Cyrillic}]/u.test(body)) {
          const lw = HYPHEN.exec(t)[1].toLowerCase(), rw = /^\p{L}+/u.exec(body)[0].toLowerCase();
          if (words.has(lw + rw)) t = t.slice(0, -1);
          else if (/^\p{Ll}/u.test(body) && !words.has(lw + '-' + rw) && !KEEP_HYPHEN.has(lw) &&
                   !(lw.length > 3 && rw.length > 3 && words.has(lw) && words.has(rw))) t = t.slice(0, -1);
        } else if (/\u00AD$/.test(t)) t = t.slice(0, -1);
        else if (!/[—–\/]$/.test(t)) t += ' ';
      }
      const base = t.length - lead;
      out.push({ a: t.length, b: t.length + body.length, x0: l.x0, x1: l.x1, y: l.y, h: l.h, parts: l.parts.map(p => ({ a: p.a + base, s: p.s, x: p.x, w: p.w })) });
      t += body;
    }
    // 收斂連續空白時要同步位置，因此只在沒有連續空白時才走捷徑
    if (/\s{2,}/.test(t)) {
      const map = []; let r = '', k = 0;
      for (let i = 0; i < t.length; i++) { map[i] = k; if (t[i] === ' ' && t[i - 1] === ' ') continue; r += t[i]; k++; }
      map[t.length] = k;
      const m = i => map[Math.max(0, Math.min(t.length, i))];
      for (const l of out) { l.a = m(l.a); l.b = m(l.b); for (const p of l.parts) p.a = m(p.a); }
      t = r;
    }
    return { text: t, lines: out, h: lines[0].h, bold: lines.every(l => l.bold), y: lines[0].y };
  }

  /* ---------- 段落種類 ---------- */
  const LETTER = /[\p{Script=Latin}\p{Script=Cyrillic}]/gu, WORDS = /[\p{Script=Latin}\p{Script=Cyrillic}]{2,}/gu;
  function classify(p, body) {
    const t = p.text.trim(), letters = (t.match(LETTER) || []).length, wordsN = (t.match(WORDS) || []).length;
    const alpha = letters / Math.max(t.replace(/\s/g, '').length, 1);
    if (CAPTION.test(t) && wordsN > 1 && !/^\S+\s*[A-Z]?\d+([.\-]\d+)*(\([a-z]\))?,?\s+[a-z]{2,}/.test(t)) return 'caption';
    if (wordsN < 1 || alpha < 0.45) return 'frag';
    if ((t.match(/[{};=<>()[\]|+*]/g) || []).length > 0.09 * t.length && /[;{}=]/.test(t)) return 'frag';
    if (p.lines.length > 1 && !TERMINAL.test(t) && t.length / p.lines.length < 15) return 'frag';
    const bigger = p.h > body * 1.1;
    const numbered = /^(\d{1,2}(\.\d{1,2})*\.?|[IVX]{1,4}\.|[A-Z]\.|Chapter \d+|Appendix)\s+[A-Z]/.test(t);
    if (p.lines.length <= 3 && t.length < 160 && !/[,;]$/.test(t)) {
      if (bigger && p.h > body * 1.1 && wordsN < 26) return 'heading';
      if ((p.bold || numbered) && wordsN < 16 && !/[a-z]{3,}\.$/.test(t)) return 'heading';
      if (/^(abstract|introduction|conclusions?|references|acknowledge?ments?|summary|discussion|related work|results|methods?)$/i.test(t)) return 'heading';
    }
    if (/^\[\d{1,3}\]\s/.test(t) || /^\[[A-Za-z+]{2,12}\d{2}[a-z]?\]\s/.test(t)) return 'ref';
    if (p.h < body * 0.92 && p.lines.length >= 1 && /^(\d{1,2}|[*†‡§∗])\s*[A-Z“"h]/.test(t) && wordsN > 2) return 'note';
    if ((wordsN < 4 && !TERMINAL.test(t)) || (/\S@\S/.test(t) && !/[.!?]$/.test(t))) return 'frag';
    return 'body';
  }

  /* ---------- 斷句 ---------- */
  const ABBR = /(?:^|[\s(\[“"])(?:e\.g|i\.e|cf|vs|al|etc|Fig|Figs|Eq|Eqs|Sec|Secs|Ch|Chap|Ref|Refs|Tab|No|Nos|Vol|vol|pp|p|ed|eds|Ed|Eds|Dr|Mr|Mrs|Ms|Prof|St|Jr|Sr|Inc|Ltd|Co|Corp|Univ|Dept|approx|resp|viz|ca|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec|U\.S|U\.K|E\.U|Ph\.D|M\.D|a\.m|p\.m|w\.r\.t|a\.k\.a|[A-Z])\.$/;
  function sentences(t) {
    const out = [], re = /[.!?…][”"’'»)\]]*(?:\s*[\[(]\d[\d,\s–-]*[\])])?\s+/g;
    let a = 0, m;
    while ((m = re.exec(t))) {
      const e = m.index + m[0].length, before = t.slice(a, m.index + 1), next = t.slice(e, e + 2);
      if (!next) break;
      if (!/^["“‘'(\[]?[\p{Lu}0-9“"‘(\[«„¿¡α-ω]/u.test(next)) continue;
      if (t[m.index] === '.') {
        const variable = /[a-z,=] [A-Z]\.$/.test(before) && /^(The|We|This|It|In|For|Our|An?|These|Those|However|If|When|As|To|Then|Thus|Hence|But|And|They|Here|Each|Note|Since|Such|There|Let)\b/.test(t.slice(e, e + 12));
        if (!variable && ABBR.test(before)) {
          if (!/(?:etc|al)\.$/.test(before) || !/^["“(]?[A-Z]/.test(next) || /al\.$/.test(before)) continue;
        }
        if (/^\s*(?:\d+(\.\d+)*|[A-Z])\.$/.test(before)) continue;
        if (/^\s*(Figure|Fig\.|Table|Algorithm|Listing|FIGURE|TABLE)\s*[A-Z]?\d+([.\-]\d+)*\.$/.test(before)) continue;
      }
      if (before.trim().length < 2) continue;
      const end = m.index + m[0].trimEnd().length;
      out.push([a, end]); a = e;
    }
    if (t.slice(a).trim()) out.push([a, t.trimEnd().length]);
    return out;
  }
  // 太長的句子在分號處切開，避免一次標示整段
  function splitLong(t, list) {
    const out = [];
    for (const [a, b] of list) {
      if (b - a < 420) { out.push([a, b]); continue; }
      let s = a; const re = /;\s+/g; re.lastIndex = a; let m;
      while ((m = re.exec(t)) && m.index < b) if (m.index - s > 120 && b - m.index > 80) { out.push([s, m.index + 1]); s = m.index + m[0].length; }
      out.push([s, b]);
    }
    return out;
  }

  const hash = s => { let a = 0x811c9dc5, b = 5381; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b, 33) ^ c; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };

  function build(raw, W, H, neighbours) {
    const segs = dropFurniture(raw, H, neighbours).filter(g => /[\p{Script=Latin}\p{Script=Cyrillic}0-9\u0370-\u03FF]/u.test(g.t) || g.t.trim().length > 1);
    if (!segs.length) return [];
    const body = bodySize(segs), words = new Set();
    for (const s of segs) for (const w of s.t.toLowerCase().replace(/^\S+/, '').replace(/[\p{L}-]+-$/u, '').match(/\p{L}+(?:-\p{L}+)*/gu) || []) words.add(w);
    const paras = [];
    for (const run of toRuns(segs, W, body)) paras.push(...toParagraphs(run, body, words));
    for (const p of paras) p.kind = classify(p, body);
    // 圖裡的粗體小字不是標題：沒有編號、後面也不接內文的，視為碎片
    for (let i = paras.length - 1; i >= 0; i--) {
      const p = paras[i];
      if (p.kind !== 'heading' || p.h > body * 1.1 || /^(\d|[IVX]+\.|[A-Z]\.|Chapter|Appendix|abstract|references|introduction|conclusion|acknowl)/i.test(p.text)) continue;
      const q = paras[i + 1];
      if (!q || q.kind === 'frag' || q.kind === 'caption' || (q.kind === 'body' && !TERMINAL.test(q.text) && q.text.length < 60)) p.kind = 'frag';
    }
    // 被字型變化切斷的圖說
    for (let i = 0; i + 1 < paras.length; i++) {
      const p = paras[i], q = paras[i + 1], l = p.lines[p.lines.length - 1];
      if (p.kind === 'caption' && !TERMINAL.test(p.text) && q.kind === 'body' && /^[a-z(]/.test(q.text) && q.y > l.y && q.y - l.y < 1.8 * l.h) { join(p, q); paras.splice(i + 1, 1); }
    }
    // 參考文獻標題之後都算文獻
    const ri = paras.findIndex(p => /^(\d+\.?\s*)?(references|bibliography|works cited)$/i.test(p.text.trim()));
    if (ri >= 0) for (let i = ri + 1; i < paras.length; i++) {
      if (paras[i].kind === 'heading' && paras[i].h > body) break;
      if (paras[i].kind === 'body') paras[i].kind = 'ref';
    }
    // 跨欄、被圖表或註腳打斷的句子接回來
    for (let i = 0; i < paras.length; i++) {
      const p = paras[i];
      if (p.kind !== 'body' || TERMINAL.test(p.text)) continue;
      let j = i + 1;
      while (j < paras.length && j - i < 80 && (['caption', 'frag', 'note'].includes(paras[j].kind) || paras[j].h < body * 0.93)) j++;
      const q = paras[j];
      if (q && q.kind === 'body' && /^[a-z(,]/.test(q.text) && Math.abs(q.h - p.h) < 0.1 * p.h) {
        join(p, q);
        paras.splice(j, 1); i--;
      }
    }
    const main = paras.filter(p => p.kind !== 'note'), notes = paras.filter(p => p.kind === 'note');
    return finishParas(main.concat(notes));
  }
  function join(p, q) {
    const t = /[A-Za-z]-$/.test(p.text) ? p.text.slice(0, -1) : p.text + ' ', off = t.length;
    p.text = t + q.text;
    p.lines = p.lines.concat(q.lines.map(l => ({ ...l, a: l.a + off, b: l.b + off, parts: l.parts.map(x => ({ ...x, a: x.a + off })) })));
  }
  function finishParas(paras) {
    return paras.map((p, i) => {
      const rs = p.kind === 'heading' ? [[0, p.text.length]] : splitLong(p.text, sentences(p.text));
      return { i, kind: p.kind, text: p.text, lines: p.lines || [], sents: rs.map(([a, b]) => ({ a, b, t: p.text.slice(a, b), h: hash(p.text.slice(a, b)) })) };
    });
  }

  /* ---------- 位置 ---------- */
  const frac = (s, k) => { if (k <= 0) return 0; if (k >= s.length) return 1; const m = measure(s); return m ? measure(s.slice(0, k)) / m : k / s.length; };
  function rects(p, a, b) { // 位置不會變，算過就記住
    const memo = p.memo || (p.memo = new Map()), key = a * 1048576 + b, hit = memo.get(key); if (hit) return hit;
    const out = []; memo.set(key, out);
    for (const l of p.lines) {
      if (l.b <= a || l.a >= b) continue;
      let x0 = Infinity, x1 = -Infinity;
      for (const q of l.parts) {
        const n = q.s.length, s = Math.max(a, q.a) - q.a, e = Math.min(b, q.a + n) - q.a;
        if (e <= s) continue;
        x0 = Math.min(x0, q.x + q.w * frac(q.s, s));
        x1 = Math.max(x1, q.x + q.w * frac(q.s, e));
      }
      if (x1 > x0) out.push({ x: x0, y: l.y - l.h * 0.86, w: x1 - x0, h: l.h * 1.16 });
    }
    return out;
  }
  function hit(paras, x, y) {
    for (const p of paras) for (const l of p.lines) {
      if (y < l.y - l.h * 1.0 || y > l.y + l.h * 0.36 || x < l.x0 - 2 || x > l.x1 + 2) continue;
      for (const q of l.parts) {
        if (x < q.x - 1.5 || x > q.x + q.w + 1.5) continue;
        let lo = 0, hi = q.s.length;
        const f = (x - q.x) / q.w;
        while (hi - lo > 1) { const m = (lo + hi) >> 1; if (frac(q.s, m) <= f) lo = m; else hi = m; }
        return { p, k: q.a + lo };
      }
    }
    return null;
  }

  // 拖曳選取用：離指標最近的字元邊界
  function near(paras, x, y) {
    let best = null;
    for (const p of paras) if (p.kind !== 'frag') for (const l of p.lines) {
      const dx = Math.max(l.x0 - x, 0, x - l.x1), dy = Math.max(l.y - l.h * 0.95 - y, 0, y - l.y - l.h * 0.3), d = dx + dy * 2.5;
      if (!best || d < best.d) best = { d, p, l };
    }
    if (!best) return null;
    const { p, l } = best; if (x <= l.x0) return { p, k: l.a }; if (x >= l.x1) return { p, k: l.b };
    let k = l.a;
    for (const q of l.parts) {
      if (x < q.x) break;
      const f = Math.min(1, (x - q.x) / q.w); let lo = 0, hi = q.s.length;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (frac(q.s, m) <= f) lo = m; else hi = m; }
      k = q.a + (f >= (frac(q.s, lo) + frac(q.s, hi)) / 2 ? hi : lo);
    }
    return { p, k: Math.max(l.a, Math.min(l.b, k)) };
  }

  window.Extract = { near, toSegments, marginKeys, build, finishParas, rects, hit, hash, sentences, clean };
})();
