# Thunder: a pixel art desktop buddy for Chrome

Status: approved 2026-12-25. Items marked **(call)** are Claude's proposals, not things you asked for.

## Intent
A cute pixel art character that lives on the pages you browse, reacts to you, and is your notepad.
We take the purpose to be making note-taking feel like having company **(call)**.

**Goals**
- Notes are one click away on any normal website, and the same notes appear on all of them.
- Thunder feels alive, noticing the cursor, the page, the clock and your typing.
- Users can choose a different character.

**Non-goals for version 1:** accounts, syncing between computers, uploading your own character, Firefox or Safari, AI chat.

**It has failed if** it gets in the way of work, slows pages down, loses a note, or lets a website read one.

## Characters
**Thunder** is a chubby storm-cloud puppy with a cloud mane and a lightning-bolt tail **(call)**.
He carries a yellow notepad; clicking him opens it. See `thunder-concept.png`.

| Character **(call)** | Idea | Signature move |
|---|---|---|
| Thunder (default) | Storm-cloud puppy | Tail sparks; a tiny rain cloud when he is startled |
| Mochi | Round cream cat | Knocks a pixel cup off a ledge |
| Pip | Little green frog | Hops instead of walking; catches a fly |

Each character is a pack: one sprite sheet (48x48 frames, shown at 2x with hard pixel edges) and one
JSON file with its name, frame timings, foot position and signature move. All packs provide the same
required animations, so adding a character needs no code. Characters are picked in the toolbar popup.

The concept image sets the look. It is not used directly: generated art does not sit on a true pixel
grid or line up between frames. Final sprites are redrawn on the grid with a fixed palette.

## Behaviour

| Trigger | What happens |
|---|---|
| Click | Notepad opens beside the character |
| Typing in the notepad | Thinks: paw to chin, thought dots; a light bulb after a long burst |
| Hiding the notepad | Works on a tiny computer for 10 seconds |
| No input for 60 seconds | Yawns, sits, sleeps; movement wakes him with a stretch |
| Top of every hour | Waves a banner with the time for about 8 seconds |
| Every 20-60 seconds, at random | Walks, climbs, sits on an element, or plays a small action |
| Cursor nearby / fast / stroking | Watches it / is startled / is petted, with hearts |
| Drag and release | Dangles, then falls and lands on the nearest ledge |

**Extras (call):** checklists, search, undo on delete (he eats the note), export; reminders such as
`@3pm call Sam`, delivered as a paper plane; a focus timer; morning coffee and night pyjamas.

**Priority, highest first**
1. Dragging and clicking
2. Notepad open or typing
3. Reminder
4. End of focus time, then the hourly banner
5. Computer
6. Focus reading, then sleep
7. Random actions

A higher item interrupts a lower one. If the hour strikes while you type, he raises the banner next
to the notepad without taking focus. If he is asleep, he wakes, waves it and goes back to sleep.

**Manners (call):** no sound by default; the character stays away from the field you are typing in;
hides in full-screen video; stays still when the system asks for reduced motion; can be turned off
for one site or sent home everywhere.

## Architecture

```
 Web page (each tab)                          Extension
+----------------------------------+      +---------------------------+
| Content script, in a shadow root |      | Service worker            |
|  senses -> behaviour -> movement |<---->|  reminders (alarms)       |
|                 |          ^     |      |  which tab has the buddy  |
|                 v          |     |      +-------------+-------------+
|           sprite canvas  ledges  |                    |
|  +----------------------------+  |      +-------------v-------------+
|  | Notepad: extension iframe  |<------->| chrome.storage.local      |
|  +----------------------------+  |      |  notes, settings, state   |
+----------------------------------+      +-------------^-------------+
                                                        |
                                          Popup: character, settings
```

- **Senses** turns cursor, typing, idle time and the clock into events.
- **Behaviour** is a state machine using the priority list. It has no page access, so it is testable alone.
- **Ledges** finds visible headings, buttons, images and cards wide enough to stand on. It re-measures
  after scrolling, resizing or page changes, with a fixed cap per scan. If a ledge vanishes, he falls.
- **Notepad** is an extension-owned iframe. If it were built into the page, the site's own scripts could
  observe keystrokes. It sends the character only "typing", "opened" and "hidden", never note text.
- **One buddy at a time:** only the visible tab in the focused window animates. Others stop drawing.

### Data
```
notes:    { id, title, body, checklist[], createdAt, updatedAt, deletedAt? }
reminder: { id, noteId, token, text, dueAt, deliveredAt?, seenAt? }
focus:    { minutes, endsAt }
settings: { characterId, size, quiet, bannerOn, disabledSites[] }
state:    { lastAnnouncedHour, lastSpot }
```
Autosave runs 300 ms after typing stops and when the notepad hides. Each note has its own storage key.
If the same note is open in two tabs, the latest save wins and the other notepad refreshes.

### Permissions and privacy
Reminder text appears only in an extension frame or a system notification, never in the page.
Permissions: `storage`, `alarms`, `notifications`, `scripting`, and access to all sites, because
he has to appear on them. Chrome will show its "read and change all your data on all websites" warning.
The extension makes no network requests and reads only element positions from pages.

## Approaches considered

| Approach | Trade-off | Decision |
|---|---|---|
| Chrome extension on every page | Broad permission warning | **Chosen by you** |
| Script on one website | Simplest, but notes only live there | Declined |
| Desktop app | Roams the whole screen, but cannot climb page elements | Declined |

| Drawing method | Trade-off | Decision |
|---|---|---|
| Sprite sheets on a canvas | Every pose needs drawing; true pixel art | **Chosen (call)** |
| Jointed vector art | Fewer drawings, but rotated parts break the pixel grid | Rejected now that it is pixel art |

## Limits
- Chrome blocks extensions on its own pages, including settings and the Web Store. He cannot appear there.
- A few sites block every embedded frame (COEP). There the notepad opens in its own small window.
- He cannot leave the web page area.
- If no page is visible on the hour, he shows the banner when you return, if it is still the same hour.
- Reminders that fall due while Chrome is closed arrive the next time it opens.
- Notes stay in this Chrome profile. Removing the extension deletes them, so export matters.

## Build order
1. **Thunder and notes:** Thunder, movement and climbing, cursor reactions, notepad, all requested behaviours.
2. **Choice:** Mochi and Pip, character picker, settings.
3. **Extras:** reminders, focus timer, time-of-day outfits.

Each stage ends with an unpacked extension you can load in Chrome.

## How we will know it works
- Automated tests for priorities, timings, hour changes, ledges and saving.
- A real Chromium run with the extension on short, long, scrolling and strict-security pages.
- A page script tries to read keystrokes and notes, and fails.
- The clock is simulated to test the hourly banner and the 10-second computer.

## Left to the builder
Exact frame counts, walking speed, ledge size limits, wording of small messages, and file layout.

## Revisit later
Sync between computers, user-made characters, sound, Firefox, and publishing to the Chrome Web Store.

## Changed in 1.0.0
- Clicking opens a menu; the notepad moved to Shift + click and Alt+Shift+J. Chrome keeps Alt+Shift+N for tab groups, so the old shortcut was never assigned.
- Put down gently he stays; only a throw makes him fall. "Fall and wander" in Settings brings back the old behaviour.
- What was built, partly built and left out: `COMPANION-CHECKLIST.md`.
