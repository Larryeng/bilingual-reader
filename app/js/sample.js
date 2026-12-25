/* 內建範例：一篇為了試用而寫的短文，走和 PDF 完全相同的擷取流程。
   第 1 頁附好逐詞組對齊的翻譯，第 2 頁留給使用者試按「翻譯本頁」。 */
(function () {
  const W = 612, H = 792, FONT = '"Times New Roman", Times, serif';
  const g = document.createElement('canvas').getContext('2d');
  const font = (h, b, i) => `${i ? 'italic ' : ''}${b ? 'bold ' : ''}${h}px ${FONT}`;
  function flow(out, text, { x, y, w, h = 10, b = 0, i = 0, lead = 1.24, indent = 0, center = 0 }) {
    g.font = font(h, b, i);
    let line = '', dx = indent;
    const put = () => { const lw = g.measureText(line).width; out.push({ s: line, x: center ? x + (w - lw) / 2 : x + dx, y, w: lw, h, b: !!b, i }); y += h * lead; dx = 0; line = ''; };
    for (const word of text.split(' ')) {
      const t = line ? line + ' ' + word : word;
      if (g.measureText(t).width > w - dx && line) { put(); line = word; } else line = t;
    }
    if (line) put();
    return y;
  }
  const L = 54, CW = 240, R = L + CW + 24, FULL = W - 108;

  const p1 = [];
  let y = flow(p1, 'How Attention Lets a Model Read in Context', { x: L, y: 96, w: FULL, h: 20, b: 1, center: 1 });
  y = flow(p1, 'A short sample document for trying out the reader', { x: L, y: y + 2, w: FULL, h: 11.5, i: 1, center: 1 });
  y = flow(p1, 'Abstract', { x: L, y: y + 24, w: FULL, h: 11.5, b: 1, center: 1 });
  y = flow(p1, 'Most words change their meaning with the company they keep. This note explains, without equations, how an attention layer uses the surrounding words to settle what each word means. It also points out one practical cost that limits how much text a model can read at once.', { x: L + 44, y: y + 6, w: FULL - 88 });
  const top = y + 26;
  y = flow(p1, '1 The problem of context', { x: L, y: top, w: CW, h: 11.5, b: 1 });
  y = flow(p1, 'Consider the word “bank” in a sentence about a river and in a sentence about a loan. A dictionary lists both meanings, but it cannot tell you which one the writer had in mind. Readers solve this problem so quickly that they rarely notice it: they glance at the neighboring words and pick the meaning that fits.', { x: L, y: y + 6, w: CW });
  y = flow(p1, 'Earlier neural networks read a sentence one word at a time and carried a running summary forward. The summary had a fixed size, so details from the beginning of a long passage tended to fade before the end was reached.', { x: L, y, w: CW, indent: 12 });
  y = flow(p1, '2 What an attention layer does', { x: L, y: y + 14, w: CW, h: 11.5, b: 1 });
  flow(p1, 'An attention layer removes this bottleneck by letting every word look directly at every other word. For each word, the layer computes a set of weights that describe how relevant the other words are. The weights are positive and add up to one, so they work like a budget of attention to be spent across the sentence.', { x: L, y: y + 6, w: CW });
  y = flow(p1, 'Figure 1. Line thickness shows how much weight “bank” gives to each word. The values are drawn for illustration.', { x: R, y: top + 142, w: CW, h: 9 });
  flow(p1, 'The new representation of the word is a weighted average of information from all the words it attended to. When the model reads “the bank raised its interest rates,” the word “bank” can give much of its weight to “interest” and “rates,” and its representation shifts toward the financial sense.', { x: R, y: y + 18, w: CW });
  const fig = c => {
    const ws = ['the', 'bank', 'raised', 'its', 'interest', 'rates'], wt = [0.6, 0, 1.6, 0.8, 5.2, 4.2], base = top + 112;
    c.font = font(10.5, 0, 0); let x = R + 8; const mid = ws.map(s => { const m = c.measureText(s).width; const v = [x, x + m / 2]; x += m + 15; return v; });
    c.fillStyle = '#111'; ws.forEach((s, i) => { c.font = font(10.5, i === 1, 0); c.fillText(s, mid[i][0], base); });
    c.strokeStyle = '#444'; c.lineCap = 'round';
    ws.forEach((_, i) => { if (!wt[i]) return; const a = mid[1][1], b = mid[i][1], hgt = 18 + Math.abs(b - a) * 0.42; c.lineWidth = wt[i]; c.globalAlpha = 0.35 + wt[i] / 9; c.beginPath(); c.moveTo(a, base - 12); c.bezierCurveTo(a, base - 12 - hgt, b, base - 12 - hgt, b, base - 12); c.stroke(); });
    c.globalAlpha = 1;
  };

  const p2 = [];
  y = flow(p2, '3 Several heads, several questions', { x: L, y: 84, w: CW, h: 11.5, b: 1 });
  y = flow(p2, 'A single set of weights can only capture one kind of relationship at a time. Practical models therefore run several attention heads in parallel, each with its own learned weights. One head may link a pronoun to its noun, while another may track which adjective modifies which object. The outputs of all heads are combined before being passed to the next layer.', { x: L, y: y + 6, w: CW });
  y = flow(p2, 'The roles of individual heads are not assigned by hand. They emerge during training, and many heads do not have a role that is easy to describe in words.', { x: L, y, w: CW, indent: 12 });
  y = flow(p2, '4 The cost of looking everywhere', { x: L, y: y + 14, w: CW, h: 11.5, b: 1 });
  flow(p2, 'Comparing every word with every other word has a price. If the text becomes twice as long, the number of comparisons becomes four times as large. This quadratic growth is one reason why early models accepted only short inputs.', { x: L, y: y + 6, w: CW });
  y = flow(p2, 'Later work reduced the cost by comparing only some pairs of words, or by computing the same result with more efficient use of memory.', { x: R + 0, y: 84, w: CW, indent: 12 });
  y = flow(p2, '5 Summary', { x: R, y: y + 14, w: CW, h: 11.5, b: 1 });
  flow(p2, 'Attention replaces a fixed summary with a direct lookup. Each word gathers what it needs from the rest of the text, and the meaning of the word becomes a product of its context. That is close to what a careful reader does on the second pass through a difficult paragraph.', { x: R, y: y + 6, w: CW });

  const pages = [[p1, fig], [p2, null]];
  window.Sample = {
    id: 'sample', title: 'How Attention Lets a Model Read in Context', n: 2,
    size: async () => ({ W, H }),
    items: async n => pages[n - 1][0],
    render(n, canvas, scale) {
      canvas.width = Math.round(W * scale); canvas.height = Math.round(H * scale);
      const c = canvas.getContext('2d');
      c.fillStyle = '#fff'; c.fillRect(0, 0, canvas.width, canvas.height); c.scale(scale, scale); c.fillStyle = '#111';
      for (const it of pages[n - 1][0]) { c.font = font(it.h, it.b, it.i); c.fillText(it.s, it.x, it.y); }
      pages[n - 1][1]?.(c);
      return { promise: Promise.resolve(), cancel() {} };
    },
    tr: [
      ['How Attention Lets a Model Read in Context', [['注意力機制', 'Attention'], ['如何', 'How'], ['讓模型', 'Lets a Model'], ['在上下文中閱讀', 'Read in Context']]],
      ['A short sample document for trying out the reader', [['供試用閱讀器的', 'for trying out the reader'], ['簡短範例文件', 'A short sample document']]],
      ['Abstract', [['摘要', 'Abstract']]],
      ['Most words change their meaning with the company they keep.', [['大多數的詞，', 'Most words'], ['意思', 'their meaning'], ['會隨著', 'with'], ['相伴的詞', 'the company they keep'], ['而改變。', 'change']]],
      ['This note explains, without equations, how an attention layer uses the surrounding words to settle what each word means.', [['本文', 'This note'], ['不用任何數學式，', 'without equations'], ['說明', 'explains'], ['注意力層', 'an attention layer'], ['如何利用', 'how … uses'], ['周圍的詞，', 'the surrounding words'], ['來判定', 'to settle'], ['每個詞的意思。', 'what each word means']]],
      ['It also points out one practical cost that limits how much text a model can read at once.', [['文中也指出', 'It also points out'], ['一項實際的代價，', 'one practical cost'], ['它限制了', 'that limits'], ['模型', 'a model'], ['一次', 'at once'], ['能讀', 'can read'], ['多少文字。', 'how much text']]],
      ['1 The problem of context', [['1 ', '1'], ['上下文的', 'of context'], ['問題', 'The problem']]],
      ['Consider the word “bank” in a sentence about a river and in a sentence about a loan.', [['試想', 'Consider'], ['「bank」這個詞，', 'the word “bank”'], ['出現在談河流的句子裡，', 'in a sentence about a river'], ['以及', 'and'], ['出現在談貸款的句子裡。', 'in a sentence about a loan']]],
      ['A dictionary lists both meanings, but it cannot tell you which one the writer had in mind.', [['字典', 'A dictionary'], ['會列出', 'lists'], ['兩種意思，', 'both meanings'], ['卻無法', 'but it cannot'], ['告訴你', 'tell you'], ['作者心裡想的', 'the writer had in mind'], ['是哪一個。', 'which one']]],
      ['Readers solve this problem so quickly that they rarely notice it: they glance at the neighboring words and pick the meaning that fits.', [['讀者', 'Readers'], ['解決這個問題的', 'solve this problem'], ['速度快到', 'so quickly that'], ['幾乎不會察覺：', 'they rarely notice it'], ['他們瞥一眼', 'they glance at'], ['鄰近的詞，', 'the neighboring words'], ['就選出', 'and pick'], ['合適的意思。', 'the meaning that fits']]],
      ['Earlier neural networks read a sentence one word at a time and carried a running summary forward.', [['早期的', 'Earlier'], ['神經網路', 'neural networks'], ['讀句子時', 'read a sentence'], ['一次只讀一個詞，', 'one word at a time'], ['並', 'and'], ['把持續更新的摘要', 'a running summary'], ['往後傳遞。', 'carried … forward']]],
      ['The summary had a fixed size, so details from the beginning of a long passage tended to fade before the end was reached.', [['這份摘要', 'The summary'], ['的大小固定，', 'had a fixed size'], ['因此', 'so'], ['長篇文章', 'a long passage'], ['開頭的', 'from the beginning of'], ['細節，', 'details'], ['往往', 'tended to'], ['還沒讀到結尾', 'before the end was reached'], ['就已淡去。', 'fade']]],
      ['2 What an attention layer does', [['2 ', '2'], ['注意力層', 'an attention layer'], ['做了什麼', 'What … does']]],
      ['An attention layer removes this bottleneck by letting every word look directly at every other word.', [['注意力層', 'An attention layer'], ['讓每個詞', 'letting every word'], ['都能直接查看', 'look directly at'], ['其他所有的詞，', 'every other word'], ['藉此', 'by'], ['消除', 'removes'], ['這個瓶頸。', 'this bottleneck']]],
      ['For each word, the layer computes a set of weights that describe how relevant the other words are.', [['針對每個詞，', 'For each word'], ['這一層', 'the layer'], ['會算出', 'computes'], ['一組權重，', 'a set of weights'], ['描述', 'that describe'], ['其他詞的', 'the other words'], ['相關程度。', 'how relevant … are']]],
      ['The weights are positive and add up to one, so they work like a budget of attention to be spent across the sentence.', [['這些權重', 'The weights'], ['皆為正值，', 'are positive'], ['加總為一，', 'and add up to one'], ['因此', 'so'], ['就像', 'they work like'], ['一筆要分配到', 'to be spent'], ['整個句子的', 'across the sentence'], ['注意力預算。', 'a budget of attention']]],
      ['Figure 1. Line thickness shows how much weight “bank” gives to each word.', [['圖 1. ', 'Figure 1.'], ['線條粗細', 'Line thickness'], ['表示', 'shows'], ['「bank」', '“bank”'], ['給每個詞', 'gives to each word'], ['多少權重。', 'how much weight']]],
      ['The values are drawn for illustration.', [['數值', 'The values'], ['僅為示意而畫。', 'are drawn for illustration']]],
      ['The new representation of the word is a weighted average of information from all the words it attended to.', [['這個詞的', 'of the word'], ['新表示法，', 'The new representation'], ['是', 'is'], ['它所注意到的', 'it attended to'], ['所有詞，', 'from all the words'], ['其資訊的', 'of information'], ['加權平均。', 'a weighted average']]],
      ['When the model reads “the bank raised its interest rates,” the word “bank” can give much of its weight to “interest” and “rates,” and its representation shifts toward the financial sense.', [['當模型讀到', 'When the model reads'], ['「the bank raised its interest rates」時，', '“the bank raised its interest rates,”'], ['「bank」這個詞', 'the word “bank”'], ['可以把相當多的權重', 'much of its weight'], ['給', 'can give … to'], ['「interest」和「rates」，', '“interest” and “rates,”'], ['它的表示法', 'and its representation'], ['也就偏向', 'shifts toward'], ['金融上的意思。', 'the financial sense']]],
    ],
    notes: [
      { id: 'sample-1', at: 'The weights are positive and add up to one, so they work like a budget of attention to be spent across the sentence.', en: 'a budget of attention', zh: '注意力預算', get text() { return $t('權重像預算：總和固定為 1，多給這個詞就得少給別的詞。'); }, tags: ['key'] },
      { id: 'sample-2', at: 'The summary had a fixed size, so details from the beginning of a long passage tended to fade before the end was reached.', en: 'had a fixed size', zh: '大小固定', get text() { return $t('這就是 RNN 的長距離依賴問題？回頭查 LSTM 怎麼緩解。'); }, tags: ['ask'] },
    ],
  };
})();
