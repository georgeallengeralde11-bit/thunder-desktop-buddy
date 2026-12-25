# Thunder Stage 3 Implementation Plan: reminders, focus timer, time of day

**Spec:** `docs/2026-12-25-thunder-design.md`. Executed natively; no commits unless asked.

- [x] **Reading reminders** (`src/reminders.js`, pure): `@3pm call Sam`, `@15:00 ...`, `@tomorrow 9am ...`, `@in 20 min ...` in the note or an unticked checklist item. A time already past means tomorrow. The time is fixed when first written, so editing the words later never moves or repeats it.
- [x] **Scheduling** (`background.js`, the only writer): one Chrome alarm for the next reminder. Overdue ones are delivered when Chrome opens. Reminders of deleted notes stay silent; undo brings them back.
- [x] **Delivery:** the character throws a paper plane, which opens into a card: Done, In 10 minutes, Open note. The card returns on the next page until it is answered. If no character is visible or Chrome is in the background, a system notification is used.
- [x] **Privacy:** the card is an extension frame. The page and the content script are told only that a reminder exists.
- [x] **Focus timer:** 15, 25 or 45 minutes from the popup. The character reads, stays put, does not nap, and shows minutes left. Then five seconds of confetti.
- [x] **Time of day:** coffee among the random actions from 6 to 11; nightcap and pyjamas from 22 to 6.
- [x] **Order:** drag/click, reminder, celebration, banner, notepad, computer, focus, sleep, random. Reminders show over the notepad like the banner, without taking focus.
- [x] **New permissions:** `alarms`, `notifications`.
