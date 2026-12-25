'use strict';
/* 引擎與價格表。價格是 2026 年 12 月查到的官方牌價（美元／百萬 token），改價時改這裡就好。 */
module.exports = {
  priceDate: '2026 年 12 月',
  // 一頁論文的粗估用量：以雙欄論文實測的提示長度換算，輸出含逐詞組對應
  page: { in: 3500, out: 5000 },
  engines: {
    gemini: {
      name: 'Gemini', keyName: 'Gemini API 金鑰', free: true, model: 'gemini-3.8-flash',
      models: [
        { id: 'gemini-3.8-flash', name: 'Gemini 3.8 Flash', free: true, in: 0.75, out: 3.75, later: { from: '2027-01-01', in: 1.5, out: 7.5 } },
        { id: 'gemini-3.5-flash-lite', name: 'Gemini 3.5 Flash-Lite', free: true, in: 0.3, out: 2.5 },
      ],
      links: { key: 'https://aistudio.google.com/apikey', limits: 'https://aistudio.google.com/rate-limit', price: 'https://ai.google.dev/gemini-api/docs/pricing' },
    },
    claude: {
      name: 'Claude', keyName: 'Claude API 金鑰', model: 'claude-haiku-5-5',
      models: [
        { id: 'claude-haiku-5-5', name: 'Claude Haiku 5.5', in: 0.1, out: 0.5 },
        { id: 'claude-sonnet-5-6', name: 'Claude Sonnet 5.6', in: 2, out: 10 },
        { id: 'claude-opus-5-6', name: 'Claude Opus 5.6', in: 4, out: 20 },
      ],
      links: { key: 'https://platform.claude.com/settings/keys', billing: 'https://platform.claude.com/settings/billing', price: 'https://platform.claude.com/docs/en/about-claude/pricing' },
    },
  },
};
