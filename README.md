# Thunder

![Thunder thinking beside the notepad, climbing, sitting on a card, showing the time, sleeping and working](docs/thunder-preview.png)

A pixel art buddy who lives on the pages you visit and keeps your notes. Choose Thunder the storm-cloud puppy, Mochi the cat or Pip the frog in the toolbar popup. All three stages of `docs/2026-12-25-thunder-design.md`.

## Reminders, focus and time of day
- **Reminders:** in any note or checklist item, write `@` and a time, then what to do: `@3pm call Sam`, `@15:00 call Sam`, `@tomorrow 9am bins`, `@in 20 min stretch`. A time without am or pm uses the 24-hour clock. The notepad shows the day and time it understood.
- **Focus timer:** toolbar button, then 15, 25 or 45 minutes.
- **Time of day:** coffee from 6 to 11 in the morning, pyjamas from 10 at night to 6.
- Chrome must be running for a reminder to arrive on time. Missed ones appear when it next opens.

## Install in Chrome
1. On GitHub, choose **Code > Download ZIP** and unzip it (or clone this repository). Keep the folder: Chrome runs the extension from there.
2. Open `chrome://extensions` and turn on **Developer mode** (top right).
3. Choose **Load unpacked** and pick the `extension` folder inside it.
4. Open any website. Use the puzzle-piece menu to pin Thunder to the toolbar.

## Update from an earlier version
Your notes are safe if you update in place: replace the files inside the folder you loaded, then choose the reload arrow on Thunder's card in `chrome://extensions`. Do not remove the extension, and do not load the new folder from a different place: Chrome treats that as a separate extension with no notes.

## Try it
| Do this | He does this |
|---|---|
| Click him, or press Alt+Shift+N | Opens or hides the notepad |
| Type in the notepad | Thinks; has an idea after a long burst |
| Hide the notepad | Works on his computer for 10 seconds |
| Stroke him side to side | Hearts |
| Rush the cursor at him | Startles, with a tiny rain cloud |
| Drag and throw him | Dangles, falls, lands on whatever is below |
| Leave everything alone for a minute | Yawns and sleeps |
| Toolbar button, then **Show the time** | Waves the hourly banner now |

Notes live only in this Chrome profile. Removing the extension deletes them, so use **All notes > Export all** first.

## Work on it
- `npm test` runs the logic tests. `npm run test:browser` needs Playwright and its Chromium.
- `npm run draw` redraws the sprites (Python with Pillow).
- `extension/src/brain.js` decides what he does, `content.js` puts him on the page, `background.js` keeps him in one tab.
- A character is a folder in `extension/characters` with `sheet.png` and `pack.json`, listed in `index.json`. New ones need no code unless they bring a new signature prop.
