---
title: dsh_app — Putting My Home DeepSeek Harness in My Pocket, Without a Cloud Relay
translation_key: dsh-app
date: 2027-01-01 00:00:06
updated: 2027-01-01
categories:
  - Projects
tags:
  - Android
  - Kotlin
  - Jetpack Compose
  - DeepSeek Harness
  - Tailscale
  - Remote Control
description: A local DSH desktop plugin and Android client that let me check tasks, send messages, switch models and handle approvals over LAN or Tailscale — no cloud relay.
---

{% note info %}
Status: v1.2 complete (personal use) · Role: solo developer · Code: not public · Updated: 2026-11
{% endnote %}

For a while, my desktop at home was running DSH tasks while I was out. Most of the time I just wanted to check how far a task had got, whether it was stuck, and whether an approval was waiting for me. Most remote coding tools on the market route through a vendor's cloud relay. I wanted something more old-fashioned: **no cloud relay at all, my phone talking straight back to my own PC**. That is dsh_app[1]: a "Remote" plugin inside the DSH desktop app plus an Android client.

Let me set the boundaries first. This is a personal tool, not a public product, and the code is not open source. It is Android-only, with no iOS client yet. It does not run tasks in the cloud either — if the PC is off or DSH is not running, the phone has nothing to talk to. Everything below comes from what the README and technical notes actually record, including what has not been verified yet.

## Why not just reskin the official Remote UI

DSH desktop already ships a web UI, so in theory a mobile browser could open it. But the desktop app pins its web server to `127.0.0.1` on a random port, and a plugin cannot change that. A mobile browser also has no concept of QR pairing or per-device permissions, and exposing that port to the internet would be a bad idea. Rather than fight a web server I do not control, the plugin **starts its own gateway**, listening on `0.0.0.0:8787` by default and keeping auth, audit, push and reverse proxying inside the plugin process.

That gives two paths:

- **Native control plane**: the Android app uses Compose for the frequent pages — servers, sessions, chat, approvals and model switching. The plugin maps those requests onto DSH calls such as `session/list`, `session/follow`, `session/prompt` and `session/selectModel`, with SSE pushing events down.
- **Full mode**: diff, terminal and file views are a long tail that is not worth rewriting for a phone. A WebView opens the desktop UI through the plugin's reverse proxy. The phone trades a one-time ticket for a 12-hour proxy cookie; the internal DSH cookie never leaves the plugin process.

The plugin talks to DSH only through `ctx.typertGateway` and event subscriptions, so no business logic is duplicated. When DSH changes, the fixes should stay concentrated in `dsh.js` — though the 0.2.2 API is still moving, so that is a real maintenance risk.

![DSH Remote server list](/img/essays/dsh-app/servers-dark.png)
*Fig. 1: The server list. The address shown here is the emulator's 10.0.2.2 test endpoint; real use means the PC's LAN IP or its Tailscale address. Source: author's own (CC BY-NC-SA 4.0) [1].*

## Pairing that assumes the code will leak eventually

