# 論文對照閱讀器

[English](README.md) | 繁體中文

把論文和書變成一段一段的雙語對照。指到任何一個詞組，原文和譯文會一起亮起同一個顏色，PDF 原稿上也會標出它在哪裡。

![左邊是英文原稿，右邊是中文譯文，對應的詞組在兩邊同時亮起](docs/reader-zh.png)

介面有繁體中文和英文，會跟著系統語言，也可以隨時從選單切換。

可以選擇要翻譯成哪一種語言：繁體中文、简体中文、日本語、한국어、English、Español、Français、Deutsch、Português (Brasil)、Italiano、Русский、Tiếng Việt、Bahasa Indonesia、ไทย。閱讀器主要針對英文文件設計和測試，其他用空格分詞的語言，例如法文、德文、西班牙文、俄文，應該也能用。原文是中文、日文、韓文或泰文的文件目前不支援。

## 下載

到 [Releases](../../releases/latest) 下載最新版：

- `BilingualReader-Setup-x.y.z.exe`：安裝版，建議用這個。不需要系統管理員權限。
- `BilingualReader-Portable-x.y.z.exe`：免安裝版，每次開啟要多等幾秒。

需要 64 位元的 Windows 10 或 11。程式沒有付費的數位簽章，第一次開啟時 Windows 可能會顯示「Windows 已保護您的電腦」，按「其他資訊」再按「仍要執行」就能開啟。不放心的話，可以[自己從原始碼打包](#自己執行或打包)。

## 設定翻譯引擎

第一次按翻譯時，程式會帶你設定。也可以從右上角選單的「翻譯引擎與金鑰」進去。

### Gemini（預設，有免費額度）

1. 開啟 [Google AI Studio](https://aistudio.google.com/apikey)，用 Google 帳號登入並同意條款。
2. 按「Create API key」，複製金鑰。
3. 貼到程式裡，按「測試並儲存」。

免費額度有每分鐘和每天的上限，用完就會先停下來。**免費額度送出的內容，Google 可能會拿去改進產品**，未發表的論文或機密文件請改用付費額度或 Claude。

### Claude（用自己的金鑰，按用量付費）

1. 到 [Claude Console](https://platform.claude.com) 登入或註冊。它和 claude.ai 的訂閱分開計費。
2. 在 [Billing](https://platform.claude.com/settings/billing) 頁買點數。
3. 在 [API keys](https://platform.claude.com/settings/keys) 頁按「Create key」，複製 `sk-ant-` 開頭的金鑰。
4. 貼到程式裡，按「測試並儲存」。

### 大概要花多少

| 型號 | 1 頁 | 15 頁論文 | 300 頁的書 |
|---|---|---|---|
| Gemini 3.8 Flash（免費額度內） | 0 | 0 | 0 |
| Gemini 3.8 Flash（付費） | US$0.021 | US$0.32 | US$6.41 |
| Claude Haiku 5.5 | US$0.003 | US$0.043 | US$0.85 |
| Claude Sonnet 5.6 | US$0.057 | US$0.85 | US$17 |
| Claude Opus 5.6 | US$0.11 | US$1.71 | US$34 |

這是粗估：以密集的雙欄論文計算，一頁約 3,500 個輸入、5,000 個輸出 token。價格查於 2026 年 12 月，以 [Google](https://ai.google.dev/gemini-api/docs/pricing) 和 [Anthropic](https://platform.claude.com/docs/en/about-claude/pricing) 的官網為準。Gemini 3.8 Flash 的付費價從 2027 年 1 月 1 日起會變成兩倍。設定頁會顯示你這個月的實際用量。

## 功能

- 三種看法：原稿配譯文、逐段對照、一次只看一段。雙欄論文會照正確順序排好
- 單字、詞組、整句或自由拖曳的螢光標記，加上自訂標籤與筆記
- 玻璃放大鏡、滾輪縮放、深色紙張。電腦較慢時，可以在選單把「畫面效果」改成「流暢」
- 同一份文件可以翻成多種語言，各自保存譯文和術語表，換回來不用重新翻譯
- 術語表：選定的譯法會沿用到後面每一頁
- 書庫：資料夾、搜尋、排序、多選。刪除後 30 天內可以救回
- 筆記和中英對照全文可以匯出成 Markdown，也能匯出整份備份
- 掃描版 PDF 可以先讓 AI 讀成文字再翻譯

圖表、公式裡的零碎文字和參考文獻不會自動翻譯。

![有資料夾和搜尋的書庫](docs/library-zh.png)

## 隱私

- PDF 原檔、譯文、筆記和標籤都留在你的電腦。
- 翻譯時，只有該頁的文字會送到你選的服務。掃描頁會送出該頁的影像。
- 金鑰用 Windows 內建的加密保管，不會寫成明文，也不會出現在畫面上。
- 沒有任何統計或追蹤。

## 自己執行或打包

需要 [Node.js](https://nodejs.org) 22 以上。

```sh
npm ci
npm start          # 直接執行
npm test           # 用假的服務測試翻譯引擎，不需要金鑰
npm run test:app   # 開啟真正的程式走一遍
npm run dist       # 打包成 exe，結果在 dist/
```

推送 `v1.2.3` 這種標籤時，GitHub Actions 會在 Windows 上測試、打包，並建立 Release。

## 程式結構

| 路徑 | 內容 |
|---|---|
| `app/js/extract.js` | 從 PDF 還原欄位、段落、句子，並記住每個字的位置 |
| `app/js/app.js` | 閱讀畫面、對應標示、筆記與書庫 |
| `app/js/glass.js` | 液態玻璃的折射與反光 |
| `app/js/i18n.js`、`app/js/en.js` | 介面語言。要新增語言，複製 `en.js` 再翻譯內容 |
| `app/js/desk.js` | 翻譯設定頁 |
| `src/engines/` | 翻譯引擎。要接新的服務，照 `gemini.js` 寫一個檔案，再加進 `src/catalog.js` |
| `src/catalog.js` | 型號與價格表 |

## 授權

[MIT](LICENSE)。使用的第三方元件見 [THIRD_PARTY.md](THIRD_PARTY.md)。

本專案與 Google、Anthropic 沒有關係。
