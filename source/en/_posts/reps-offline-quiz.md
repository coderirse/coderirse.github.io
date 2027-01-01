---
title: Reps — Timetable, Academics, Campus Network and Quizzes in One Android App
translation_key: reps
date: 2026-10-23 00:00:01
updated: 2027-01-01
categories:
  - Projects
tags:
  - Android
  - Kotlin
  - Jetpack Compose
  - Campus
  - Education
description: "An Android campus tool that began as an offline quiz app: timetable with home-screen widgets, academic queries, USTB campus network usage, plus quiz banks with images, cloud backup and several practice modes. Current stable release: 1.0.7."
---

{% note info %}
Status: Maintained (stable 1.0.7) · Role: solo developer · Code: not open source · Updated: 2027-01
{% endnote %}

I first published this post on 23 October, when Reps did one thing — quizzes — and was still a 0.x beta. Two months later the bottom bar has four tabs — **Timetable / Quiz / Academics / Me**. I rewrote the post for **1.0.6 (63)** on 27 December; **1.0.7 (66)** followed on the 29th with wrong-answer sorting, persisted weighted-course choices and revisions to the Xi Gai question bank. This is the 1.0.7 version.

If you want to try it, [the 1.0.7 APK is here](https://api.caeamer.com/downloads/reps/reps-1.0.7.apk); it needs Android 8.0 or later. The campus login and campus network features currently target USTB (University of Science and Technology Beijing) only.

## Quizzes are still the core

The core hasn't changed: **put a question bank on your phone and practise offline; login and cloud banks are a separate matter.** What changed is where banks come from and the details of practising.

- **Local import**: plain-text banks are still CSV, with UTF-8 / GBK / GB18030 auto-detection, a preview before import and row-level errors. Image banks now come as a `.zip` or `.repsbank` package (`questions.csv` + `images/`) that you don't need to unzip yourself; images can appear in the stem, options or explanation, and questions now carry tags, source and difficulty.
- **Built-in bank**: 390 metalworking internship questions, ready offline after install. If you don't want it, delete it from the bank card menu and fetch it again from Cloud banks later.
- **Cloud banks**: free banks are ready to download; paid ones unlock with an activation code. A bank can be updated in place, keeping its history, wrong answers, favourites and notes. The catalogue currently has Mao Gai (783 questions, the Xuexitong set) and Xi Gai (1,722 questions), both free after login. **Mao Gai v2.0 (752 questions) has been taken down**: it can no longer be downloaded, but a copy already imported locally still works. Xi Gai's 1,722 questions received a full revision in 1.0.7: 29 stems, options or explanations were corrected; this pass changed wording only, leaving question numbers, types and answers unchanged. The answer correction for question 733 (ABCD → ABD) from 1.0.6 also remains. Imported copies can tap "Update available" in Cloud banks to update in place and keep their study records.
- **Practice modes**: study, mock exam, wrong-answer practice and favourites. Study mode switches freely between showing the answer and answering with instant feedback without losing your place. Custom papers let you set per-type quotas, order or random selection, and a countdown.
- **Wrong-answer book and review**: mistakes are collected automatically and only count as mastered after two consecutive correct answers in wrong-answer practice; you can also mark them manually. In wrong-answer practice you can switch freely between showing the answer and answering instantly — browsing alone doesn't increase the mastery count. Since 1.0.7 you can sort by most recently wrong, total wrong count, question type and chapter, in ascending or descending order; chapters use natural number ordering, so chapter 10 does not sort ahead of chapter 2.
- **Sessions and review**: the app saves on every question, periodically and when it goes to the background. One bank can hold several unfinished sessions, each resumable by mode and progress. The results page shows accuracy, correct/wrong counts and time, toggles between Wrong and All, and expands each question to show the full stem, images, options, your answer, the correct answer and the explanation.
- **The rest**: favourites, notes, answer vibration, and past papers or revision materials saved to the public `Download/Reps/` folder.

The Quiz tab now has a row of tabs: **Banks / Wrong / Favourites / History / Materials**.

## Timetable, academics and campus network

These arrived in December. The principle is the same as for quizzes: keep what can stay on-device on-device, and be explicit about what needs the network.

**Timetable**: week view, holiday adjustments, hiding courses, reminders for classes, exams and events, separate management of courses with the same name, and manual courses. There are four home-screen widgets — Today (2×2), Upcoming (4×2), Week (4×4) and Day (4×2). They are fixed to a light style and fixed sizes (no resizing); the Week and Day widgets follow the setting for showing exams. Switching tabs keeps the current page and browsing state.

There is also a "timetable pet", a fish named Da Feiyu. It is there by default, but AI chat needs your own API key and network access enabled, and reading your timetable, grades or practice records requires turning on the master switch under Memory & data. Without that, it only uses local default lines.

**Academics**: top tabs for Empty classrooms, Schedule, Grades and Exams. One QR-code login signs you in to both Reps and the campus cloud account, then imports your timetable, grades and exams. An exam can be added to the timetable in one tap and appears in the right week on its real date. Grades and exams refresh independently. Since 1.0.7, the custom set of courses included in the weighted grade is remembered per student ID, surviving a grade refresh, a page reopen or an app restart.

**Campus network**: connect to USTB campus Wi-Fi to see balance, remaining data, online time and IPv4/IPv6 usage, with a 30-day daily IPv4 chart in Beijing time. Usage over the plan is estimated at ¥0.6/GB — an estimate, not the university's bill — and there are balance reminders, thresholds and a sample reset.

## Cloud backup: local by default, opt-in to upload

This is the part that changed most in meaning. The old post said study data is not uploaded; the accurate version now is: **data stays on the device by default, and whether to back it up to the cloud is your decision.**

Quiz cloud backup arrived in 1.0.5. After signing in to a Reps account, tap "Turn on automatic backup" once on the prompt in the Quiz tab, or enable it under Me → Cloud sync / Bank data; only then does it sync automatically. It covers progress, answers, wrong answers, favourites, notes, history and unfinished sessions. Built-in and cloud banks upload only question-fingerprint references plus practice data (not the full question text); banks you imported yourself include the text, metadata and images. Images are uploaded separately and deduplicated by SHA-256 instead of being packed into the text snapshot; automatic uploads wait for Wi-Fi, while "Back up now" can use the current connection.

Restore merges rather than wipes: newer local notes and wrong-answer progress are kept, and a local snapshot is saved first. If more than one device changes the cloud copy, automatic overwrite pauses and you choose between merging the cloud copy and overwriting it with this device. "Delete cloud quiz backup" removes only the cloud copy and turns automatic backup off, leaving local data alone; "Clear quiz data" clears only local data.

Timetable, schedule, grades and exams follow a separate path: they back up automatically to the Beike timetable cloud, can be turned off under Me → Cloud sync, and don't share a slot with quiz backups.

## A few engineering ground rules

The stack hasn't changed much: Kotlin + Jetpack Compose (Material 3), one Activity and one module, Room + DataStore, OkHttp + kotlinx.serialization, Android 8.0 minimum. Quizzes and campus use separate Room databases, so their data doesn't mix.

- **Network containment**: all network calls must live in the `data/net` package; `verifyNetworkContainment` scans the source during the build and fails it if OkHttp is referenced from UI or business code.
- **Credentials**: account tokens are encrypted with AES-256-GCM in the Android Keystore; if secure storage is unavailable the app refuses to save instead of falling back to plaintext.
- **Updates**: the version declaration is verified with Ed25519, and the APK's size and SHA-256 are checked before install.
- **Tests**: before shipping 1.0.7 the full JVM suite passed on a re-run — 778/778. The first full run hit one timeout waiting for the grades screen to rebuild; the single test and the full suite both passed on re-run. Script tests 25/25, server tests 148/148, Lint, the network gate and the signed Release build also passed. Emulator instrumentation tests were not re-run this round. Tests can't prove anything about real accounts, so before 1.0.6 went out I checked image upload and restore in production with a temporary isolated account (cleaned up afterwards), and separately verified the bank catalogue and the login gate on downloads.

The APK is about 8.8 MB (8,769,874 bytes). No ads, no third-party analytics SDK. Login requests carry a randomly generated anonymous device ID used only for active-device counts.

## Limitations and what's not finished

- Android only — no iOS or web app. A separate Flutter repository is exploring other platforms; it isn't a daily-driver client yet.
- The campus features target USTB only and this is not an official university app. If single sign-on or the campus network panel changes, they need updating.
- Online banks, study materials and login need network and an account; for pure offline use you still import a local CSV or bank package. Cloud banks change and get removed; content is for revision reference only.
- Quiz cloud backup is new. Image upload and restore have been verified with an isolated account; long-term cross-device use with a real account still needs watching.
- Still on the list: account–device binding and targeted updates, background-task failure handling, backup import semantics, large-file parsing and low-memory device testing.

{% btn https://api.caeamer.com/downloads/reps/reps-1.0.7.apk, Download Reps 1.0.7, fas fa-download %}

{% note warning %}
Reps is a personal project, not an official university app, and is not affiliated with the university, the academic affairs office or the academic system operator. Question content is not guaranteed to match exams; exam arrangements and grades are governed by the university.
{% endnote %}
