/* 開啟真正的程式走一遍：開 PDF、設定金鑰、翻譯、寫重點、重開後資料還在、切換語言。
   Runs the real app end to end against the fake engines in mock.js.
   node test/smoke.js                      → from source
   node test/smoke.js "dist/win-unpacked/Bilingual Reader.exe"  → the packaged app */
const { _electron } = require('playwright-core'), assert = require('node:assert'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), start = require('./mock');
const exe = process.argv[2], data = fs.mkdtempSync(path.join(os.tmpdir(), 'reader-')), linux = process.platform === 'linux';

function pdf(lines) { // 一頁的小 PDF，不需要另外放檔案
  const text = 'BT /F1 12 Tf 72 720 Td 16 TL ' + lines.map(l => `(${l.replace(/[()\\]/g, '\\$&')}) Tj T*`).join(' ') + ' ET';
  const obj = ['<</Type/Catalog/Pages 2 0 R>>', '<</Type/Pages/Kids[3 0 R]/Count 1>>', '<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>', `<</Length ${text.length}>>stream\n${text}\nendstream`, '<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>'];
  let out = '%PDF-1.4\n'; const at = obj.map((o, i) => { const p = out.length; out += `${i + 1} 0 obj${o}endobj\n`; return p; }), x = out.length;
  return Buffer.from(out + `xref\n0 6\n0000000000 65535 f \n${at.map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('')}trailer<</Size 6/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`, 'latin1');
}

(async () => {
  const mock = await start(), errors = [];
  const open = async () => {
    const app = await _electron.launch({
      ...(exe ? { executablePath: path.resolve(exe) } : {}), args: ['--lang=en-US', ...(linux ? ['--no-sandbox', '--password-store=basic'] : []), ...(exe ? [] : [path.join(__dirname, '..')])],
      env: { ...process.env, READER_DATA: data, READER_GEMINI_BASE: mock.base, READER_CLAUDE_BASE: mock.base, ...(linux ? { READER_PLAIN_KEYS: '1' } : {}) }, timeout: 90000,
    });
    const page = await app.firstWindow(); page.setDefaultTimeout(30000);
    page.on('pageerror', e => errors.push(e.message)); page.on('console', c => { if (c.type() === 'error') errors.push(c.text()); });
    await page.waitForSelector('.par.cur'); return [app, page];
  };
  const step = s => console.log('ok  ' + s), until = (page, id, text) => page.waitForFunction(([i, t]) => document.getElementById(i).textContent === t, [id, text]);

  let [app, page] = await open();
  assert.equal(await page.title(), 'Bilingual Reader'); step('starts in English on an English system');
  await page.click('#b-menu'); await page.click('#menu .act:has-text("Translation engine")');
  await page.fill('#desk-key', 'wrong-key'); await page.click('.keyrow .go'); await page.waitForSelector('.say2:not([hidden])'); step('rejects a wrong key');
  await page.fill('#desk-key', 'good-key-1234'); await page.click('.keyrow .go'); await page.waitForSelector('.conn'); await page.keyboard.press('Escape'); step('accepts and stores a key');
  assert.ok(!fs.readFileSync(path.join(data, 'settings.json'), 'utf8').includes('good-key-1234')); step('the key is not stored in plain text');

  const file = { name: 'smoke.pdf', mimeType: 'application/pdf', buffer: pdf(['Most words change their meaning with the company they keep.', 'This page is a small test document for the reader.']) };
  await page.setInputFiles('#file', file); await until(page, 'b-tr', 'Translate page'); step('opens a PDF');
  await page.click('#b-tr'); await until(page, 'b-tr', 'Page translated'); await page.waitForFunction(() => document.querySelectorAll('.par .zh .c').length > 2); step('translates the page');
  await page.locator('.par .zh .c').first().click(); await page.click('#pill button:has-text("Key point")'); await until(page, 'n-notes', '1'); step('highlights a phrase');
  const into = async name => { await page.click('#b-menu'); await page.click('.pickto'); await page.click(`#pop .act:has-text("${name}")`); await page.keyboard.press('Escape'); };
  await into('Español'); await until(page, 'b-tr', 'Translate page'); await page.click('#b-tr'); await until(page, 'b-tr', 'Page translated'); assert.equal(await page.locator('.par .zh').first().getAttribute('lang'), 'es'); step('translates into another language');
  await into('繁體中文'); await until(page, 'b-tr', 'Page translated'); step('keeps the first translation when switching back');
  await page.waitForTimeout(1200); await app.close();

  [app, page] = await open(); await until(page, 'b-tr', 'Page translated'); await until(page, 'n-notes', '1'); step('keeps the translation and the note after a restart');
  await page.click('#b-menu'); await page.click('#menu .seg button:has-text("中文")'); await until(page, 'b-tr', '本頁已翻譯'); assert.equal(await page.title(), '論文對照閱讀器'); step('switches to Chinese');
  await page.click('#b-library'); await page.locator('.book', { hasText: 'smoke' }).locator('[title=刪除]').click(); await page.waitForFunction(() => document.querySelectorAll('.book').length === 1); await page.click('#toast .btn'); await page.waitForFunction(() => document.querySelectorAll('.book').length === 2); step('deletes a document and undoes it');
  await app.close(); mock.close(); assert.deepEqual(errors, []); step('no errors in the console');
  fs.rmSync(data, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); process.exit(0);
})().catch(e => { console.error('FAILED', e); process.exit(1); });
