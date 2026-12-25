'use strict';
const { EngineError, sse, patient } = require('./common');
const BASE = process.env.READER_GEMINI_BASE || 'https://generativelanguage.googleapis.com';

async function fail(r) {
  const t = await r.text().catch(() => ''); let e = {}; try { const j = JSON.parse(t); e = (Array.isArray(j) ? j[0] : j).error || {}; } catch { /* 不是 JSON */ }
  const msg = e.message || t.slice(0, 200), d = e.details || [];
  const reason = d.find(x => x.reason)?.reason || '';
  if (reason === 'API_KEY_INVALID' || /api key not valid|api key expired/i.test(msg) || r.status === 401) return new EngineError('bad_key', msg);
  if (r.status === 403) return new EngineError(/location|region|country/i.test(msg) ? 'region' : 'forbidden', msg);
  if (r.status === 400 && /location is not supported/i.test(msg)) return new EngineError('region', msg);
  if (r.status === 404) return new EngineError('bad_model', msg);
  if (r.status === 429) {
    const quota = d.flatMap(x => x.violations || []).map(v => v.quotaId || '').join(), delay = parseFloat(d.find(x => x.retryDelay)?.retryDelay) || 0;
    if (/PerDay/i.test(quota)) return new EngineError('daily_limit', msg);
    return new EngineError('rate_limited', msg, { retry: Math.max(2, delay || 20) * 1000 + 500 });
  }
  if (r.status >= 500) return new EngineError('busy', msg, { retry: 5000 });
  return new EngineError('invalid', msg);
}
const usage = u => u && { in: u.promptTokenCount || 0, out: (u.candidatesTokenCount || 0) + (u.thoughtsTokenCount || 0) };

async function run({ key, model, prompt, images = [], signal, onText, onUsage }) {
  let think = true;
  const once = async () => {
    const body = { contents: [{ role: 'user', parts: [...images.map(i => ({ inlineData: { mimeType: i.type, data: i.data } })), { text: prompt }] }], generationConfig: { maxOutputTokens: 32768, ...(think ? { thinkingConfig: { thinkingLevel: 'low' } } : {}) } };
    const r = await fetch(`${BASE}/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`, { method: 'POST', signal, headers: { 'content-type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify(body) });
    if (!r.ok) { const e = await fail(r); if (think && e.code === 'invalid' && /think/i.test(e.message)) { think = false; return once(); } throw e; } // 舊型號不認得這個設定
    let text = '', end = '', last = null;
    try {
      for await (const j of sse(r.body)) {
        if (j.error) throw new EngineError('busy', j.error.message);
        if (j.promptFeedback?.blockReason) throw new EngineError('refused', j.promptFeedback.blockReason);
        const c = j.candidates?.[0]; if (j.usageMetadata) last = j.usageMetadata;
        const add = (c?.content?.parts || []).filter(p => p.text && !p.thought).map(p => p.text).join('');
        if (add) { text += add; onText(text); }
        if (c?.finishReason) end = c.finishReason;
      }
    } finally { if (last) onUsage(usage(last)); }
    if (!text.trim()) throw new EngineError(/SAFETY|RECITATION|PROHIBITED|BLOCK/.test(end) ? 'refused' : 'empty_completion', end);
    return { text, truncated: end === 'MAX_TOKENS' };
  };
  return patient(once, signal);
}
/* 測試金鑰：只列出型號，不會用到翻譯額度 */
async function check({ key }) {
  const r = await fetch(`${BASE}/v1beta/models?pageSize=200`, { headers: { 'x-goog-api-key': key }, signal: AbortSignal.timeout(20000) }).catch(e => { throw new EngineError('offline', e.cause?.code || e.message); });
  if (!r.ok) throw await fail(r);
  const j = await r.json();
  return (j.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent')).map(m => m.name.replace(/^models\//, ''));
}
module.exports = { run, check, cleanKey: k => k.trim() };
