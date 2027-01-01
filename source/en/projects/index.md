---
title: Projects
date: 2024-01-01 00:00:02
type: projects
description: lizhichao's project portfolio — Android tools and AI agents
aside: true
---

## Selected Work

{% note info %}
These are projects I built independently or contributed to deeply as part of a team. Each entry lists status, my role and whether the code is public — so it is clear what I built and what I only read.
{% endnote %}

### BeikeSchedule — USTB Timetable App

Personal project · Maintained · Solo · Code public

A USTB timetable app with one-tap import from the academic system, teaching-week calendar mapping, week view and class reminders. Credentials are entered only in the system WebView; the app does not read or store them.

[Read post](/en/2026/08/29/beike-schedule/) · [Code](https://github.com/coderirse/BeikeSchedule) · [APK](https://github.com/coderirse/BeikeSchedule/releases)

---

### LingoFlow — AI Translation and Learning App

Personal project · Maintained · Solo · Code public

On-device ML Kit translation, streaming LLM translation for long text and Merriam-Webster lookup. API keys stay on the device.

[Read post](/en/2026/08/29/lingoflow/) · [Code](https://github.com/coderirse/LingoFlow) · [APK](https://github.com/coderirse/LingoFlow/releases)

---

### BaseConversion — Programmer's Base Converter

Personal project · Maintained · Solo · Code public

A local, ad-free Android base converter with four linked bases, two's complement and IEEE 754 bit patterns. The only network call checks for updates.

[Read post](/en/2026/08/29/base-conversion/) · [Code](https://github.com/coderirse/BaseConversion) · [APK](https://github.com/coderirse/BaseConversion/releases)

---

### Net-USTB — One-Tap Campus Network Login

Personal project · Maintained · Solo · Code public

A third-party Android client for the USTB campus network (Dr.COM ePortal 4.x), with one-tap login/logout and AES-256-GCM credential storage.

[Read post](/en/2026/07/12/net-ustb/) · [Code](https://github.com/coderirse/Netconnect_tool)

{% note warning %}
Campus network tools are for personal learning only and are not affiliated with the university. Follow your school's network and information system rules.
{% endnote %}

---

### Reps — Timetable, Academics, Campus Network and Quizzes

Personal project · Maintained (1.0.7) · Solo · Not open source

An Android campus tool that began as an offline quiz app: timetable with home-screen widgets, academic queries, USTB campus network usage, plus quiz banks with images, cloud backup and several practice modes. Campus features currently target USTB; not an official university app.

[Read post](/en/2026/10/23/reps-offline-quiz/) · [APK](https://api.caeamer.com/downloads/reps/reps-1.0.7.apk)

---

### DSH Mobile Remote

Personal project · Available (v1.2) · Solo · Not open source

Connects the DSH desktop app at home to a phone: QR pairing, TLS pinning, LAN or Tailscale access, with sessions, messaging, model switching and approvals.

[Read post](/en/2027/01/01/dsh-app/)

---

### Zotero Full-PDF Translate

Personal project · Maintained · Solo · Code public

Translates a whole PDF inside Zotero into a layout-preserving bilingual PDF, using your own LLM API key with a local engine.

[Read post](/en/2026/10/23/zotero-fulltext-pdf-translate/) · [Code](https://github.com/coderirse/zotero-fulltext-pdf-translate) · [XPI](https://github.com/coderirse/zotero-fulltext-pdf-translate/releases)

---

## Tools and Small Projects

### WinSnap — Windows Screenshot and Annotation

Personal project · Maintained (1.1.0) · Solo · Code public (MIT)

A Windows screenshot tool in a single exe of about 1.16 MiB: region and window capture, annotations, mosaic and magnifier, 165Hz tuning and hotkey fallback — no Electron, no network.

[Read post](/en/2027/01/01/win-snap/) · [Code](https://github.com/coderirse/Win-snap) · [Download](https://github.com/coderirse/Win-snap/releases)

---

### LinguaAI — AI Translation Beside the Text

Personal project · Maintained (0.1.0) · Solo · Code public (MIT)

A Chrome MV3 extension for selection translation with context, paragraph-by-paragraph bilingual page translation and follow-up questions. Bring your own API key; keys and cache stay on the device.

[Read post](/en/2027/01/01/lingua-ai/) · [Code](https://github.com/coderirse/LinguaAI)

---

### X-GIF-Extraction — Save GIFs from X

Personal project · Maintained (0.2.0) · Solo · Code public (MIT)

Saves the original file behind a GIF on X — actually a silent MP4 — and can convert it locally to a real GIF in the browser. Strict URL allow-list; page content is never uploaded.

[Read post](/en/2027/01/01/x-gif-extractor/) · [Code](https://github.com/coderirse/X-GIF-Extraction)

---

### MOOC Right-Click Unlocker — Restore Context Menus and Copy

Personal project · Maintained (1.2.0) · Solo · Code public (MIT)

Restores the context menu, text selection and copy shortcuts blocked on icourse163.org pages. Zero dependencies, no network, and it does not modify page content.

[Read post](/en/2027/01/01/mooc-right-click-unlocker/) · [Code](https://github.com/coderirse/mooc-right-click-unlocker)

---

### MemeCollector — QQ/WeChat Sticker Collector

Customized from OhMyMeme · Maintained · Solo · Code public (GPL-3.0)

A fork of OhMyMeme: detects QQ/WeChat stickers by content and preserves the original bytes — no re-encoding of GIF/animated WebP. Includes a security audit of the fork itself with 10 fixes. Upstream attribution and the change boundary are in the post.

[Read post](/en/2026/11/11/meme-collector/) · [Code](https://github.com/coderirse/meme_sctaping) · [Download](https://github.com/coderirse/meme_sctaping/releases)

---

### WatchDog — AI API Balance Monitor

Personal project · Maintained · Solo · Code public

Monitors API balance and monthly usage across DeepSeek, Kimi, Zhipu GLM and SiliconFlow.

[Read post](/en/2026/07/12/watchdog/) · [Code](https://github.com/coderirse/WatchDog) · [APK](https://github.com/coderirse/WatchDog/releases)

---

### ScientificCalculator — Kotlin Compose Calculator

Personal project · Maintained · Solo · Code public

Expression evaluation, equation solving and matrix operations using Shunting-yard plus recursive descent parsing.

[Read post](/en/2026/07/12/scientific-calculator/) · [Code](https://github.com/coderirse/ScientificCalculator) · [APK](https://github.com/coderirse/ScientificCalculator/releases)

---

### Trailmap — My Travel Map

Personal project · Maintained · Solo · Code public

An interactive travel map built with Leaflet.js. All data lives in `locations.json`; pushing deploys it automatically.

[Read post](/en/2026/08/29/trailmap/) · [Code](https://github.com/coderirse/trailmap)

---

### llmhub — Self-Hosted LLM Gateway

Personal project · Maintained · Solo · Code public

Connects a local GPU Ollama instance to a cloud gateway through a reverse tunnel, exposing an OpenAI-compatible API with cloud fallback.

[Read post](/en/2026/10/23/llmhub-self-hosted-gateway/) · [Code](https://github.com/coderirse/llmhub)

---

### ShowWe — WeChat Mini-Program Community

Personal project · Maintained · Solo · Not open source

A community mini-program on WeChat Cloud Development: posts, comments, likes, direct messages, notifications and multi-level caching.

[Read post](/en/2026/07/12/showwe/)

---

### Sourcehub — Digital Content Store Demo

Course/demo project · Archived · Solo · Code public

A demo Android digital-content store: accounts, cart, simulated payment and background downloads. All payments are simulated; sample content is for demonstration only.

[Read post](/en/2026/07/12/sourcehub/) · [Code](https://github.com/coderirse/Sourcehub)

---

### Life Assistant — Tauri Desktop App

Personal tool · Maintained · Solo · Not open source

A desktop app for my own planning, development, fitness, meals, games and backups. It works fully offline except for the GitHub module.

[Read post](/en/2026/08/29/life-assistant/)

---

### Knight Errant — Top-Down Twin-Stick Roguelike Prototype

Personal project · Prototype (milestone 8) · Solo · Code public

A Godot 4.7.2 prototype with procedural 5×5 grid floors, two-phase bosses, shields and meta-progression, plus an in-game tuning console. The README records 211 assertions; the art comes from CC0 assets.

[Read post](/en/2027/01/01/knight-errant/) · [Code](https://github.com/coderirse/knight-errant)

---

## In Progress

### Countdown App — Product and Technical Design

In progress · Solo · Not yet coded

A countdown/count-up tool built around a home-screen widget. The PRD v0.1 and technical design are done; the skeleton is ready.

[Read post](/en/2026/08/29/countdown/)

---

## Open Source Notes

Projects I have read or deployed — **not mine**. Each note lists the original author and repository, and focuses on the design and my own judgement.

- [AI Agents Stock](https://github.com/oficcejo/aiagents-stock) — multi-agent stock analysis · [note](/en/2026/06/13/ai-agents-stock/)
- [Academic Research Skills](https://github.com/Imbad0202/academic-research-skills) — research pipeline for Claude Code · [note](/en/2026/06/13/academic-research-skills/)
- [awesome-claude-code](https://github.com/hesreallyhim/awesome-claude-code) — a map of the Claude Code ecosystem · [note](/en/2026/07/12/awesome-claude-code/)
- [Hermes Agent](https://github.com/NousResearch/hermes-agent) — an agent that builds its own skills · [note](/en/2026/06/13/hermes-agent/)
- [tinygrad](https://github.com/tinygrad/tinygrad) — a deep learning framework you can read · [note](/en/2026/07/12/tinygrad/)
- [Warp](https://github.com/warpdotdev/warp) — turning the terminal into an agent workbench · [note](/en/2026/07/12/warp-terminal/)
- [BilibiliSponsorBlock](https://github.com/hanydd/BilibiliSponsorBlock) — a discontinued Bilibili sponsor-skipping extension; a local 0.18.0 reconstruction with a self-hosted backend (unofficial, not redistributed) · [note](/en/2027/01/01/bilibili-ad-block/)

---

## This Site

Built with Hexo 8.x and the Butterfly theme, deployed on GitHub Pages, with an editorial/magazine visual layer on top. Source: [coderirse.github.io](https://github.com/coderirse/coderirse.github.io).
