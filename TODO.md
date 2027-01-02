# To do

## Web arcade
- [ ] Hall: test walking, climbing, buying a machine, the ticket rat and the stats pages with `tools/drive.js`. Only the look has been checked so far.
- [ ] Touch controls: try them on a real phone. The sideways view was changed after the last time it was looked at.
- [ ] Bad Dream: `m_rem` music does not exist yet, so the game is silent there.
- [x] Rem Psycho: add the real game (`games/remog.js`, opened from the poster). Notes in [REM-PSYCHO.md](REM-PSYCHO.md).
- [ ] Rem Psycho: levels 2 and 3, and the other characters.
- [ ] Rem Psycho in the drawings gallery (`data.js`, `art/`, `where-from.csv`).
- [ ] Original Unicorn Blood Sacrifice: the poster is up, a playable version is not made.
- [ ] More songs, none of them AI made, only ones with a known author and licence. Trippy Monster Hop, Dirty Acid and Cyber Power (Bogart VGM, CC-BY) are ready to add with credit.
- [ ] Shrink `arcade/snd` (about 20 MB) to small ogg files.
- [ ] Online leaderboard: the game side is in `ledger.js` and switched off. The server is not written and needs a host.
- [ ] Look at Life Sentence again after the boss change, and the Rem choice and end screens.

## Godot version (not started in this repo)
- [ ] Same game files as the web version, run through a small QuickJS add-on, with a canvas stand-in that draws through Godot.
- [ ] Real scenes for the splash, the building, cabinets, menus and stats.
- [ ] Windows export with the small engine build.
- [ ] The pick-one-of-three scene: show `K.ui().choice.skip` as a button that sends `K.cmd('skip')`. Rem Psycho uses it.

## The original LÖVE games
- [ ] Push each one to its own repo, after a check for private files, logs and other people's files.
- [ ] A README for each, using the words from its itch page.
