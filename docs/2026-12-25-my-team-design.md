# My Team and delegation eggs: design

Chosen by Thunder on 25 December 2026 from five ideas for leaders. The morning brief, meeting buddy and kudos jar were not chosen; they can build on this.

**Goal:** a buddy who remembers the people you lead, so nobody goes too long without a one-on-one and nothing you handed over is forgotten.
**Anti-goals:** watching or scoring people, nagging, or anything about a person leaving this computer.

## What it does
- **My Team:** a card for each person: name, role, strengths, notes, how often you want a one-on-one, and a short log of past ones.
- **Check-ins:** when the chosen time has passed, the buddy says so, on weekdays between 9:00 and 18:00, and again after three days at most.
- **Delegation:** a scheduled task can belong to a person. Its egg looks like the character chosen for them and wears their name.
- **Follow-up:** the task's card drafts a message. It opens by itself when the task is late. The person copies it; nothing is sent.

## Approaches to the name on the egg
1. Draw it on the page: simple, but then the website's process holds a colleague's name. That breaks "web pages never receive the words of a task".
2. A tiny protected frame that rides on the egg (chosen): the page is told only that there is a name. On pages that forbid frames the egg has no label, and its card still says who it is for.

## Data
- `person:<id>`: `{ id, name, role, strengths, notes, every, who, since, updatedAt, meets: [{ id, at, text }], nudgedAt? }`. Only `background.js` writes it.
- `task:<id>` gains `person` and `followedAt`. A task given from My Team goes into a note called "Tasks for <name>".
- Removing somebody keeps their tasks, which become yours.
- Backups include people. Of two versions of a person, the one changed last wins.

## Files
`src/team.js` rules and wording. `panel/team.js` the two screens. `notepad/followup.js` the draft, used by the card, the notepad and My Team. `notepad/name.*` the label on an egg.