The desktop sidebar's "Remote" page generates a QR code. It does not contain just an address: it carries the port, whether TLS is on, a one-time pairing code, an expiry time and the SHA-256 fingerprint of the TLS certificate's public key (`sha256/<base64>`, which is exactly what OkHttp's `CertificatePinner` wants). Scan it on the phone and those fields are filled in; or type `PC-IP:8787` plus the six-digit code by hand.

A pairing code is single-use, expires after 120 seconds and is rate-limited to ten attempts per minute per IP. A successful pairing returns a long-lived device token; the server stores only its SHA-256. Each device can be revoked from the desktop page, and actions go into an audit log. Each device also gets its own permission tier — read-only, can chat, can approve, full — and approval frames are sent only to devices with approval rights.

On a LAN, UDP 8788 broadcasts let the app discover servers; away from home, the link goes over Tailscale[2]. Tailscale only needs outbound connectivity on both sides, so there is no public IP, port forwarding or router admin to deal with. The cost is one more client, and Windows Firewall is often the actual thing standing in your way: Windows labels a new Wi-Fi network as "Public" and silently drops inbound traffic, which looks like a connection timeout on the phone. I wrote a script for the firewall rules; the LAN rule and the Tailscale interface rule have to be added separately, and missing either one produces timeouts on that network.

![Add server screen](/img/essays/dsh-app/add-server-dark.png)
*Fig. 2: Adding a server. You can type an address and port, scan the QR code, or pick a server found on the LAN. Direct public-internet connections must use TLS or Tailscale; there is no unencrypted exposure by default. Source: author's own (CC BY-NC-SA 4.0) [1].*

## Security without pretending it is perfect

Every API except health and pairing requires a device token; SSE supports token auth as well. The reverse proxy strips `Set-Cookie`, so the phone only ever holds the gateway's own short-lived cookie and never sees DSH's internal session. Push supports ntfy, ServerChan, PushPlus, Bark and Webhook, but only sends summaries such as "turn finished / approval needed / error", never message bodies. In a sensitive environment, turn push off.

Approvals are the part I handled most carefully. DSH approvals are a waterfall: the plugin waits for a decision from the phone first; if no phone is online, or the wait times out, it passes the request back to the desktop. At least a forgotten phone does not leave the desktop stuck forever. SSE has a 25-second heartbeat and resumes by sequence number after a reconnect; short gaps are replayed from an in-memory buffer, longer gaps trigger a fresh history fetch.

![DSH Remote settings](/img/essays/dsh-app/settings-dark.png)
*Fig. 3: Settings. Theme, notifications, keeping the connection alive in the background and paired devices live here. The device token uses Android's encrypted storage and is not written into backups. Source: author's own (CC BY-NC-SA 4.0) [1].*

## What actually works today

Against a real DSH 0.2.2 desktop, the plugin and gateway handled the 16 root sessions, 89 history events, the live SSE stream, the model catalogue, the web proxy and the sidebar entry. The Android APK builds, and on an emulator connected to the real gateway I went through servers, sessions, chat, settings and the full-mode deep link. The plugin has an offline smoke suite; the Android side has tests for the protocol, QR payloads, TLS fingerprints, deep links and UDP parsing, plus one instrumentation test that sends and receives real UDP.

Still, do not read this as a finished product. The open items at the end of the technical notes are blunt: approvals are covered only by an offline smoke test, and **a real approval triggered on a phone** has not been done yet; scanning a physical QR code with a phone camera has not been done either, though the emulator camera pipeline and payload parsing work. As for Tailscale, during my test the PC's only uplink was my phone's hotspot, so both devices shared the same 5G exit. The genuinely-away-from-home, PC-on-another-network case is still unverified. That is not perfectionism; those are exactly the steps where real use tends to break.

## Limits

- **A personal tool**: it targets DSH 0.2.2, and a DSH upgrade can break the bridge. No new session/workspace creation, no iOS, no E2EE.
- **Security depends on deployment**: it listens on `0.0.0.0:8787` by default; public connections need TLS or Tailscale. The local backend and proxy were not designed to be exposed to the open internet.
- **Android background limits**: a foreground service plus notifications and third-party push cover the gaps, but aggressive OEM battery management can still lose messages.
- **Not released**: this is a local project with no download. If you want to rebuild it, pairing, proxying, reconnection and permissions are where the time goes — not the UI.

The main takeaway from building it was splitting "remote control" into small testable pieces: how pairing codes expire, how a certificate fingerprint is pinned, how SSE catches up after a drop, and how an approval falls back to the desktop when the phone is absent. Whether it is actually pleasant to use is something I will only know after living with it for a while.

## References

[1] lizhichao. DSH Mobile Remote Client (with engineering notes)[CP/OL]. Local project, 2026-11-06.
[2] Tailscale Inc. What is Tailscale?[EB/OL]. Tailscale Docs. <https://tailscale.com/kb/1151/what-is-tailscale>.
