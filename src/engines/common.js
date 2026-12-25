'use strict';
/* 引擎共用：錯誤代碼、SSE 讀取、等候重試。
   每個引擎輸出 run({ key, model, prompt, images, signal, onText, onUsage })，回傳 { text, truncated }，
   失敗時丟出 { code, message }，由畫面翻成使用者看得懂的話。 */
class EngineError extends Error { constructor(code, message, extra) { super(message || code); this.code = code; Object.assign(this, extra); } }

async function* sse(body) {
  const dec = new TextDecoder(); let buf = '';
  for await (const chunk of body) {
    buf += dec.decode(chunk, { stream: true });
    for (let m; (m = /\r?\n\r?\n/.exec(buf));) {
      const block = buf.slice(0, m.index); buf = buf.slice(m.index + m[0].length);
      const data = block.split(/\r?\n/).filter(l => l.startsWith('data:')).map(l => l.slice(5).trimStart()).join('\n');
      if (data && data !== '[DONE]') { let j; try { j = JSON.parse(data); } catch { continue; } yield j; }
    }
  }
  const tail = buf.split(/\r?\n/).filter(l => l.startsWith('data:')).map(l => l.slice(5).trimStart()).join('\n');
  if (tail && tail !== '[DONE]') { try { yield JSON.parse(tail); } catch { /* 不完整的結尾 */ } }
}

const sleep = (ms, signal) => new Promise((res, rej) => {
  if (signal?.aborted) return rej(new EngineError('cancelled'));
  const t = setTimeout(done, ms); function done() { signal?.removeEventListener('abort', stop); res(); }
  function stop() { clearTimeout(t); rej(new EngineError('cancelled')); }
  signal?.addEventListener('abort', stop, { once: true });
});

/* 每分鐘上限與暫時性錯誤：最多等兩次，其餘交給使用者決定 */
async function patient(fn, signal) {
  for (let i = 0; ; i++) {
    try { return await fn(); } catch (e) {
      if (signal?.aborted || e.name === 'AbortError') throw new EngineError('cancelled');
      if (!(e instanceof EngineError)) e = new EngineError('offline', e.cause?.code || e.message);
      const wait = e.retry; if (!wait || wait > 65000 || i >= 2 || e.started) throw e;
      await sleep(wait, signal);
    }
  }
}
module.exports = { EngineError, sse, sleep, patient };
