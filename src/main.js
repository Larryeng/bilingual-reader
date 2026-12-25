'use strict';
const { app, BrowserWindow, ipcMain, protocol, net, shell, dialog, safeStorage, Menu } = require('electron');
const fs = require('node:fs'), path = require('node:path'), { pathToFileURL } = require('node:url');

const catalog = structuredClone(require('./catalog'));
const engines = { gemini: require('./engines/gemini'), claude: require('./engines/claude') };
let edition = 'public';
try { edition = require('../local/index.js')({ catalog, engines }); } catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw e; } // 選用：自己加的引擎可以放在 local/，不會進版控

app.setPath('userData', process.env.READER_DATA || path.join(app.getPath('appData'), edition === 'public' ? 'bilingual-reader' : 'bilingual-reader-' + edition));
if (process.platform === 'linux' && process.env.READER_PLAIN_KEYS) safeStorage.setUsePlainTextEncryption(true); // 只給自動測試用
if (!app.requestSingleInstanceLock()) app.quit();
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);

/* ---------- 設定：金鑰用作業系統的加密（Windows DPAPI）存，不寫明文，也不會傳回畫面 ---------- */
const file = () => path.join(app.getPath('userData'), 'settings.json');
let conf = null;
function load() {
  if (conf) return conf;
  try { conf = JSON.parse(fs.readFileSync(file(), 'utf8')); } catch { conf = {}; }
  conf = { engine: catalog.default || 'gemini', models: {}, keys: {}, usage: {}, ...conf };
  if (!catalog.engines[conf.engine]) conf.engine = 'gemini';
  return conf;
}
let saveT = null;
function save(now) {
  clearTimeout(saveT);
  const w = () => { fs.mkdirSync(path.dirname(file()), { recursive: true }); fs.writeFileSync(file() + '.tmp', JSON.stringify(conf, null, 1)); fs.renameSync(file() + '.tmp', file()); };
  if (now) w(); else saveT = setTimeout(w, 400);
}
function keyOf(id) { const k = load().keys[id]; if (!k) return ''; try { return safeStorage.decryptString(Buffer.from(k.enc, 'base64')); } catch { return ''; } }
const month = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };
function price(m, at = new Date()) { return m.later && at >= new Date(m.later.from) ? m.later : m; }
function view() {
  const c = load(), out = { edition, version: app.getVersion(), engine: c.engine, priceDate: catalog.priceDate, page: catalog.page, engines: {}, usage: c.usage[month()] || {}, month: month(), safe: safeStorage.isEncryptionAvailable() };
  for (const [id, e] of Object.entries(catalog.engines)) out.engines[id] = { ...e, models: e.models.map(m => ({ ...m, in: price(m).in, out: price(m).out })), model: c.models[id] || e.model, key: c.keys[id] ? c.keys[id].tail : '', ready: e.keyless ? !!engines[id].found?.() : !!c.keys[id] };
  return out;
}
function count(id, model, u) { // 記錄實際用量，設定頁會換算成花費
  const c = load(), m = c.usage[month()] ||= {}, k = id + '/' + model, x = m[k] ||= { in: 0, out: 0, calls: 0 };
  x.in += u.in; x.out += u.out; x.calls++; save();
}

/* ---------- 視窗 ---------- */
let win = null, pending = null;
const pdfArg = argv => argv.slice(1).find(a => /\.pdf$/i.test(a) && fs.existsSync(a));
async function sendPdf(p) { if (!p || !win) return; const b = await fs.promises.readFile(p).catch(() => null); if (b) win.webContents.send('open-pdf', { name: path.basename(p), data: b }); }
function create() {
  let b = {}; try { b = load().bounds || {}; } catch { /* 用預設大小 */ }
  win = new BrowserWindow({
    width: 1360, height: 880, minWidth: 420, minHeight: 560, ...b, backgroundColor: '#000000', show: false, title: app.getName(),
    titleBarStyle: 'hidden', titleBarOverlay: { color: '#00000000', symbolColor: '#c9c9d2', height: 34 },
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false },
  });
  if (b.max) win.maximize();
  win.once('ready-to-show', () => win.show());
  win.on('close', () => { load().bounds = { ...win.getNormalBounds(), max: win.isMaximized() }; save(true); });
  win.on('closed', () => { win = null; });
  win.webContents.setWindowOpenHandler(({ url }) => { open(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('app://reader/')) { e.preventDefault(); open(url); } });
  win.loadURL('app://reader/index.html');
}
const open = url => { if (/^https:\/\//.test(url)) shell.openExternal(url); };

const CSP = "default-src 'none'; script-src 'self'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob:; connect-src 'self' blob: data:; base-uri 'none'; form-action 'none'";
app.whenReady().then(() => {
  const root = path.join(__dirname, '..', 'app');
  protocol.handle('app', async req => {
    const u = new URL(req.url), p = path.normalize(path.join(root, decodeURIComponent(u.pathname)));
    if (u.host !== 'reader' || (p !== root && !p.startsWith(root + path.sep))) return new Response('', { status: 404 });
    const r = await net.fetch(pathToFileURL(p).toString()).catch(() => null); if (!r) return new Response('', { status: 404 });
    const hs = new Headers(r.headers); hs.set('Content-Security-Policy', CSP); hs.set('X-Content-Type-Options', 'nosniff');
    if (p.endsWith('.js')) hs.set('Content-Type', 'text/javascript; charset=utf-8');
    return new Response(r.body, { status: 200, headers: hs });
  });
  Menu.setApplicationMenu(process.platform === 'darwin' ? Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { role: 'windowMenu' }]) : null);
  pending = pdfArg(process.argv); create();
  app.on('activate', () => { if (!win) create(); });
});
app.on('second-instance', (_, argv) => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } sendPdf(pdfArg(argv)); });
app.on('window-all-closed', () => app.quit());

