# Games and rewards: design and plan

Approved by Thunder on 25 December 2026, with the games played on the page.

**Goal:** a buddy you play with, and a reason to come back each day.
**Anti-goals:** pressure, guilt, or anything free today becoming locked. A missed day costs nothing. No reward needs skill.
**Privacy:** only counts of what the person did with the buddy are kept. Never which page.

## Approaches
1. On the page with the buddy (chosen): feels like playing with them, and hide and seek can use the real page.
2. In a pop-up window: steadier, but the buddy is no longer where they live.

## Games
A dimmed stage sits under the buddy. Escape or the close button stops. Leaving the tab stops. A reminder or timer that rings stops the game first. The buddy returns to where they were.
- Catch the treats: 40 seconds, three hearts, mouse or arrow keys. Missing a treat is free; catching a soggy sock costs a heart. A golden star counts 3. Win at 15.
- Hide and seek: three rounds. They hide behind things on the page or at its edges and peek out further as time passes. Every hiding place can be reached with Tab.
- Copy me: four moves, up to 8 rounds, one second chance. Win at 5 rounds.
- Rock, paper, scissors: first to three.
- Tic-tac-toe: about one move in four is silly.
The buddy may ask to play in place of about one question in five (setting: "Ask me to play sometimes").

## Rewards
- `T.unlocked(progress)` gives keys such as `hat:crown`, `trick:magic`, `scene:Space`, `hover:hearts`, `character:nova`. `T.isOpen(progress, kind, id)` is true for anything that is not a gift.
- About 30 achievements, four secret. Three tasks a day, one each for care, play and something useful. A finished task is one stamp; ten stamps is a present holding something not yet owned, or 100 points when nothing is left.
- Levels 3, 5, 7, 9, 12 and 15 give something.
- Nova, a baby dragon, joins after 20 achievements.

## Files
- `src/games.js` rules only, no page. `src/play.js` the stage and the five games. `src/progress.js` counting and unlocking.
- `src/content.js` hands the buddy over while a game is on. `src/background.js` stays the only writer of progress.
- `panel/rewards.js` the Rewards screen.

## Order, each with its checks
1. Progress rules, then background and unlock checks.
2. Game rules, then the stage and games, menu and invitations.
3. Drawings: three tricks, a sulk, new things to wear, Nova.
4. Rewards screen, wardrobe, photo booth, settings, popup.
5. Whole suite, looks, README, backup.

## Most likely to bite
- Someone types while a game is on: game keys must not reach the page.
- The page has nothing to hide behind: use the window edges.
- Tab closed or switched during a game: the buddy comes back normal.
- Midnight passes with the Rewards screen open: tasks roll over, stamps stay.
- Progress saved by an older version: nothing earned is lost, nothing worn is taken off.
