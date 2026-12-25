# Thunder Stage 2 Implementation Plan: Mochi, Pip and the picker

**Goal:** Users choose between Thunder, Mochi and Pip in the popup, and every open page switches at once.
**Spec:** `docs/2026-12-25-thunder-design.md`, "Characters". Executed natively; no commits unless asked.

- [x] **Packs carry personality as data.** `pack.json` gains `about`, `gait` (`walk` or `hop`), `signature` (`spark`, `cup`, `fly`) and `startled` (`rain`, `alarm`). The brain activity `spark` becomes `signature`. `characters/index.json` lists the ids, so a new character needs no code.
- [x] **Hopping:** `Thunder.hop(ms) -> { lift, pace }`. Pip moves only while in the air, at the same average speed as walking.
- [x] **Switching:** a settings change reloads the pack in place. Position, open notepad and current activity stay. An unknown or broken pack falls back to Thunder.
- [x] **Art:** one drawing tool, shared poses, one set of features per character. Thunder's pixels do not change.
- [x] **Popup picker:** radio buttons with portraits, usable by keyboard. Text uses the chosen name.
- [x] **Checks:** packs complete; switching live and after reload; fast repeated switching ends on the last choice; notepad stays open; hop leaves and returns to the ground; signature moves viewed by eye.
