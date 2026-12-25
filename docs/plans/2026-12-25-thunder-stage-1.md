# Thunder Stage 1 Implementation Plan

> Executed natively in one session (superpowers:executing-plans). No commits unless asked.

**Goal:** An unpacked Chrome extension where Thunder roams web pages, shows every requested behaviour, and is the user's notepad.

**Architecture:** Pure modules (`brain`, `body`, `ledges`, `clock`, `notes-store`) attach to `globalThis.Thunder` so they run both as plain content scripts and in Node tests. `content.js` wires them to the page inside a closed shadow root. The notepad is an extension iframe that messages the tab with event names only.

**Tech stack:** Manifest V3, plain JavaScript, no runtime dependencies or build step. Python + Pillow draws the sprite sheet. Tests: `node --test`, and Playwright with Chromium.

**Spec:** `docs/2026-12-25-thunder-design.md`

## Global constraints
- Frames 48x48, shown at 2x with hard pixel edges, fixed palette.
- Sleep after 60 s idle; computer 10 s; banner 8 s; random action every 20-60 s; autosave 300 ms.
- Priority: drag/click > notepad > reminder > banner > computer > sleep > random. Exception from the spec: the banner shows during the notepad without taking focus.
- No network requests. Note text never leaves extension pages.
- Stage 1 permissions: `storage`, `scripting`, all sites. (`alarms` and `notifications` wait for reminders in stage 3.)
- Checklists, search, undo delete and export ship now, because the notepad needs them; reminders, focus timer and outfits are stage 3.

## Review focus
1. Typing then leaving the page within 300 ms: the text is still saved. (Task 3, browser test)
2. Site with a strict security policy (CSP, COEP): Thunder and the notepad still load. (Task 5)
3. A ledge scrolls away or is removed while he stands on it: he falls and lands, never stuck. (Tasks 2, 5)
4. Hour strikes while he is asleep, on the computer, dragged, or the tab is hidden: one banner, and the interrupted activity resumes. (Tasks 1, 5)
5. Extension reloaded with tabs open: no duplicate or frozen Thunder. (Task 5)

## Task 1: Brain and clock
Files: `extension/src/brain.js`, `extension/src/clock.js`, `tests/brain.test.js`, `tests/clock.test.js`
- `Thunder.createBrain({now, random}) -> { send(type, now, data), tick(now) -> {activity, data} }`
- Events: `input, drag, drop, airborne, landed, startle, pet, eat, notepad-open, typing, notepad-hide, banner{text}, arrived, quiet{on}`
- Activities: `idle walk climb sit sniff spark dance yawn sleep stretch notepad think idea compute banner startled pet eat dangle fall`
- `Thunder.hourKey(date) -> string`, `Thunder.timeText(date, hour12) -> "3:00 PM" | "15:00"`
- [x] Failing tests: each timing above, each priority pair, compute keeps its full 10 s across a banner, sleep resumes after a banner, quiet mode never walks. Then implement.

## Task 2: Body and ledges
Files: `extension/src/body.js`, `extension/src/ledges.js`, `tests/body.test.js`
- `Thunder.stepFall(body, dt, ledges, floorY, width) -> landedLedge | "floor" | null`; lands on the first surface crossed, even on a long frame.
- `Thunder.walkToward(body, x, dt) -> boolean arrived`
- `Thunder.planClimb(body, support, target) -> {do:"walk"|"rope"|"drop", x}`
- `Thunder.scanLedges(document, view) -> [{el, rect()}]`, bounded work per scan.
- [x] Failing tests for landing, tunnelling, walls and climb planning. Then implement.

## Task 3: Notes store and notepad
Files: `extension/src/notes-store.js`, `extension/notepad/notepad.{html,css,js}`, `tests/notes-store.test.js`
- `Thunder.createNotesStore(area) -> { list(), create(), save(note), remove(id), restore(id), purge(), exportText() }`; keys `note:<id>`.
- [x] Failing tests: round trip, newest first, remove/restore, purge, export. Then implement the UI: note list, search, title, body, checklist, delete with undo, export, saved / not saved status.

## Task 4: Thunder's sprites
Files: `tools/draw_thunder.py`, `extension/characters/thunder/{sheet.png,pack.json}`, `extension/icons/*`, `extension/src/sprites.js`, `tests/pack.test.js`
- `pack.json`: `{name, frame, animations: {name: {frames, ms}}}`; every brain activity has an animation.
- [x] Test the pack covers all activities. Draw, view enlarged, revise until he matches the concept.
- `sprites.js` draws the frame plus shared effects: Zs, hearts, thought dots, bulb, rain cloud, sparks, banner.

## Task 5: Extension wiring
Files: `extension/manifest.json`, `extension/src/content.js`, `extension/src/background.js`, `extension/popup/*`, `tests/browser.mjs`
- Background chooses the one active tab. Popup: out/home, this site, hourly banner, stay put, open notepad, show the time.
- [x] Browser tests cover all five review-focus items, each requested behaviour, keystroke privacy, reduced motion and full screen.

## Task 6: Hand-over
- [x] Full test run, screenshots checked by eye, README with install steps, zip.