/* ---------- 給畫面用的功能 ---------- */
const mine = e => e.senderFrame?.url.startsWith('app://reader/');
const on = (name, fn) => ipcMain.handle(name, async (e, a) => { if (!mine(e)) throw new Error('blocked'); return fn(a, e); });
const jobs = new Map();
on('view', () => view());
on('ready', () => { const p = pending; pending = null; sendPdf(p); });
on('pick', ({ engine, model }) => { const c = load(); if (engine && catalog.engines[engine]) c.engine = engine; if (model && /^[\w.\-:/]{2,80}$/.test(model)) c.models[engine || c.engine] = model; save(true); return view(); });
on('key', async ({ engine, key }) => { // 先測試再存
  const e = catalog.engines[engine]; if (!e || e.keyless) return { ok: false, code: 'invalid' };
  if (!key) { delete load().keys[engine]; save(true); return { ok: true, view: view() }; }
  key = engines[engine].cleanKey(String(key)); if (!key || /\s/.test(key) || /[^\x21-\x7e]/.test(key)) return { ok: false, code: 'bad_key' };
  try {
    const list = await engines[engine].check({ key }), c = load();
    if (!safeStorage.isEncryptionAvailable()) return { ok: false, code: 'no_vault' };
    c.keys[engine] = { enc: safeStorage.encryptString(key).toString('base64'), tail: key.slice(-4) };
    const want = c.models[engine] || e.model, has = list.includes(want); // 預設型號若已下架，換成同系列還在的
    if (!has && list.length) { const alt = e.models.find(m => list.includes(m.id)); if (alt) c.models[engine] = alt.id; }
    c.engine = engine; save(true); return { ok: true, view: view(), models: list };
  } catch (x) { return { ok: false, code: x.code || 'offline', message: String(x.message || '').slice(0, 300) }; }
});
on('run', async ({ id, prompt, images }, e) => {
  const c = load(), eng = c.engine, def = catalog.engines[eng], model = c.models[eng] || def.model, key = def.keyless ? '' : keyOf(eng);
  if (def.keyless ? !engines[eng].found() : !key) return { ok: false, code: c.keys[eng] ? 'lost_key' : 'no_key' };
  const ctl = new AbortController(); jobs.set(id, ctl);
  let last = 0, t = null, latest = '';
  const push = () => { t = null; last = Date.now(); if (!e.sender.isDestroyed()) e.sender.send('text', { id, text: latest }); };
  try {
    const r = await engines[eng].run({ key, model, prompt: String(prompt), images: (images || []).map(i => ({ type: i.type, data: Buffer.from(i.data).toString('base64') })), signal: ctl.signal, onText: x => { latest = x; if (!t) t = setTimeout(push, Math.max(0, 90 - (Date.now() - last))); }, onUsage: u => count(eng, model, u) });
    return { ok: true, ...r };
  } catch (x) { return { ok: false, code: ctl.signal.aborted ? 'cancelled' : x.code || 'offline', message: String(x.message || '').slice(0, 300) }; } finally { clearTimeout(t); jobs.delete(id); }
});
on('stop', id => { jobs.get(id)?.abort(); });
on('open', url => open(String(url)));
on('save', async ({ filename, data }) => {
  const safe = String(filename).replace(/[<>:"/\\|?*\x00-\x1f]/g, ' ').slice(0, 120), ext = path.extname(safe).slice(1) || 'txt';
  const r = await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath('documents'), safe), filters: [{ name: ext.toUpperCase(), extensions: [ext] }] });
  if (r.canceled || !r.filePath) return { ok: false, code: 'declined' };
  await fs.promises.writeFile(r.filePath, String(data), 'utf8'); return { ok: true, path: r.filePath };
});
