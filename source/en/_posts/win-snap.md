---
title: Win-snap — A 1.16 MiB Windows Screenshot Tool, Tuned First for 165Hz Selection
translation_key: win-snap
date: 2027-01-01 00:00:01
updated: 2027-01-01
categories:
  - Projects
tags:
  - Windows
  - C#
  - WinForms
  - Screenshot
  - Tools
description: A single-exe Windows screenshot and annotation tool at about 1.16 MiB, built with WinForms and GDI+ — no network, no Electron, and a deliberate memory trade-off for 165Hz selection.
---

{% note info %}
Status: Maintained (v1.1.0) · Role: solo developer · Code: [public](https://github.com/coderirse/Win-snap) (MIT) · Updated: 2027-01
{% endnote %}

I wanted a very specific screenshot tool: press `Alt+Q`, drag a box, hit Enter, and the image is on the clipboard. I should not have to open WeChat to take a screenshot, and I should not have to install a few-hundred-megabyte runtime first.

Win-snap is built around exactly that constraint. v1.1.0 is open source under MIT: one exe at about 1.16 MiB (1,214,976 bytes), runs on the .NET Framework that ships with Windows 10/11, makes no network requests, sends no telemetry and uploads nothing. It is not trying to replace every screenshot app. OCR, scrolling capture, screen recording, automatic redaction and upload/sharing are all absent — they were never in the first release.

## Why C# 5, WinForms and GDI+

The stack is C# 5, WinForms and GDI+, compiled with the `csc.exe` that ships with Windows. No .NET SDK, NuGet, Electron or WebView. That sounds old-fashioned, but it lands exactly on the goal: the runtime is already on the machine, the single file stays at 1.16 MiB, and the tray, hotkey and clipboard plumbing does not need another framework in between.

The costs are just as direct: C# 5 syntax only, DPI handled by hand, and GDI+ private commit memory that is not exactly pretty. The source is 26 C# files on one process and one STA UI thread. At rest there is only the tray icon, a hidden message window for the hotkey and a timer — no resident main window. The overlay is created on demand, large bitmaps are released when it closes, then GC and a working-set trim run.

![Win-snap selection overlay on the synthetic demo desktop](/img/essays/win-snap/overlay.webp)
*Fig. 1: Win-snap's selection overlay on the `--demo` synthetic desktop, with the magnifier and annotation toolbar. It does not read the real desktop. Source: project repository screenshot (MIT) [1].*

## 165Hz Came at a Memory Cost

1.0 skipped a resident full-screen dimmed-backdrop cache to stay small. 1.1.0 brought it back for 165Hz selection. With the overlay open, working set is about 58.6–58.7 MB and private bytes 51.1–51.2 MB; about 16.4 MB of that is the dimmed backdrop for a 2560×1600 screen. Cold-start idle is 6.0 MB working set and 17.4–17.8 MB private bytes. After the first full capture, private bytes settle around 56–57 MB and do not return to the cold-start level. Task Manager may make it look tiny, but that is the bill and it belongs in the post.

What it buys is a lower per-frame cost while dragging. On the development machine (single 2560×1600 screen at 150%, selection injected at about 167Hz), the selection-drag phase averaged 3.03–3.23 ms per frame with P95 at 4.82–5.11 ms, against a 6.06 ms budget at 165Hz. A long mosaic stroke averaged 0.20 ms with P95 at 0.24 ms. Caveats: these are in-app `OnPaint` timings, excluding DWM composition and presentation, on a synthetic desktop. Real desktops, 4K, multiple monitors, HDR and long soak runs remain unmeasured. One-off full-screen repaints (fullscreen capture, switching tools) still take about 8–15 ms and are not part of the continuous drag numbers.

## Window Detection: Snapshot First, Hit-Test in Memory

![Win-snap highlighting a hovered window with size label and magnifier](/img/essays/win-snap/window-hover.webp)
*Fig. 2: Hovering highlights a top-level window and shows its size; pressing and dragging still gives free-form selection. Source: project repository screenshot (MIT) [1].*

Before the overlay appears, the app snapshots the top-level window Z-order and records the DWM extended frame bounds. Maximized or fullscreen windows, the desktop and the taskbar act as blockers and are skipped. Inside the overlay it is all in-memory hit testing: hover highlights a window and shows its size, a click selects that window, and holding the button while dragging still performs free-form selection.

The boundary is clear. Per-pixel-transparent popup corners may be included slightly too generously, real WeChat/QQ popups still need item-by-item manual acceptance, and button- or text-region-level detection is not there. This is “a whole window or a region”, not “click that button for me”.

## Annotations and the Parts That Still Need Work

![Win-snap annotated result with rectangle, arrow, mosaic, text, pen and step numbers](/img/essays/win-snap/result.webp)
*Fig. 3: Rectangle, arrow, mosaic, text, pen and step numbers in one exported image; preview and export share the same renderer. Source: project repository screenshot (MIT) [1].*

Annotations include rectangle, ellipse, arrow, pen, highlighter, mosaic, single-line text and step numbers. The toolbar is a separate non-activating layered window, so it never steals keyboard focus. Preview and export share `Annotation.Render`, with coordinates translated from the screen selection to the output image, so what you see is what you get. Mosaic uses a full-screen pixelated layer plus an incremental preview cache.

What is missing or still rough:

- Text is single-line only. Pasting Chinese works, but the real Chinese IME candidate window has not been manually accepted.
- Undo deletes item by item; there is no redo. Pinned-image zoom is not persisted.
- Acceptance covered one 2560×1600 screen at 150% only. Multiple monitors, negative coordinates, mixed DPI and HDR have not been tested on real hardware.
- Window detection is window-level only. Transparent popup edges may be over-included, and real chat-app popups still need a manual pass.
- The install script and startup entry were verified, but Windows was not actually rebooted. The exe is unsigned, so downloading it may trigger SmartScreen.
- If `Alt+Q` is taken, Win-snap walks a fallback chain (preferring `Ctrl+Shift+A`) and tells you the actual key. It does not switch back to `Alt+Q` automatically once the other app releases it; re-record it in Settings or edit the config.

On tests, built-in self-tests passed 28/28 and real mouse/keyboard GUI smoke tests passed 21/21. In-app hotkey-to-overlay latency was about 0.30–0.34 s. All of it comes from the `--demo` / `--demo-tray` synthetic desktop and does not represent every machine. Public screenshots use the synthetic desktop too, specifically so nobody's real desktop leaks out.

## References

[1] lizhichao. Win-snap[CP/OL]. GitHub, 2027. <https://github.com/coderirse/Win-snap>. MIT.

{% btn https://github.com/coderirse/Win-snap, View source, fab fa-github %}
