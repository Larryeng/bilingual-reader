'use strict';
const { EngineError, sse, patient } = require('./common');
const BASE = process.env.READER_CLAUDE_BASE || 'https://api.anthropic.com';
const head = key => ({ 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' });

async function fail(r) {
  const t = await r.text().catch(() => ''); let e = {}; try { e = JSON.parse(t).error || {}; } catch { /* 不是 JSON */ }
  const msg = e.message || t.slice(0, 200);
  if (r.status === 401) return new EngineError('bad_key', msg);
  if (/credit balance|billing|purchase credits/i.test(msg) || r.status === 402) return new EngineError('no_credit', msg);
  if (r.status === 403) return new EngineError('forbidden', msg);
  if (r.status === 404) return new EngineError('bad_model', msg);
  if (r.status === 429) return new EngineError('rate_limited', msg, { retry: Math.max(2, parseFloat(r.headers.get('retry-after')) || 15) * 1000 });
  if (r.status >= 500) return new EngineError('busy', msg, { retry: 5000 });
  return new EngineError('invalid', msg);
}

async function run({ key, model, prompt, images = [], signal, onText, onUsage }) {
  let effort = true;
  const once = async () => {
    const body = { model, max_tokens: 32000, stream: true, ...(effort ? { output_config: { effort: 'low' } } : {}), messages: [{ role: 'user', content: [...images.map(i => ({ type: 'image', source: { type: 'base64', media_type: i.type, data: i.data } })), { type: 'text', text: prompt }] }] };
    const r = await fetch(`${BASE}/v1/messages`, { method: 'POST', signal, headers: head(key), body: JSON.stringify(body) });
    if (!r.ok) { const e = await fail(r); if (effort && e.code === 'invalid' && /effort|output_config/i.test(e.message)) { effort = false; return once(); } throw e; }
    let text = '', stop = ''; const u = { in: 0, out: 0 };
    try {
      for await (const j of sse(r.body)) {
        if (j.type === 'message_start') { const m = j.message?.usage || {}; u.in = (m.input_tokens || 0) + (m.cache_read_input_tokens || 0) + (m.cache_creation_input_tokens || 0); u.out = m.output_tokens || 0; }
        else if (j.type === 'content_block_delta' && j.delta?.type === 'text_delta') { text += j.delta.text; onText(text); }
        else if (j.type === 'message_delta') { stop = j.delta?.stop_reason || stop; if (j.usage?.output_tokens) u.out = j.usage.output_tokens; }
        else if (j.type === 'error') throw new EngineError(j.error?.type === 'rate_limit_error' ? 'rate_limited' : 'busy', j.error?.message);
      }
    } finally { if (u.in || u.out) onUsage(u); }
    if (stop === 'refusal') throw new EngineError('refused');
    if (!text.trim()) throw new EngineError('empty_completion', stop);
    return { text, truncated: stop === 'max_tokens' };
  };
  return patient(once, signal);
}
async function check({ key }) {
  const r = await fetch(`${BASE}/v1/models?limit=100`, { headers: head(key), signal: AbortSignal.timeout(20000) }).catch(e => { throw new EngineError('offline', e.cause?.code || e.message); });
  if (!r.ok) throw await fail(r);
  return ((await r.json()).data || []).map(m => m.id);
}
module.exports = { run, check, cleanKey: k => k.trim() };
