---
title: "BilibiliSponsorBlock 0.18.0, Locally Revived: Wiring a Discontinued Extension to My Own Backend"
translation_key: bilibili-ad-block
date: 2027-01-01 00:00:05
updated: 2027-01-01
categories:
  - Open Source Notes
tags:
  - Browser Extension
  - Open Source
  - TypeScript
  - Node.js
  - Bilibili
description: Restoring BilibiliSponsorBlock 0.18.0 from a public mirror and writing a local-compatible backend for it. Not the official version and not my original project; a record of the upstream boundary, my backend, what I verified and why I am not distributing it.
---

{% note info %}
Status: usable locally (unofficial reproduction, local research only) · Role: upstream source recovery + local backend adapter (not the original author) · Code: not publicly distributed · Updated: 2026-12
{% endnote %}

The bad news first: I did not write BilibiliSponsorBlock. It was a Bilibili skip-assistant maintained by hanydd[1]. After it was discontinued, the original repository was left with a notice only, and the author explicitly asked that the project not be redistributed or passed around. The complete, buildable 0.18.0 worktree came from etherfun's public mirror[2]; further upstream, the original idea comes from ajayyy's SponsorBlock[3]. This post will not include an installer, a download button or a public repository link, and I would rather people did not treat the source as something to recirculate.

So why write about it? Because once the official service went away, the extension lost the core of what it did — fetching segments, submitting and voting — while the protocol, rules and UI logic are still there. Restoring it to run locally and wiring it to a backend I wrote turned out to be a useful study: what comes from upstream, what I added, and where it is still only a shell.

Every "I did" below refers only to the local baseline restoration, the self-hosted compatible backend, the test adaptations and the documentation[4]. The skip scheduler, rules engine, player UI and page logic in 0.18.0 belong to the original author and upstream contributors.

![Local reproduction architecture: the Bilibili page, the extension background worker and a local-compatible backend on 127.0.0.1:9876](/img/essays/bilibili-ad-block/architecture-en.svg)
*Fig. 1: The local setup — the 0.18.0 baseline handles page-side logic; the new pieces are a local-compatible backend and loopback defaults. Source: author's own (CC BY-NC-SA 4.0) [4].*

## Keeping the 0.18.0 boundary intact

The original `hanydd/BilibiliSponsorBlock` repository sat at `660e19b` when I checked it, with only a discontinuation notice, no tags and no source history. The parent commit `97899fd` in `etherfun/BilibiliSponsorBlock` still held the full 0.18.0 worktree — around 491 files and 86,000 lines. The local root commit imports that baseline as-is; everything after it is a new local history. GPL-3.0 and `LICENSE-APPSTORE.txt` stay with the baseline.

0.18.0 already had more than I remembered: automatic skipping or muting for 12 categories (`sponsor`, `selfpromo`, `intro`, `outro`, `poi`, `full` and so on), progress-bar previews, skip prompts and undo, manual submission and voting, contribution stats and leaderboards, Bilibili-to-YouTube porting, CID migration, regex rules for promos in dynamic posts and comments, and a switch between the old and new skip engines. It is a client that already went through plenty of real-world use. I am not here to rewrite it.

My changes stay deliberately at the edges:

- **Loopback by default**: `config.json` now points `serverAddress` at `http://127.0.0.1:9876`, the mirror list is empty, and the manifests gain host permissions for local addresses.
- **A new `server/`**: a Node.js compatible backend with no third-party runtime dependencies, API tests and a small HTML status page.
- **Removing links to the dead service**: the popup, contributions page and options page point their "service home / leaderboard / service status" links at the current data server instead; the help page is rewritten and donation/official-site links are removed.
- **Source and verification notes**: `docs/provenance.md` records where every repository came from, and `docs/verification.md` records what was tested and what was not.

Existing browser preferences do not migrate automatically. If you already have an old server preference, change the primary server to `http://127.0.0.1:9876` under Settings → Advanced, or clear the extension data and install it again.

## A backend, not a mock

The local backend listens on loopback only and stores its data in `server/data/db.json`. Its job is not to return a handful of fake JSON blobs; it implements the `/api/*` calls the extension actually makes, so segment queries, auto-skip, submission, voting, user info, contribution stats and video porting can complete a local loop.

Some details look small until you realise the extension will not work without them:

- Segment lookup uses the first four lowercase hex characters of `sha256(BVID)` as the hash prefix; `lockCategories` uses a prefix of `sha256("BV+cid")`.
- A submission returns a 65-character lowercase hex UUID; `full` uses `[0,0]` and `poi` uses `[t,t]`; duplicate submissions return 409, an oversized body returns 413, and dangerous keys return 400.
- Voting twice on the same `(UUID, userID)` returns 405; a 403 from `warnUser` must start with a specific English sentence, or the extension will not show the warning popup.
- The raw `userID` travels with the request but only the public ID derived from 5,000 SHA-256 iterations is stored. Query strings are not logged, so user IDs and names do not leak into logs by accident.

