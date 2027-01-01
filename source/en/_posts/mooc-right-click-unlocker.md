---
title: "mooc-right-click-unlocker — Taking Back Right-Click, Selection and Copy on a MOOC Site"
translation_key: mooc-right-click-unlocker
date: 2027-01-01 00:00:04
updated: 2027-01-01
categories:
  - Projects
tags:
  - Browser Extension
  - Chrome
  - JavaScript
  - Tool
  - Privacy
description: "A small Chrome extension for icourse163.org that stops the page from blocking right-click, selection and copy shortcuts, restoring native browser behaviour without network access, a background script or data collection."
---

{% note info %}
Status: maintained (v1.2.0) · Role: solo developer · Code: [public](https://github.com/coderirse/mooc-right-click-unlocker) · Updated: 2026-12
{% endnote %}

On China University MOOC (icourse163.org), some discussion pages, SPOC rubric pages and test lists block the right-click menu, pop up "copying is disabled" when you press `Ctrl+C`, or simply do not let you select text. Once or twice is tolerable. After that it gets annoying.

So I made a tiny Chrome extension that restores the browser's own context menu, text selection and copy shortcuts. It does not edit page content, touch answers or grades, or access the network. And for exams or graded quizzes, follow the course rules — this is not a cheating tool.

![Extension icon: a white open padlock on a blue-purple rounded square](/img/essays/mooc-right-click-unlocker/icon.png)
*Fig. 1: The extension icon — a white open padlock on a blue-purple rounded square. Source: project repository (MIT) [1].*

## How the page eats your right-click

The blocking I ran into came in a few layers:

- Listeners on `contextmenu`, `copy`, `cut` and `selectstart` that call `preventDefault()` or return `false`;
- `keydown` / `keyup` handlers that swallow `Ctrl/⌘ + C/X/A/V` too;
- DOM0 handlers such as `document.oncopy`;
- CSS `user-select: none` so you cannot select anything.

The pop-ups are just the visible part. The real work is the events and styles underneath. Some pages simply do not want you copying a question or a discussion post; that does not mean the content is access-restricted. I only restore native browser interactions — I do not bypass logins, permissions or page data.

## Getting ahead of the site's scripts

The whole extension is one `content.js`. The important parts are **when it runs and which event phase it uses**:

- The manifest sets `run_at: document_start`, so listeners are registered before the site's scripts run;
- `world: "MAIN"` runs the script in the page's main world, which is how it gets to events before the site does (this field requires Chromium 111+) [2];
- `matches` is `*://*.icourse163.org/*`, with `all_frames` and `match_about_blank` enabled to cover same-origin iframes.

Listeners sit on `window` in the capture phase for `contextmenu`, `copy`, `cut`, `selectstart`, and for `keydown` / `keyup` on `Ctrl/⌘ + C/X/A/V` (combinations with `Alt` are left alone). When one fires, the handler only calls `stopImmediatePropagation()` — **not `preventDefault()`**. That stops later listeners on the same target (including the site's handlers) from seeing the event, while leaving the browser default untouched, so the native menu, selection and copy still happen. `stopPropagation()` alone would not be enough: other listeners on the same node would still run.

There are two more layers: eight inline handler properties on `document`, `html` and `body` (`oncontextmenu`, `oncopy`, `oncut`, `onkeydown`, `onkeyup`, `onmousedown`, `onmouseup`, `onselectstart`) are set to `null`; and a `user-select: text !important` rule is injected. On SPA navigation, `hashchange` and `popstate` trigger another pass of style injection and DOM0 cleanup.

Installation is about as simple as it gets: the repo root is the extension, with no build step. Open `chrome://extensions`, enable Developer mode, click "Load unpacked" and pick the root folder. Edge works the same way. After editing `content.js`, hit reload on the extension card and refresh the target page.

## From the forum to the whole site

Version 1.0.0 only worked on discussion pages whose URL hash contained `#/learn/forum`. Version 1.1.0 expanded to all of `icourse163.org`, adding same-origin iframe coverage, the selection rule, and cleanup after route changes. Version 1.2.0 only added icons; the behaviour did not change.

I tested SPOC rubric pages (`#/learn/score`), the test list (`#/learn/testlist`), discussion detail (`#/learn/forumdetail`), and a courseware page (`#/learn/content`, right-click only). I have not individually tested video playback, in-progress exams or quizzes, the personal centre, or other course pages. The same event mechanism suggests they should work, but I have not verified them and will not claim they do.

## Permissions and limits

The manifest requests no `permissions` and no `host_permissions`; the injection scope is declared only through `content_scripts.matches`. There is no background script, no `chrome.*` API call, no network request, no data collection or upload, and no page content edit. In other words, the only permission it has is "run this script inside icourse163.org pages".

A few clear limits:

- It covers only `icourse163.org` and its subdomains; third-party iframes embedded in a page are out of scope.
- Firefox and Safari are untested; Chrome / Edge need Chromium 111+.
- If the site switches to canvas-rendered text, binds handlers inside a Shadow DOM, or blocks a different API, the extension may stop working and need another layer.
- If page text suddenly looks smaller, that is not the extension — it is probably Chrome's site zoom. Press `Ctrl+0` to reset it.
- The repo has no automated test suite: only `node --check content.js`, manifest JSON validation, and manual checks. Page behaviour ultimately has to be checked on the real page.

(An unpacked extension's ID is derived from its local path. If you move or rename the folder, reload it once. If Chrome offers to disable developer-mode extensions at startup, choose to keep it.)

There is no grand design here. It is a few event handlers done right, plus a rule to not touch anything outside that scope. It works, it uninstalls cleanly, and after uninstalling, refreshing the page restores the site's original behaviour. That is enough for me.

## References

[1] lizhichao. mooc-right-click-unlocker[CP/OL]. GitHub, 2026. <https://github.com/coderirse/mooc-right-click-unlocker>. MIT.
[2] Google. Chrome Extensions: Content scripts[EB/OL]. <https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts>.

{% btn https://github.com/coderirse/mooc-right-click-unlocker, View source, fab fa-github %}
