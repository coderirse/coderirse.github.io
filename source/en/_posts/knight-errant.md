---
title: "knight-errant — Tests First, Feel Second: A Top-Down Roguelike Prototype"
translation_key: knight-errant
date: 2027-01-01 00:00:07
updated: 2027-01-01
categories:
  - Projects
tags:
  - Godot
  - GDScript
  - Game Development
  - Roguelike
  - Automated Testing
description: A top-down twin-stick roguelike prototype in Godot 4.7.2 — procedurally generated floors, a two-phase boss, shields and meta progression, a live tuning panel, and the story behind 211 automated assertions.
---

{% note info %}
Status: playable prototype · Role: solo developer · Code: public · Updated: 2026-09
{% endnote %}

knight-errant[1] is a top-down twin-stick roguelike prototype I built in Godot 4.7.2[2]: clear rooms, kill enemies, open chests, beat a two-phase boss, descend, die, and spend gems on permanent upgrades in the hub. It is not a finished game. It is more like a patch of ground where I could experiment with turning "game feel" into knobs, making procedural floors that do not trap the player, and finding out whether an automated test suite actually catches the paths that matter.

One thing up front: the project started as a side-scrolling Hollow Knight-ish thing. Switching to top-down was not just a camera rotation — the player controller, level system, camera, HUD and save model were largely rewritten. What survived was the Hitbox / Hurtbox / Health core, the collision layers, screen shake, the debug overlay and the headless testing approach. The pivot was right, but a lot of early work went in the bin.

![Knight Errant gameplay](/img/essays/knight-errant/gameplay.png)
*Fig. 1: The starting room on floor 1. Health, shield and the minimap sit at top left, the floor counter at top right, and the current weapon and ammo at the bottom; the only lights are the player's lamp and the torches. Source: captured from the repository's code by the author (CC BY-NC-SA 4.0) [1].*

## Make "feel" something you can tune

In a twin-stick game, content is not the expensive part — feel is. Move speed, dash invincibility frames, recoil, magazine size and spread all have to feel right, and when they do not, it is often hard to say exactly why. So the game has an **F2 tuning panel**: `[` `]` picks a parameter, `-` `=` changes it, `Shift` accelerates; F5 restores the startup values and F6 dumps the changes to the console and clipboard. The list is not hand-written: it reflects over numeric `@export` properties on the Player, Health and current weapon, so adding a new weapon parameter does not mean remembering to update the panel. The keys deliberately avoid WASD, mouse aim and fire, so you can run, shoot and tune at the same time.

There are six data-driven weapons so far — pistol, shotgun, SMG, railgun, melee sword and the enemies' staff — sharing one energy pool, with melee costing nothing as a fallback. Later passes added magazines and reloads, a spread curve that widens while firing, four damage types (physical / fire / explosive / piercing) with separate multipliers for shield and health, crits, bouncing / exploding / splitting bullets, and throwing a gun at an enemy before picking it back up. None of those are novel on their own, but they all go through the same `DamageInfo` and `Health`; otherwise every new effect would need its own copy of the damage rules.

## One floor is one scene

Floors are generated on a 5×5 grid, with the entrance in the centre and the exit on the edge. The generator does not scatter rooms randomly: the main path may only take orthogonal steps and must be a tree, or doors cannot be carved and the exit becomes unreachable. In an early test, 141 of 200 seeds were unwinnable because diagonal steps were allowed. I keep that number around as a warning.

Each room is picked from nine hand-authored ASCII templates, in fixed sizes of 15 / 21 / 25 tiles; a template must keep its border empty and its interior connected, and tests check both. Every floor guarantees two or three mandatory fights — the pacing is designed, not left to the RNG — and the exit room is always a two-phase boss: slow chase and a ring of bullets above half health, then faster movement and aimed triple shots below half. Boss health scales with depth.

One implementation choice I like: **every room on a floor is instantiated when the floor is generated**. Walking through a door only teleports the player and moves the camera. There is no loading, no hitch, and no pile of transient state to serialise. The player itself lives under an autoload `PlayerHost`, so it survives floor changes with its weapons and health. Permanent progression (`GameState`) and per-run state (`RunState`) are separate from day one: dying clears the latter, while gems, upgrades and records stay. Mix the two and sooner or later a death will eat a permanent upgrade.