Storage is a single-process JSON file: writes enter a serial queue, modify a copy in memory, go to a temporary file and replace the database with an atomic `rename` before the new state is published. One test fires eight concurrent writes and then reloads the file to confirm nothing was lost. The BVIDs in the demo seed point to real, accessible videos, but the timings, categories, play counts, contribution calendars and community rankings are all synthetic — **they are not the real sponsor positions in those videos and not real community rankings**. To start empty, use `reset.mjs --empty`.

The security boundary is part of the design: there is no login or authentication, so the backend is only for a trusted local machine. CORS allows extension origins and localhost/127.0.0.1; request bodies default to 64 KiB; dangerous keys are rejected and field types and ranges are validated. It makes no outbound network calls and loads no remote code. Exposing it publicly or turning it into a multi-user service would mean adding TLS, authentication, rate limits, moderation and a real database — this JSON store is not that.

## What I actually verified

The environment was Windows, Node.js 24.18, Playwright 1.60 with Chromium 148; Chrome 159 could load the build as well. Actual results:

- **73 extension test suites / 795 tests pass**, including four new tests for the local defaults;
- **11 backend integration tests pass**, covering seed lookup, submission validation and deduplication, voting, users and warnings, porting, CID migration, contribution stats, concurrent writes and persistence;
- With the built extension in real Chromium and the real local backend, **three end-to-end cases pass**: auto-skip from 12 s to 28 s and view reporting, the contributions page reading real local data, and recording `[10,20]` in the player then submitting it;
- The production build succeeds. The offline page suite has 233 cases, but I did not run all of them: I ran five high-value specs, **43/43 passed**, and I am not going to call that "233 passing".

I left two things out for concrete reasons. The upstream `contributions.local.spec.ts`, written for the defunct service, contains an assertion whose text does not match what the 0.18.0 source renders, and its refresh-and-scroll assumptions depend on the old backend's data shape. The real-Bilibili, real-network `submission-server.real.spec.ts` is outside an offline acceptance run anyway. The first is recorded as an upstream difference; the second should not be disguised as a local closed loop.

## What it can and cannot do

What works: with the extension loaded locally and pointed at the self-hosted backend, auto-skip and mute, submitting new segments, voting and category corrections, contribution statistics and porting all complete. As a base for studying the extension's contracts, running protocol experiments or building a personal data pipeline, it is usable.

The gaps are real, though:

1. **There is no real data.** The official service and data downloads are gone, and the default seed is synthetic. Out of the box it can demonstrate a fake 12 s → 28 s skip, not actually skip an ad in a video. Turning it into a usable product would require data sourcing, moderation, anti-abuse, bans and reporting.
2. **OTA does not work over local HTTP.** The extension requires HTTPS for OTA, so although the local backend can return the bundled rules and the current origin, the extension falls back to rules packed in the build.
3. **It is not a multi-user service.** There is no authentication, only a single-process JSON store, no admin UI, and `updatePortedSegments` does not actually fetch YouTube segments. Exposing the port to the public internet would be irresponsible.
4. **Do not mistake it for an official release.** The code is GPL-3.0, but the original author's discontinuation notice also asks that it not be redistributed. I have not uploaded a public repo, published it to any store or distributed an installer. A real public release would require contacting the author first, replacing the name and icons, honouring GPL obligations, and rewriting the privacy notice. This is not legal advice; it is why I am not doing that now.

## What I take away

Restoring a discontinued project locally is less romantic than it sounds. The real work is reading what requests the extension actually sends, which missing fields fail silently, and which tests only look green. The code runs, but that does not make it an operable product again: without data, a community and governance, it is a structurally complete shell.

The author's request not to redistribute also reminded me that being able to reproduce something and being appropriate to publish it are different questions. So this post discusses the implementation and its limits and offers no download. The useful part for me was understanding the protocol of a dead client, not ending up with one more extension to install.

## References

[1] hanydd. BilibiliSponsorBlock[CP/OL]. GitHub, 2026. <https://github.com/hanydd/BilibiliSponsorBlock>. GPL-3.0.
[2] etherfun. BilibiliSponsorBlock[CP/OL]. GitHub, 2026. <https://github.com/etherfun/BilibiliSponsorBlock>. GPL-3.0.
[3] ajayyy. SponsorBlock[CP/OL]. GitHub, 2026. <https://github.com/ajayyy/SponsorBlock>. GPL-3.0.
[4] lizhichao. BilibiliSponsorBlock 0.18.0 Local Reproduction: Provenance, Audit and Verification Notes[Z]. Local research repository (not publicly distributed), 2026.
