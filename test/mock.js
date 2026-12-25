// 假的 Gemini / Claude 服務：照官方串流格式回應，讓測試不需要金鑰
const http = require('node:http');
const answer = prompt => {
  if (/scanned page/.test(prompt)) return JSON.stringify([{ k: 'body', t: 'This is a scanned page. It has two sentences.' }]);
  const rows = [...prompt.matchAll(/^\{"i":.*$/gm)].map(m => { try { return JSON.parse(m[0]); } catch { return null; } }).filter(x => x?.en || x?.src);
  return rows.map(u => { const w = (u.en || u.src).split(' '), c = []; for (let i = 0; i < w.length; i += 3) c.push(['譯文' + (i / 3 + 1), w.slice(i, i + 3).join(' ')]); return JSON.stringify({ i: u.i, c }); }).join('\n') + '\n{"terms":{"trace tree":"追蹤樹"}}';
};
module.exports = () => new Promise(res => {
  const log = []; const state = { fail: null, log };
  const s = http.createServer((q, r) => {
    let b = ''; q.on('data', d => { b += d; }); q.on('end', () => {
      const body = b ? JSON.parse(b) : {}, gem = q.url.startsWith('/v1beta'), key = q.headers['x-goog-api-key'] || q.headers['x-api-key']; log.push({ url: q.url, key, body });
      const err = (code, o, h = {}) => { r.writeHead(code, { 'content-type': 'application/json', ...h }); r.end(JSON.stringify(o)); };
      if (key !== 'good-key-1234') return gem ? err(400, { error: { code: 400, message: 'API key not valid. Please pass a valid API key.', status: 'INVALID_ARGUMENT', details: [{ '@type': 'type.googleapis.com/google.rpc.ErrorInfo', reason: 'API_KEY_INVALID' }] } }) : err(401, { type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key' } });
      if (q.method === 'GET') return err(200, gem ? { models: ['gemini-3.8-flash', 'gemini-3.5-flash-lite'].map(n => ({ name: 'models/' + n, supportedGenerationMethods: ['generateContent'] })) } : { data: [{ id: 'claude-haiku-5-5' }, { id: 'claude-sonnet-5-6' }] });
      const f = state.fail; if (f) { if (f.once) state.fail = null; return err(f.code, f.body, f.headers); }
      const text = answer(gem ? body.contents[0].parts.map(p => p.text || '').join('') : body.messages[0].content.map(p => p.text || '').join('')), parts = text.match(/[\s\S]{1,160}/g);
      r.writeHead(200, { 'content-type': 'text/event-stream' });
      const send = o => r.write((gem ? '' : `event: ${o.type}\n`) + 'data: ' + JSON.stringify(o) + (gem ? '\r\n\r\n' : '\n\n')); let i = 0;
      if (gem) send({ candidates: [{ content: { parts: [{ text: '先想一下', thought: true }], role: 'model' } }] }); else send({ type: 'message_start', message: { usage: { input_tokens: 900, output_tokens: 1 } } });
      const tick = () => {
        if (r.destroyed) return;
        if (i < parts.length) { const t = parts[i++]; send(gem ? { candidates: [{ content: { parts: [{ text: t }], role: 'model' } }] } : { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: t } }); return setTimeout(tick, 12); }
        if (gem) send({ candidates: [{ content: { parts: [] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 900, candidatesTokenCount: 1200, thoughtsTokenCount: 100 } }); else { send({ type: 'message_delta', delta: { stop_reason: 'end_turn' }, usage: { output_tokens: 1300 } }); send({ type: 'message_stop' }); }
        r.end();
      }; tick();
    });
  });
  s.listen(0, '127.0.0.1', () => res({ base: `http://127.0.0.1:${s.address().port}`, state, close: () => s.close() }));
});
if (require.main === module) module.exports().then(m => console.log(m.base));