## Art was the cheapest problem

The art comes from 0x72's [DungeonTileset II](https://0x72.itch.io/dungeontileset-ii)[3] — CC0, no attribution required. The player, chaser, shooter, boss, chest and floor/wall tiles were dropped in over the old filenames without touching collision shapes, which is the payoff for keeping visuals and logic separate. Gun icons, bullets and some effects are still my own placeholders. The player is a static frame flipped left and right, with no eight-direction animation yet. There is no audio or music. Visually it is enough to tell who is shooting at you, and that is about it.

The mood comes from lighting rather than asset detail. `CanvasModulate` darkens everything to `(0.14, 0.16, 0.24)`, the player carries a lamp, each room gets two to four torches depending on size, and walls cast real-time shadows. Godot 4.7's `TileMapLayer` has no per-tile occluders, so those shadows have to be emitted as `LightOccluder2D` nodes. One occluder per cell would mean 400+ per five-room floor; merging solid cells into rectangles brought that down to 41. In testing, lighting was not the frame-rate bottleneck: toggling nearby-room lights gave 169.8 FPS versus 166.4 FPS with everything on. I kept the toggle anyway — not for those few frames, but so the cost does not grow with floor size.

## The tests are more honest than the game

The repo documents 211 assertions across two suites: 90 for core systems and 121 for the integrated run. The integration suite actually plays a run — generates a floor, kills enemies with real physics, clears rooms, opens doors, descends, buys upgrades, opens the tuning panel and clears three floors — and the README includes checks such as "60 seeds of generated floors are always completable."

Before writing this post I re-ran both suites with the README's commands. The integration suite printed `ALL 121 CHECKS PASSED`. The core suite, however, had one failure out of 90: `the reload refills the magazine` expected 12 rounds and got 0. So the "211 green" in the docs and today's snapshot have drifted apart at least once. I did not touch the game code for this post, but I am noting it rather than treating an old green run as current truth.

The bugs the tests caught were less about arithmetic and more about "I assumed it worked":

- **An object existing is not the same as a path working.** Both suites passed while pressing Start on the main menu led to a black screen. The tests only asserted `SceneRouter != null`; they had never called the real entry point `start_new_run()`. The integration suite now guards the path from the menu.
- **Definitions in two places drift.** The hub sold permanent upgrades and the game applied them, but the speed upgrade could be bought and never took effect, with no error. The upgrade table now lives in `GameState.UPGRADES`; both sides read it.
- **A carefully configured parameter is not necessarily read.** `armor_regen_rate` had an `@export`, a comment explaining it and values set in scenes and tests — and zero consumers. The implementation added `+1` every frame, refilling five shield points in 0.021 seconds and scaling with frame rate. The old guard, `armor >= 1`, was true even with the broken code. The fix was a comparative assertion: run two shields that differ only in regen rate for the same time, and the slower one must recover less. That does not depend on absolute timing, and it turns red whenever the bug exists.

The lesson I keep writing down is blunt: **tests are not there to certify the code; they are there to walk the path you assume cannot fail.**

## What you can play today, and what is missing

From a fresh save you can clear three floors, beat three bosses, buy permanent upgrades, quit and come back. Weapons persist across floors; the shield refills gradually at a fixed rate after 3.5 seconds out of combat; saves use three JSON slots with atomic writes and backup rollback. F3 shows a state overlay, F4 draws collision shapes, F9 regenerates the current floor, F10 is the cheat key. The repo also has an exported single-file Windows build, about 109 MB.

But it is a prototype: one theme, one boss template, six weapons, a three-floor loop, no audio, no animation, and numbers that are merely "playable". The next work is content and presentation, not more systems. If you want to see how a top-down roguelike's feel, floors and tests can be built from zero, this code is probably more useful than a finished game would be.

## References

[1] lizhichao. knight-errant[CP/OL]. GitHub, 2026. <https://github.com/coderirse/knight-errant>.
[2] Godot Engine contributors. Godot Engine Documentation[EB/OL]. <https://docs.godotengine.org/>. MIT.
[3] 0x72. DungeonTileset II[DB/OL]. itch.io, 2026. <https://0x72.itch.io/dungeontileset-ii>. CC0.

{% btn https://github.com/coderirse/knight-errant, View source, fab fa-github %}
