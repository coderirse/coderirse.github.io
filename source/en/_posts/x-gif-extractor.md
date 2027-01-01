---
title: "X-GIF-Extraction — X's GIFs Are MP4s, So I Keep Both the Original and a Real GIF"
translation_key: x-gif-extractor
date: 2027-01-01 00:00:03
updated: 2027-01-01
categories:
  - Projects
tags:
  - Browser Extension
  - Chrome
  - JavaScript
  - GIF
  - Privacy
description: "A local-only X GIF extractor: saves the MP4 X actually serves, and can convert it into a real GIF in the browser — no screen recording, no uploads."
---

{% note info %}
Status: maintained (v0.2.0) · Role: solo developer · Code: [public](https://github.com/coderirse/X-GIF-Extraction) · Updated: 2026-12
{% endnote %}

I always assumed a GIF on X was an animated image, until I tried to save one: there was no "Save image as", just a `<video>` element. A quick look at the network panel explained it — X has been serving GIFs as silent MP4s for years. It looks like an animation in the player, while the network tab quietly shows a `.mp4`.

So I built a small browser extension: keep the original file X actually serves, and when a real `.gif` is needed, convert it locally. No screen recording, no uploads, no server of mine in the middle.

![X GIF Extractor popup: MP4 original and GIF (converted locally) selected, with per-item and Save all buttons](/img/essays/x-gif-extractor/popup.png)
*Fig. 1: The X GIF Extractor popup — save the MP4 original, a GIF converted locally, or both. Source: project repository screenshot (MIT) [1].*

## What X's GIF actually is

In a post it is usually a `<video>` pointing at:

```text
https://video.twimg.com/tweet_video/<mediaId>.mp4
```

Regular videos live under `/amplify_video/` or `/ext_tw_video/`, and the extension deliberately ignores those. It only accepts `/tweet_video/`. So "Save MP4 original" gives you the exact bytes from X's CDN — not a screen capture, not a recording, and not something I re-encoded.

## Two formats, three choices

Version 0.1.0 only saved MP4s; 0.2.0 added local GIF conversion. The popup now lets you tick:

- **MP4 original**: download the file from X's CDN untouched;
- **GIF (converted locally)**: turn that MP4 into a real GIF in the browser;
- or both, saving two files for one item.

With one format selected, a single save opens Save As. With both formats (or with **Save all**), files go straight to the browser's Downloads folder instead of stacking dialogs. The format preferences stay in the extension's own local storage.

## Why not bundle ffmpeg?

The easy answer would be `ffmpeg.wasm`, but I did not go that way. The maintained `@ffmpeg/core` builds are roughly 25–125 MB unpacked, and newer versions bring GPL-2.0-or-later obligations (some builds even enable nonfree code). This project is MIT. Carrying a binary that large just to convert a GIF did not feel like a good trade.

The built-in path uses Chrome's native H.264 decoder for decoding and `modern-gif` 2.1.0 for encoding[2]. The encoder ships with the extension, is around 32 KB, and is MIT-licensed. It runs in an MV3 offscreen document, with no remote code and no ffmpeg binary. The price is a fixed profile: 15 fps, up to 255 colours, no dithering, infinite loop, at most 1,800 frames (120 seconds at 15 fps), and a 200 MiB input limit.

On the reference clip — 480×640, about 8 seconds — the original MP4 is 271,439 bytes. Built-in conversion in Chrome 159 produced 4,767,873 bytes, 120 frames, 8.000 seconds, infinite loop. The ffmpeg CLI[3] `quality` profile on the same clip produced 8,040,759 bytes with sierra dithering. They are different encoder profiles; do not expect byte-identical output.

There is also an optional Python/ffmpeg CLI with `quality` and `wechat` profiles. The `wechat` profile drops to 96 colours, 15 fps, and no dithering; on the sample it produces 4,788,741 bytes (about 4.57 MiB). That is one compromise picked from 19 encoding combinations recorded in the project, not an official WeChat spec, and it may not fit every WeChat version. The extension itself does not use ffmpeg or call fxtwitter at all. Only the optional fetch script talks to the fxtwitter API[4].

## Security boundaries and privacy

The extension scans the current X page only when you click it. It reads the `<video>` elements already rendered on the page and nearby tweet metadata (author, post link, text excerpt) to build the list and filenames. Page content is not sent to the developer. There is no analytics SDK or remote logging. Poster thumbnails load directly from `pbs.twimg.com`, and originals download directly from `video.twimg.com` to your browser; there is no proxy server in between.

The checks I care about:

- Only `https://video.twimg.com/tweet_video/<id>.mp4` is accepted; other hosts, ports, credentials, and paths are rejected, while query strings and fragments are discarded.
- The service worker re-validates the URL and filename before downloading, and filenames are reduced to safe ASCII characters.
- A locally generated GIF must be a `blob:chrome-extension://<id>/...` URL created by the extension's own offscreen document; arbitrary `http:`, `data:`, and `blob:` URLs are not accepted.
- Blobs are released after download or interruption, with a 10-minute fallback cleanup; the offscreen document closes after 30 seconds idle.

Permissions are limited to `activeTab`, `scripting`, `downloads`, `offscreen`, and the `x.com` / `twitter.com` sites. Fetching the MP4 directly from `video.twimg.com` for conversion needs no extra host permission because that CDN allows cross-origin requests; the extension does not request access to any other sites.

## Where it falls short

- It only lists GIFs already loaded on the page. X lazy-loads media: scroll until the GIF appears, then click **Rescan**.
- It only handles GIF media under `/tweet_video/`; regular videos are ignored.
- If X changes its tweet DOM, the scanner (`extractItemFromVideo` in `src/shared.js`) may need an update.
- Chrome / Edge 116+ is required (`offscreen.hasDocument()` needs it). Firefox and Safari are untested and unpackaged.
- Built-in conversion is fixed at 15 fps with no dithering. For source frame rate or finer control, use the ffmpeg scripts in the repo.
- The repo has 22 Node unit tests, syntax checks, and CI, but real-world DOMs change. Tools like this need maintenance.
- Downloading media may be subject to copyright and X's terms. Only save what you have the right to use.

My main takeaway: next time someone asks how to save a GIF from X, do not reach for a screen recorder first. Check what file X is actually serving. The original is already there — just in a different wrapper.

## References

[1] lizhichao. X-GIF-Extraction[CP/OL]. GitHub, 2026. <https://github.com/coderirse/X-GIF-Extraction>. MIT.
[2] qq15725. modern-gif[CP/OL]. GitHub, 2026. <https://github.com/qq15725/modern-gif>. MIT.
[3] FFmpeg. FFmpeg[CP/OL]. <https://ffmpeg.org/>.
[4] FxEmbed. FxEmbed / fxtwitter API[EB/OL]. GitHub, 2026. <https://github.com/FxEmbed/FxEmbed>.

{% btn https://github.com/coderirse/X-GIF-Extraction, View source, fab fa-github %}
