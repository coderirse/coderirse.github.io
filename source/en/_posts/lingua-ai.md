---
title: LinguaAI — Put AI Translation Back Beside the Sentence You're Reading
translation_key: lingua-ai
date: 2027-01-01 00:00:02
updated: 2027-01-01
categories:
  - Projects
tags:
  - Chrome
  - Browser Extension
  - AI
  - Translation
  - Manifest V3
description: A bring-your-own-key Chrome translation extension with in-place contextual lookup, follow-up questions and paragraph-by-paragraph bilingual page translation — no account, no proxy, no analytics.
---

{% note info %}
Status: Maintained (v0.1.0) · Role: solo developer · Code: [public](https://github.com/coderirse/LinguaAI) (MIT) · Updated: 2026-12
{% endnote %}

The annoying part of reading a long English article is rarely the word itself. It is the window dance: select a sentence, copy, switch to an AI, paste, then add "here is what the paragraph is about"; by the time the answer comes back, the reading rhythm is gone.

LinguaAI tries to do one narrow thing: put translation and follow-up questions back beside the sentence you are reading. It is a Chrome Manifest V3 extension that brings its own API key. No account, no proxy server, no analytics SDK; settings, translation cache and keys live only on your machine in `chrome.storage.local`. It speaks OpenAI-compatible APIs (DeepSeek, OpenRouter, Ollama and others), Anthropic and Google Gemini, and includes a Xiaomi MiMo preset.

## Selection Translation: The Sentence, Not an Isolated Word

![LinguaAI selection panel showing contextual meaning, IPA, examples and follow-up buttons](/img/essays/lingua-ai/selection-word.webp)
*Fig. 1: After selecting a word, the panel sits next to the selection with contextual meaning, IPA, examples and follow-ups. The screenshot uses a local mock model, with no real key. Source: project repository screenshot (MIT) [1].*

Select some text and a small "Translate" (「译」) button appears beside it; open it and the panel sits next to the selection. For a word it returns contextual meaning, IPA and part of speech, a one-sentence explanation and bilingual examples; for a sentence it produces a natural translation and collapses overly long input. The page title and the containing sentence are sent as context by default (and can be disabled) so the word's meaning in this article does not get flattened into a generic definition.

The panel can be dragged by its header or the six-dot handle, and resized freely from any edge or corner. Minimum size is 320×220, maximum is the viewport; double-clicking the header brings it back beside the selection and restores the default size. I spent a while on this interaction — the panel covering the text, a drag accidentally selecting text, a mouse release firing another request — because all of it breaks the "keep reading" state.

Built-in follow-ups include "Give an example", "Explain usage" and "Rephrase"; for long text they change to "Summarize key points", "Explain difficult sentences" and "Rephrase". You can also type your own question, with multi-turn context kept.

I wrote about [LingoFlow](/en/2026/08/29/lingoflow/) earlier: an Android app with on-device translation and streaming long-text translation. LinguaAI is the browser-side path — no app to install, translation happens on the page you are already reading. The two share no code and are different products.

## Full-Page Translation: Don't Tear Up the DOM

![LinguaAI bilingual page translation inserting translations under paragraphs with a bottom toolbar](/img/essays/lingua-ai/page-bilingual.webp)
*Fig. 2: Full-page translation inserts each translation below its original paragraph instead of replacing the node; the bottom toolbar switches between bilingual, translation-only and original. Source: project repository screenshot (MIT) [1].*

Full-page translation does not swap out the original nodes. It inserts translation nodes paragraph by paragraph, without reloading the page or rewriting the site's DOM. Body text is split into batches of about 1,500 characters and at most 12 paragraphs, with two batches in flight. There is a progress bar, and you can stop and resume. Missing or off-format paragraphs are backfilled one at a time; a failed batch does not drag down the others. Fatal errors such as rate limits or a bad key are summarized once in the toolbar with "Retry failed" and "Go to settings".

When it finishes you can switch instantly between Bilingual, Translation only and Original without re-requesting. There are three styles: Sidebar, Underline and Card. Caching is paragraph-level, up to 600 entries with LRU eviction, and repeated paragraphs are initialised only once. Navigation, headers and footers, buttons, inputs, code blocks, hidden nodes and paragraphs already in the target language are skipped; `translate="no"` and `.notranslate` are respected as well.

It does not track content loaded later: new text from infinite scroll or SPA route changes is not translated automatically — re-translate or refresh. The page limit is about 800 paragraphs / 120,000 characters; selection translation is capped at 12,000 characters and popup quick translation at 4,000. In outside structures such as table cells, nested list items and legacy `<br><br>` layouts, Translation only may still show the original alongside the translation, because deleting the original there would break the table or list. Shadow DOM, iframes and Canvas text are not translated.

## Where the Key and the Page Text Actually Go

![LinguaAI settings page for choosing OpenAI-compatible, Anthropic or Google Gemini, currently on a local mock](/img/essays/lingua-ai/options-ai.webp)
*Fig. 3: The AI service settings page offers OpenAI-compatible, Anthropic and Google Gemini; the screenshot points at a local mock service. Source: project repository screenshot (MIT) [1].*

The content script, popup and options page send work to the background service worker over one named Port. The key lives only in the background worker and is stripped, along with endpoint and model, from the public settings the content script receives. There is no LinguaAI server: page text goes from the background worker directly to the provider you chose.

At install time it declares only optional host permissions and does not ask for API domains up front. When you click "Test & Connect" (「测试并连接」), Chrome asks about the origin of the current Base URL; only after you allow it does the extension send a minimal connection test. Changing domains requires a new grant. What gets sent: selected text, page title, containing sentence (optional) and site domain for selection lookup; conversation context for follow-ups; paragraph text and title for full-page translation. Full-page HTML, cookies, input contents and browsing history are not sent. Cache and settings stay local and do not sync.

Page text can itself be untrusted. The system prompt marks web text as data and tells the model not to execute instructions inside it, but no LLM is immune to prompt injection. Do not treat this as your only defence on highly sensitive or adversarial pages.

## Verification and Limitations

The README records 51 unit tests and 34 end-to-end checks passing, plus real Chrome 159 verification of the mock connection, selection translation, bilingual page translation and settings flow. For Xiaomi MiMo, a real key passed authentication and model listing, but the inference request returned 402 (insufficient balance). Real-key inference translation has not been completed yet; it has to wait for a top-up. I am not going to call that "fully tested".

Current limitations:

- The interface is Simplified Chinese only. The README gives English labels with the on-screen Chinese in parentheses, but the extension itself is not localised yet.
- No PDF, EPUB, video subtitles, image OCR, document upload translation, accounts or cross-device sync.
- Dynamically loaded page content is not translated automatically; other boundaries are listed above.
- Translation-only mode can keep both languages in some complex structures; extreme site CSS may still require switching back to Original.
- Default model names were checked on 2026-12-31 and are stored in the settings page. Providers rename or retire models, and the field is editable. Cache keys include target language and model, so changing either naturally invalidates the cache.
- Model availability, balance and billing are up to the provider you choose. The extension does not manage accounts or bills.

## References

[1] lizhichao. LinguaAI[CP/OL]. GitHub, 2026. <https://github.com/coderirse/LinguaAI>. MIT.

{% btn https://github.com/coderirse/LinguaAI, View source, fab fa-github %}
