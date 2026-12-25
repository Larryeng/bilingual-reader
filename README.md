# Bilingual Reader

English | [繁體中文](README.zh-TW.md)

Read papers and books side by side with a translation in your language. Point at any phrase and the matching words light up in the same color in both languages, and on the original PDF page.

![An English page on the left and its Chinese translation on the right, with the matching phrase highlighted in both](docs/reader-en.png)

The interface is available in English and Traditional Chinese. It follows your system language, and you can switch at any time from the menu.

You choose the language to translate into: 繁體中文, 简体中文, 日本語, 한국어, English, Español, Français, Deutsch, Português (Brasil), Italiano, Русский, Tiếng Việt, Bahasa Indonesia or ไทย. The reader is built and tested mainly for documents in English. Other languages written with spaces between words, such as French, German, Spanish or Russian, should work too. Documents written in Chinese, Japanese, Korean or Thai are not supported as the original.

## Download

Get the latest version from [Releases](../../releases/latest):

- `BilingualReader-Setup-x.y.z.exe` is the installer and the best choice for most people. It does not need administrator rights.
- `BilingualReader-Portable-x.y.z.exe` runs without installing, but takes a few seconds longer to start.

You need 64-bit Windows 10 or 11. The app is not code-signed, so Windows may show “Windows protected your PC” the first time. Choose **More info**, then **Run anyway**. If you would rather not, you can [build it yourself](#run-or-build-it-yourself).

## Set up a translation engine

The app walks you through this the first time you translate. You can come back to it from **Translation engine and key** in the menu at the top right.

### Gemini (default, has a free quota)

1. Open [Google AI Studio](https://aistudio.google.com/apikey), sign in with a Google account and accept the terms.
2. Press **Create API key** and copy the key.
3. Paste it into the app and press **Test and save**.

The free quota has per-minute and daily limits, and the app simply stops when they run out. **Google may use content sent on the free quota to improve its products.** For unpublished or confidential documents, use the paid tier or Claude.

### Claude (your own key, pay as you go)

1. Sign in or sign up at [Claude Console](https://platform.claude.com). It is billed separately from a claude.ai subscription.
2. Buy credits on the [Billing](https://platform.claude.com/settings/billing) page.
3. On the [API keys](https://platform.claude.com/settings/keys) page press **Create key** and copy the key that starts with `sk-ant-`.
4. Paste it into the app and press **Test and save**.

### What it costs

| Model | 1 page | 15-page paper | 300-page book |
|---|---|---|---|
| Gemini 3.8 Flash, free quota | 0 | 0 | 0 |
| Gemini 3.8 Flash, paid | US$0.021 | US$0.32 | US$6.41 |
| Claude Haiku 5.5 | US$0.003 | US$0.043 | US$0.85 |
| Claude Sonnet 5.6 | US$0.057 | US$0.85 | US$17 |
| Claude Opus 5.6 | US$0.11 | US$1.71 | US$34 |

These are rough estimates for a dense two-column paper, at about 3,500 input and 5,000 output tokens per page. Prices were checked in December 2026; the [Google](https://ai.google.dev/gemini-api/docs/pricing) and [Anthropic](https://platform.claude.com/docs/en/about-claude/pricing) pages are authoritative. The paid price of Gemini 3.8 Flash doubles on January 1, 2027. The settings page shows what you have actually used this month.

## Features

- Three ways to read: the original page beside the translation, paragraph by paragraph, or one paragraph at a time. Two-column papers come out in the right order.
- Highlight a word, a phrase, a sentence or any range you drag, with your own tags and notes.
- A glass magnifier, wheel zoom and dark paper. On a slower computer, set **Effects** to **Light** in the menu.
- Several translation languages for the same document. Each keeps its own translation and glossary, so switching back never costs anything.
- A glossary that keeps your chosen translations consistent on every page.
- A library with folders, search, sorting and multi-select. Deleted documents can be restored for 30 days.
- Export notes or the full bilingual text as Markdown, or back up everything.
- Scanned PDFs can be read into text by AI first, then translated.

Loose text inside figures and formulas, and reference lists, are not translated automatically.

![The library with folders and search](docs/library-en.png)

## Privacy

- PDFs, translations, notes and tags stay on your computer.
- Only the text of the page you translate is sent to the service you choose. For a scanned page, its image is sent.
- Keys are encrypted with the protection built into Windows. They are never written in plain text or shown on screen.
- There is no analytics or tracking.

## Run or build it yourself

You need [Node.js](https://nodejs.org) 22 or later.

```sh
npm ci
npm start          # run from source
npm test           # test the engines against a fake service, no key needed
npm run test:app   # open the real app and walk through it
npm run dist       # build the .exe files into dist/
```

Pushing a tag such as `v1.2.3` makes GitHub Actions test the app on Windows, build it and create a release.

## Project layout

| Path | What it does |
|---|---|
| `app/js/extract.js` | Rebuilds columns, paragraphs and sentences from the PDF and remembers where every character is |
| `app/js/app.js` | Reading view, matching, notes and library |
| `app/js/glass.js` | Refraction and reflections of the liquid glass |
| `app/js/i18n.js`, `app/js/en.js` | Interface languages. To add one, copy `en.js` and translate the values |
| `app/js/desk.js` | Translation settings page |
| `src/engines/` | Translation engines. To add a service, write a file like `gemini.js` and list it in `src/catalog.js` |
| `src/catalog.js` | Models and prices |

## License

[MIT](LICENSE). Third-party components are listed in [THIRD_PARTY.md](THIRD_PARTY.md).

This project is not affiliated with Google or Anthropic.
