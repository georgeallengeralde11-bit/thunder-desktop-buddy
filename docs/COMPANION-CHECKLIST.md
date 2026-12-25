# Companion upgrade: checklist

Every "Done" item has a check in `tests/` that passes. Version 1.2.0.

## Done
| Area | What works |
|---|---|
| Gestures | Click, double, triple, press and hold, right-click, Shift + click, Alt + click, touch. Each can be changed or switched off |
| Place | Put down gently he stays, on every page and after a restart. Edges and corners hold him; at the sides he hides and peeks. Thrown, he falls and wanders as before |
| Menus | Quick, tools and pet menus with keyboard control; always inside the window |
| Screenshots | Visible part, whole page or a drawn box, dated file name, preview option, pen, highlighter, arrow, text, crop, undo, redo |
| Backpack | Pictures, notes, reading list, text, links; search, collections, notes on pages, read marks, favourites |
| Tools | Calculator, text tools, QR codes, focus timer with breaks, notes linked to a page |
| Page help | Outline, page info, inspector, reading mode, selected-text bar, reading progress, link preview, return to where you stopped |
| Personality | Six personalities, moods with cooldowns, greetings, sounds, a wardrobe, size, visibility, dark colours |
| Rewards | Points, levels, daily tasks, over 30 achievements, ten things to find, photo booth |
| Commands and tabs | Command center, tab switcher, duplicates, grouping, saved sets, recently closed, page reminders |
| Friends | Eight buddies to choose from, each with a trick, cheers and questions; five games on the page |
| Notepad | Tabs, colours, paper, letters, text size with Shift + scroll |
| Scheduled tasks | A little one grows with each task, calls 5 minutes before, and leaves a gravestone when time runs out |
| My Team | A card for each person, a one-on-one log, check-in nudges, tasks with a name on the egg, follow-ups to copy |
| Everyday | One search for actions, tabs, notes, saved things and sums; backup and restore; guide; welcome page |

Tried on real websites on 25 December 2026: pypi.org, nodejs.org, rubygems.org, nuget.org, code.claude.com, packagist.org, hex.pm, jsr.io (its bot check only), pub.dev, bitbucket.org, maven.google.com.

## Partly done
| Item | State |
|---|---|
| Weather accessories | Chosen by hand. Live weather would send your location to a weather service |
| Tab groups | Made without names. Naming them needs another Chrome permission |
| Read aloud | Uses only voices installed on the computer. Speech itself could not be heard in testing |
| Recently closed tabs | Works; Chrome's permission question itself could not be clicked in testing |

## Not built
| Item | Why |
|---|---|
| Video controls | Optional in the brief; left out to keep the extension light |
| AI features | Optional in the brief; would send page text to an outside service |

## Permissions
| Permission | Why |
|---|---|
| `storage` | Notes, backpack and settings, on this computer |
| `scripting` | Puts him on tabs that were already open when you install |
| `alarms`, `notifications` | Reminders and the timer |
| `downloads` (new) | Saves screenshots |
| `favicon` (new) | Shows website icons Chrome already has |
| `sessions` (new, optional) | Recently closed tabs. Asked for only when you choose Allow |
| All websites (unchanged) | He lives on the pages you visit |
