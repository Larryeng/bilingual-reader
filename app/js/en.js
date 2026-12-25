/* English interface text. Keys are the Chinese source strings; {0}, {1}… are filled in by the app.
   A value can be a function when the wording depends on a number. */
(function () {
  const n = (c, one, many = one + 's') => `${c} ${Number(c) === 1 ? one : many}`;
  (window.Lang ||= {}).en = {
    /* ---- index.html ---- */
    '論文對照閱讀器': 'Bilingual Reader',
    'PDF 頁面': 'PDF page', '調整原稿與譯文的寬度': 'Resize the page and the translation', '拖曳調整寬度，按兩下還原': 'Drag to resize, double-click to reset',
    '原文與譯文': 'Text and translation', '書庫': 'Library', '閱讀方式': 'Reading mode', '原稿': 'Page', '逐段': 'Parallel', '專注': 'Focus',
    '筆記、目錄、術語': 'Notes, contents, glossary', '顯示與匯出': 'Display and export', '翻頁與翻譯': 'Pages and translation',
    '上一頁（←）': 'Previous page (←)', '下一頁（→）': 'Next page (→)', '頁碼': 'Page number', '翻譯本頁': 'Translate page',
    '縮小（Ctrl 加滾輪）': 'Zoom out (Ctrl + wheel)', '放大（Ctrl 加滾輪）': 'Zoom in (Ctrl + wheel)', '回到符合寬度': 'Fit to width', '放大鏡（Z）': 'Magnifier (Z)',
    '上一段（↑）': 'Previous paragraph (↑)', '下一段（↓）': 'Next paragraph (↓)', '側欄': 'Side panel', '筆記': 'Notes', '目錄': 'Contents', '術語': 'Glossary', '關閉側欄': 'Close side panel',
    '這一句': 'This sentence', '放開就會開啟這份 PDF': 'Drop to open this PDF',

    /* ---- tags ---- */
    '重點': 'Key point', '生字': 'New word', '疑問': 'Question', '可引用': 'Quotable',

    /* ---- translating ---- */
    '你的 Claude 用量': 'your Claude usage',
    '這個頁面還沒有取得使用 Claude 的許可，所以無法翻譯。重新整理後可以再允許一次。': 'This page does not have permission to use Claude yet, so it cannot translate. Reload to allow it.',
    '你的帳號目前不能從頁面使用 Claude，無法翻譯。': 'Your account cannot use Claude from a page right now, so translation is unavailable.',
    '這個檢視方式不支援翻譯，請在 Claude 裡開啟這個頁面。': 'Translation is not available in this view. Open the page in Claude.',
    '這個檢視方式不支援翻譯。': 'Translation is not available in this view.',
    '請求太頻繁，或你的 Claude 用量已達上限。稍等一下再按翻譯，已完成的部分都保留著。': 'Too many requests, or you have reached your Claude usage limit. Wait a moment and translate again. Finished parts are kept.',
    '登入已過期，請重新登入 Claude 後再試。': 'Your session has expired. Sign in to Claude again and retry.',
    'Claude 沒有翻譯這一段。可以換一段試試，其他段落不受影響。': 'Claude did not translate this paragraph. Try another one; the rest are not affected.',
    '這次沒有收到翻譯，請再按一次。': 'No translation came back. Try again.',
    '這一段太長，無法一次翻譯。': 'This paragraph is too long to translate in one go.',
    '這個檢視方式不能傳送頁面影像，無法辨識掃描頁。': 'Page images cannot be sent from this view, so scanned pages cannot be read.',
    '連線中斷，翻譯沒有完成。已收到的部分都保留著，再按一次會從缺的地方接續。': 'The connection dropped before the translation finished. What arrived is kept; translate again to fill in the rest.',
    '翻譯中': 'Translating', '這句還沒翻譯': 'Not translated yet', '翻譯這段': 'Translate paragraph', '對這一段寫筆記': 'Add a note to this paragraph', '重新翻譯這段': 'Translate paragraph again', '複製原文與譯文': 'Copy text and translation', '開啟筆記': 'Open note',
    '這一頁沒有文字': 'No text on this page', '可能是圖片頁或空白頁。': 'It may be an image or a blank page.',
    '收起圖表與公式裡的零碎文字': 'Hide loose text from figures and formulas',
    '另有 {0} 段圖表或公式裡的零碎文字，已收起': c => `${n(c, 'piece')} of loose text from figures or formulas hidden`,
    '參考文獻 {0} 筆，翻譯本頁時會略過': c => `${n(c, 'reference')}, skipped when translating the page`,
    '讀出這頁的文字': 'Read the text on this page', '這一頁是掃描影像': 'This page is a scan',
    '頁面裡沒有可選取的文字。可以把這頁的影像交給 AI 讀成文字，再逐段翻譯。掃描頁只能在文字區對照，無法在原稿上標示位置。': 'There is no selectable text here. AI can read the page image into text and then translate it paragraph by paragraph. For scans, matching works in the text column but not on the page itself.',
    '這一頁的原稿畫不出來，仍然可以用「逐段」閱讀。': 'This page could not be drawn. You can still read it in Parallel mode.',
    '標記範圍': 'What to mark', '單字': 'Word', '詞組': 'Phrase', '整句': 'Sentence', '自選': 'Custom', '看筆記': 'View note', '寫筆記': 'Add note', '重新翻譯這句': 'Translate sentence again',
    '標記和筆記已清除。': 'Highlight and note removed.', '標記已清除。': 'Highlight removed.', '復原': 'Undo', '清除': 'Clear',
    '這一頁讀不出來，檔案可能有損壞。可以翻到其他頁繼續。': 'This page could not be read; the file may be damaged. Other pages may still work.',
    '已經是最後一段了。': 'This is the last paragraph.', '{0} / {1} 段': '{0} / {1}', '第 {0} 頁　': 'Page {0}  ', '停止　{0}{1} / {2}': 'Stop  {0}{1} / {2}', '停止　{0}': 'Stop  {0}', '連線中': 'connecting',
    '這頁是掃描影像': 'Scanned page', '本頁已翻譯': 'Page translated', '沒有文字': 'No text', '翻完剩下 {0} 段': 'Translate {0} more',
    '正在翻譯，等這一批完成或先按停止。': 'Already translating. Wait for this batch or press Stop.',
    '翻譯要用到 Claude，請在 Claude 裡登入並開啟這個頁面。': 'Translation needs Claude. Sign in and open this page in Claude.', '辨識要用到 Claude，請在 Claude 裡登入並開啟這個頁面。': 'Reading scans needs Claude. Sign in and open this page in Claude.',
    '有幾句沒有收到翻譯，再按一次會補上。': 'A few sentences are missing. Translate again to fill them in.', '你翻到了別頁，連續翻譯停在第 {0} 頁。': 'You moved to another page, so translation stopped at page {0}.', '整份文件都翻譯好了。': 'The whole document is translated.',
    '讀取中…': 'Reading…', '這一頁沒有讀到文字。': 'No text was found on this page.',

    /* ---- notes, contents, glossary ---- */
    '，這份文件有 {0} 則筆記': c => `, ${n(c, 'note')} in this document`, '筆記、目錄、術語{0}': 'Notes, contents, glossary{0}',
    '寫幾個字，或選一個標籤再存。': 'Write something or pick a tag first.', '寫下想法、疑問或摘要': 'A thought, a question or a summary', '筆記內容': 'Note', '新增標籤，按 Enter': 'New tag, then Enter', '新增標籤': 'New tag', '取消': 'Cancel', '存下筆記': 'Save note',
    '範例筆記': 'sample note', '跳到原文': 'Go to the text', '{0}第 {1} 頁，{2}': '{0}Page {1}, {2}', '編輯': 'Edit', '編輯筆記': 'Edit note', '刪除': 'Delete', '刪除筆記': 'Delete note', '筆記已刪除。': 'Note deleted.',
    '本頁': 'Page', '這份文件': 'Document', '全部': 'All', '搜尋筆記': 'Search notes', '完成': 'Done', '編輯標籤': 'Edit tags', '換顏色': 'Change color', '更換「{0}」的顏色': 'Change the color of “{0}”', '標籤名稱': 'Tag name', '刪除標籤': 'Delete tag', '刪除「{0}」': 'Delete “{0}”', '標籤「{0}」已刪除，筆記都還在。': 'Tag “{0}” deleted. The notes are still there.',
    '沒有符合條件的筆記。': 'No notes match.', '還沒有筆記。': 'No notes yet.',
    '這一頁還沒有筆記。點一下原文或譯文，選單字、詞組或整句，也可以直接拖曳選範圍，再貼標籤或寫筆記。': 'No notes on this page. Click the text or its translation and choose a word, phrase or sentence, or drag to select, then tag it or write a note.',
    '複製這些筆記': 'Copy these notes', '筆記 ': 'Notes ', '匯出 Markdown': 'Export Markdown',
    '範例文件沒有內建目錄。': 'The sample has no table of contents.', '這份 PDF 沒有內建目錄。可以在下方的頁碼直接輸入頁數。': 'This PDF has no table of contents. Type a page number below to jump.',
    '翻譯自己的文件時，選定的術語譯法會列在這裡，之後每一頁都沿用。你可以改成自己習慣的譯法。': 'When you translate your own documents, the chosen translations of key terms appear here and are reused on every page. Change them to the ones you prefer.',
    '之後的翻譯會沿用這些譯法。改過之後，已翻譯的段落要按「重新翻譯」才會更新。': 'Later translations use these terms. After a change, translate finished paragraphs again to update them.',
    '翻譯後，選定的術語譯法會列在這裡。也可以先加入你習慣的譯法。': 'Key terms appear here once you translate. You can also add your preferred translations first.',
    ' 的譯法': ', translation', '移除': 'Remove', '移除 {0}': 'Remove {0}', '原文': 'Original', '原文術語': 'Original term', '譯文': 'Translation', '譯法': 'Translation', '加入': 'Add', '加入術語': 'Add term',

    /* ---- menu ---- */
    '翻譯成': 'Translate into', '紙張': 'Paper', '深色': 'Dark', '原色': 'Original', '對應標示': 'Matching', '文字大小': 'Text size', '小': 'S', '中': 'M', '大': 'L', '特大': 'XL', '行距': 'Line spacing', '緊': 'S', '適中': 'M', '寬': 'L', '特寬': 'XL',
    '放大鏡倍率': 'Magnifier', '畫面效果': 'Effects', '覺得不順時選流暢': 'Pick Light if it feels slow', '完整': 'Full', '流暢': 'Light', '翻頁時自動翻譯': 'Translate as I turn pages', '每翻一頁都會用到{0}': 'Each page counts toward {0}',
    '翻譯引擎與金鑰': 'Translation engine and key',
    '會從第 {0} 頁翻到第 {1} 頁，共 {2} 頁，一頁接一頁，用的是{3}{4}。過程中請停留在這個頁面，隨時可以按停止，翻好的會保留。': (a, b, c, q, e) => `This translates pages ${a} to ${b} (${n(c, 'page')}) one after another and counts toward ${q}${e}. Stay on this page while it runs. You can stop at any time and keep what is done.`,
    '開始翻譯': 'Start', '翻譯到最後一頁': 'Translate to the end', '從這頁開始，還有 {0} 頁': c => `From this page, ${n(c, 'page')}`,
    '匯出這份文件的筆記': 'Export notes', 'Markdown，含原文、譯文與標籤': 'Markdown with source, translation and tags', '匯出原文與譯文對照': 'Export bilingual text', '只包含已翻譯的頁': 'Translated pages only',
    '匯出備份': 'Export backup', '全部的翻譯、筆記與標籤，不含 PDF 原檔': 'All translations, notes and tags, without the PDFs', '匯入備份': 'Import backup', '合併到現有資料，之後再開啟同一份 PDF 就能接續': 'Merges with what you have. Open the same PDF to continue',
    '鍵盤與滑鼠操作': 'Keyboard and mouse', '翻頁': 'Turn pages', '上一段、下一段': 'Previous, next paragraph', '開關放大鏡': 'Magnifier on or off', 'Ctrl 加滾輪': 'Ctrl + wheel', '縮放原稿': 'Zoom the page', '空白鍵拖曳': 'Space + drag', '移動原稿': 'Move the page', '原稿、逐段、專注': 'Page, Parallel, Focus', '關閉': 'Close',

    /* ---- export and backup ---- */
    '## 第 {0} 頁': '## Page {0}', '> 出處：{0}': '> From: {0}', '標籤：': 'Tags: ', '、': ', ', '這份文件還沒有筆記。': 'This document has no notes yet.', '還沒有翻譯好的頁。': 'No pages are translated yet.', '雙語對照 ': 'Bilingual ', '對照閱讀器備份 ': 'Bilingual Reader backup ',
    '這不是對照閱讀器的備份檔。': 'This is not a Bilingual Reader backup.', '匯入完成：{0} 份新文件、{1} 則筆記。到書庫開啟文件時，選同一份 PDF 就能接續。': (a, b) => `Imported ${n(a, 'new document')} and ${n(b, 'note')}. Open a document from the library and choose the same PDF to continue.`,
    '已複製。': 'Copied.', '瀏覽器不允許複製，請直接選取文字。': 'The browser blocked copying. Select the text instead.', '這裡不能下載檔案，內容已複製到剪貼簿。': 'Files cannot be downloaded here, so the text was copied to the clipboard.', '檔案沒有存成功，請再試一次。': 'The file was not saved. Try again.', '改用複製': 'Copy instead',

    /* ---- opening files ---- */
    '這份 PDF 有密碼保護，請先解除密碼再開啟。': 'This PDF is password-protected. Remove the password first.', '這個檔案打不開，可能不是完整的 PDF。': 'This file could not be opened. It may not be a complete PDF.', '只能開啟 PDF 檔。': 'Only PDF files can be opened.', 'PDF 元件沒有載入，請重新整理頁面。': 'The PDF component did not load. Reload the page.', '正在開啟 PDF…': 'Opening PDF…',
    '這份文件從「最近刪除」救回來了，翻譯和筆記都還在。': 'Restored from Recently deleted, with its translations and notes.', '正在加入第 {0} 份，共 {1} 份…': 'Adding {0} of {1}…', ' 等': ' and others', '有 {0} 份打不開：{1}{2}。': (c, a, b) => ` ${c} could not be opened: ${a}${b}.`, '已加入 {0} 份文件。{1}': (c, x) => `Added ${n(c, 'document')}.${x}`,
    '正在取回原檔…': 'Fetching the original…', '這台裝置沒有「{0}」的原檔。選擇同一份 PDF 就能接續，翻譯和筆記都還在。': 'The PDF of “{0}” is not on this device. Choose the same file to continue; translations and notes are still here.', '選擇檔案': 'Choose file', '原檔打不開，請重新選擇這份 PDF。': 'The PDF could not be opened. Choose the file again.',

    /* ---- library ---- */
    '書庫，目前是 ': 'Library, now reading ', '最近開啟': 'Last opened', '加入時間': 'Date added', '名稱': 'Name', '檔案大小': 'File size', ' 份文件': ' documents', '「{0}」': '“{0}”', '未分類': 'Unsorted', '{0}已移到「{1}」。': '{0} moved to “{1}”.', '內建範例不能放進資料夾。': 'The built-in sample cannot be put in a folder.', '新資料夾名稱': 'New folder name',
    '，裡面的 {0} 份文件移到未分類': c => `; ${n(c, 'document')} moved to Unsorted`, '已刪除資料夾「{0}」{1}。': 'Folder “{0}” deleted{1}.', '已刪除 {0} 份文件。': c => `Deleted ${n(c, 'document')}.`, '已刪除「{0}」。': 'Deleted “{0}”.', '已救回 {0} 份文件。': c => `Restored ${n(c, 'document')}.`, '已救回。': 'Restored.',
    '內建範例沒有佔用空間，留在這裡就好。': 'The built-in sample takes no space, so it can stay here.', ' {0} 份文件': ' {0} documents', '和 {0} 則筆記': c => ` and ${n(c, 'note')}`, '永久刪除{0}？原檔、翻譯{1}都會消失，無法復原。': (a, b) => `Permanently delete ${a.trim()}? ${/^ \d/.test(a) ? 'The PDFs' : 'The PDF'}${b ? `, translations${b}` : ' and translations'} will be gone for good.`, '已永久刪除 {0} 份文件。': c => `Permanently deleted ${n(c, 'document')}.`, '永久刪除': 'Delete forever',
    '選取的文件': 'Selected documents', '已選 {0} 份': '{0} selected', '救回': 'Restore', '移到資料夾': 'Move to folder', '取消選取': 'Clear selection', '內建範例，2 頁': 'Built-in sample, 2 pages', '，{0} 則筆記': c => `, ${n(c, 'note')}`, '{0} 頁{1}，{2} 天後永久刪除': (a, b, c) => `${n(a, 'page')}${b}, deleted forever in ${n(c, 'day')}`, '讀到第 {0} 頁': 'at page {0}', '還沒開始讀': 'not started', '{0} 頁，{1}{2}': (a, b, c) => `${n(a, 'page')}, ${b}${c}`, '{0}：{1}': '{0}: {1}',
    '書名': 'Title', '選取：': 'Select: ', '重新命名': 'Rename', '資料夾名稱': 'Folder name', '新資料夾': 'New folder', '全部文件': 'All documents', '最近刪除': 'Recently deleted', '在最近刪除裡搜尋': 'Search deleted for ', '搜尋': 'Search ', '{0}「{1}」': '{0}“{1}”', '資料夾改名': 'Rename folder', '刪除資料夾': 'Delete folder', '全部永久刪除': 'Delete all forever', '排序方式': 'Sort by',
    '沒有符合的文件。換個關鍵字試試。': 'No documents match. Try another word.', '這裡是空的。刪除的文件會在這裡保留 {0} 天。': 'Nothing here. Deleted documents are kept for {0} days.', '這個資料夾還是空的。把文件拖到左邊的資料夾上，或按文件右邊的資料夾圖示。': 'This folder is empty. Drag documents onto it, or use the folder icon beside a document.', '文件都分類好了。': 'Everything is sorted into folders.', '還沒有文件。': 'No documents yet.',
    '刪除的文件連同翻譯和筆記保留 {0} 天，之後自動清除。': 'Deleted documents keep their translations and notes for {0} days, then are cleared.', '共 {0} 份文件，原檔 {1}。': (a, b) => `${n(a, 'document')}, ${b} of PDFs. `,
    '翻譯、筆記和標籤都存在這台電腦。換電腦或重灌前，先到右上角選單「匯出備份」。': 'Translations, notes and tags are stored on this computer. Before you change computers or reinstall Windows, use Export backup in the menu at the top right.',
    '翻譯、筆記和標籤存在你的 Claude 帳號下，只有你讀得到。把這個頁面分享給別人時，對方會有自己的空白書庫。': 'Translations, notes and tags are stored under your Claude account and only you can read them. Anyone you share this page with gets their own empty library.',
    '目前翻譯、筆記和標籤只存在這個瀏覽器。登入 Claude 後開啟，就會同步到你的帳號。': 'Translations, notes and tags are stored in this browser only for now. Open the page signed in to Claude to sync them to your account.',
    '搜尋書名': 'Search titles', '開啟 PDF': 'Open PDF', '選擇檔案，或把 PDF 拖進來，一次多份也可以。': 'Choose files or drop PDFs here, several at once if you like.', '資料夾': 'Folders', '關閉書庫': 'Close library',
    '雲端空間已滿，新的內容先存在這台裝置。可以到書庫移除不需要的文件。': 'Cloud storage is full, so new content stays on this device. Remove documents you no longer need from the library.', '暫時無法同步到你的帳號，內容先存在這台裝置。': 'Syncing to your account is not working right now, so content stays on this device.',

    /* ---- built-in sample notes ---- */
    '權重像預算：總和固定為 1，多給這個詞就得少給別的詞。': 'Weights work like a budget: they always sum to 1, so giving one word more leaves less for the others.', '這就是 RNN 的長距離依賴問題？回頭查 LSTM 怎麼緩解。': 'Is this the long-range dependency problem of RNNs? Look up how LSTMs ease it.',

    /* ---- desktop: translation settings ---- */
    '已存到 ': 'Saved to ', '還沒有設定翻譯引擎。照下面的步驟做，大約兩分鐘。': 'No translation engine is set up yet. The steps below take about two minutes.', '這台電腦讀不到之前存的金鑰，請重新貼上一次。': 'The saved key cannot be read on this computer. Paste it again.', '金鑰無效或已停用，請檢查有沒有複製完整，或重新建立一把。': 'The key is invalid or disabled. Check that you copied all of it, or create a new one.', '這台電腦的加密保管功能無法使用，為了安全沒有存下金鑰。': 'Encrypted storage is not available on this computer, so the key was not saved.',
    'Claude API 的點數用完了，請到 Console 儲值，或在翻譯設定換成 Gemini。': 'You are out of Claude API credits. Add some in the Console, or switch to Gemini in Translation settings.', '這把金鑰沒有使用這個服務的權限，請換一把。': 'This key is not allowed to use the service. Try another key.', '你所在的地區目前不能使用這項服務，請換另一個引擎。': 'This service is not available in your region. Try the other engine.', '這個型號已經不能用了，請在下面換一個。': 'This model is no longer available. Choose another one below.',
    '請求太頻繁，等一分鐘再按翻譯。已完成的部分都保留著。': 'Too many requests. Wait a minute and translate again. Finished parts are kept.', 'Gemini 今天的免費額度用完了，台灣時間下午三、四點會重置。急著用的話，可以在翻譯設定換成自己的 Claude 金鑰。': 'Today’s free Gemini quota is used up. It resets at midnight Pacific time. If you are in a hurry, switch to your own Claude key in Translation settings.',
    '翻譯服務暫時忙碌，過一會再按翻譯。已完成的部分都保留著。': 'The translation service is busy. Try again in a while. Finished parts are kept.', '連不上翻譯服務，請檢查網路後再試。': 'Cannot reach the translation service. Check your connection and try again.', '翻譯服務不接受這次的請求。可以換一個型號再試。': 'The service rejected this request. Try another model.', '這一段被翻譯服務擋下來了，常見原因是內容和已出版的文字太像。可以在翻譯設定換另一個引擎試試。': 'The service blocked this paragraph, usually because it is too close to published text. Try the other engine in Translation settings.',
    '你的 Gemini 額度': 'your Gemini quota', '你的 Claude API 點數': 'your Claude API credits', '你的翻譯額度': 'your translation quota', '，': ', ', '目前使用 {0}{1}': 'Using {0}{1}', '還沒設定，從這裡開始': 'Not set up yet. Start here', '（免費額度內不用錢）': ' (free within the quota)', '，粗估約 {0}{1}': ', roughly {0}{1}', '先設定翻譯引擎，就能翻譯自己的 PDF。': 'Set up a translation engine to translate your own PDFs.', '去設定': 'Set up', '翻譯設定': 'Translation settings',
    '有免費額度，先從這裡開始': 'Free quota, start here', '用自己的 API 金鑰，按用量付費': 'Your own API key, pay as you go', '開啟 Google AI Studio，用 Google 帳號登入並同意條款。': 'Open Google AI Studio, sign in with a Google account and accept the terms.', '開啟 AI Studio': 'Open AI Studio', '按「Create API key」建立金鑰，再按複製。第一次使用時，通常已經自動建好一把。': 'Press “Create API key”, then copy it. First-time users usually have one created already.', '回到這裡貼上，按「測試並儲存」。': 'Paste it here and press “Test and save”.',
    '到 Claude Console 登入或註冊。它和 claude.ai 的訂閱分開計費，有訂閱也要另外儲值。': 'Sign in or sign up at Claude Console. It is billed separately from a claude.ai subscription.', '開啟 Console': 'Open Console', '在 Billing 頁買點數。先買最低金額試用就好，買了不能退。': 'Buy credits on the Billing page. Start with the minimum; credits are not refundable.', '開啟儲值頁': 'Open Billing', '在 API keys 頁按「Create key」。金鑰以 sk-ant- 開頭，只會顯示一次，馬上複製。': 'On the API keys page press “Create key”. It starts with sk-ant- and is shown only once, so copy it right away.', '開啟金鑰頁': 'Open API keys',
    '使用中': 'In use', '已設定': 'Ready', '尚未設定': 'Not set up', '貼上 sk-ant- 開頭的金鑰': 'Paste the key that starts with sk-ant-', '貼上 Gemini API 金鑰': 'Paste your Gemini API key', '測試中…': 'Testing…', '{0} 已連線，可以開始翻譯了。': '{0} is connected. You can start translating.', '測試並儲存': 'Test and save', '已連線': 'Connected', '金鑰結尾 {0}，加密存在這台電腦。': 'Key ending in {0}, stored encrypted on this computer.',
    '型號': 'Model', '1 頁': '1 page', '15 頁論文': '15-page paper', '300 頁的書': '300-page book', '關閉翻譯設定': 'Close translation settings', '翻譯引擎': 'Translation engine', '連線': 'Connection', '設定 {0}': 'Set up {0}', '取得 {0}': 'Get a {0}', 'Gemini API 金鑰': 'Gemini API key', 'Claude API 金鑰': 'Claude API key', '重新偵測': 'Check again',
    '免費額度送出的內容，Google 可能會拿去改進產品。未發表的論文或機密文件，請改用付費額度或自己的 Claude 金鑰。': 'Google may use content sent on the free quota to improve its products. For unpublished or confidential documents, use the paid tier or your own Claude key.', '改用自己的 Claude 金鑰': 'Use my own Claude key', '金鑰等於付款權限，不要傳給別人或放上網。建議在 Console 設定每月花費上限。': 'A key can spend your money, so never share it or post it online. Set a monthly spend limit in the Console.',
    '大概要花多少': 'What it costs', '沒有開通付費的專案不會扣錢，用完當天或每分鐘的免費額度就會先停下來。下表是開通付費之後的價格。': 'A project without billing is never charged; it simply stops when the daily or per-minute free quota runs out. The table shows prices after you enable billing.',
    '{0} 的付費價從 {1} 起，輸入調為 {2}、輸出 {3}（每百萬 token）。': ' From {1}, {0} costs {2} for input and {3} for output per million tokens.', '粗估。以密集的雙欄論文計算，一頁約 {0} 個輸入、{1} 個輸出 token；字少的書會更低，模型思考較久時會更高。價格查於 {2}，以官網為準。{3}': 'Rough estimates for a dense two-column paper: about {0} input and {1} output tokens per page. Books with less text cost less; longer model thinking costs more. Prices checked in {2}; the official pages are authoritative.{3}', '2026 年 12 月': 'December 2026',
    '這個月實際用量': 'Actual use this month', '，依牌價約 {0}': ', about {0} at list price', '輸入 {0}、輸出 {1} token{2}': '{0} input and {1} output tokens{2}', '還沒有翻譯': 'Nothing translated yet', '官方價格': 'Official pricing', '查看我的額度': 'My quota', '查看帳單': 'Billing', '翻譯時只會把該頁的文字送到你選的服務，PDF 原檔、筆記和標籤都留在這台電腦。版本 {0}': 'Only the text of the page being translated is sent to the service you choose. PDFs, notes and tags stay on this computer. Version {0}',
  };
})();
