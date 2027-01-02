# Rem Psycho: bringing the real game to the arcade

**State, 2 January 2027.** The real game is built as `arcade/games/remog.js`. The Rem Psycho poster opens it. The guessed game in `arcade/games/rem.js` is still there as its own machine, now called Bad Dream.

## What was done

1. `arcade/games/remog.js` plays level 1, REM Sleep, as the Individual, with the rules below. `&boss=mecha` (or `yolo`, `moonman`, `fishsticks`) starts at that fight, for trying one.
2. In `arcade/list.js` the poster is `p:['og_rem.webp','Rem Psycho, the original',350,-2,'remog']`, so a click opens it.
3. The drawings are packed from `dreamer/assets` by `tools/pack-rem.py` into `arcade/img/rog_*.webp`. No music or sound files are copied. The game uses the arcade's own sounds and plays no music.
4. The kit's pick-one-of-three screen can now be turned down, because the original lets you refuse a level up. `K.offer(head, then, skip)` shows the button, the 0 key skips, `K.ui().choice.skip` has the label and `K.cmd('skip')` presses it. A game can give `botPick(left, list)` to choose for the demo player.

### Where it differs from the original, and why

- Hypnos divides both speeds for 5 seconds, then multiplies them back. The original wrote the old speeds back, which could cancel other speed changes for good or leave speed below zero.
- A row starts reloading the moment you use a card. The original waited .3 s, so a second card from the same row could slip out in that gap.
- A beaten boss sinks for 6 seconds, not 11.
- Photo Day takes a photo of each boss once and then leaves your deck, as in the original, but there is no photo album here.
- The Hooker's own cannon flies along the row his face is on.

### Demo player

`node tools/playtest.js remog --runs 16 --skill 1` counts wins. On 2 January 2027, 16 runs each: skill 1 won 14, skill .75 won 9, skill .5 won 3, skill 0 won none. A win takes about two minutes.

### Not done

- Levels 2 and 3, and the other characters.
- Rem Psycho in the drawings gallery.
- The Godot app's pick-one-of-three scene does not show the new skip button yet. This repo has no Godot project to change.

## The real rules

Read from the source. File names are under `dreamer/`.

**Board** (`level.lua`, `creature.lua`)
- 8 tiles wide, 4 high. The player starts at column 1, row 2, and the boss stands to the right.
- A hop takes about .5 s divided by speed. Each hop gives 1 exp and 20 score. Hitting the boss gives 1 exp.

**Attacks** (`level.lua`, `data/moves.lua`, `data/moves2.lua`)
- Two rows, each a hand of three separate cards. A row is not one three-part move. The Specimen gets three rows.
- Press a card once to read it and again to use it. Number keys 1 to 6 do the same.
- Only that card is used. The rest shift left and a random free card from the deck fills the gap.
- The whole row then reloads for the card's `reload` divided by speed. Gold borders mean ready, grey means reloading.
- `line` attacks travel right along the player's row.

**Damage** (`creature.lua`, `takeDamage`)
- Attack minus half the target's defense rounded down, plus the attacker's strength. Never under .5.
- A boss dodges when a 1 to 10 roll is no higher than its agility minus the attacker's agility.

**The Individual**, the first character (`data/players.lua`)
- 15 health, speed 1, strength 0, defense 0. Starts with 7 or 9 cards, weighted common 80, uncommon 20, rare 1, and may get one extra.
- Exp for levels 2 to 9: 30, 50, 40, 50, 60, 70, 150, 200.
- Each level heals 4 and offers three picks, cards or stats, weighted by `levels`. They can be refused.

**Bosses in level 1, REM Sleep** (`data/levels.lua`, `data/bosses.lua`)
- Sir. Hooker, 40 health. Then YOLO (55, two chances in three) or 5kb/s (55). Then The Moonman (45). Then `%??!%7???`, the fish (65), which ends the level.
- A new boss heals the player 5. Beaten bosses sink off the bottom of the screen.
- Shared attacks: `smash` turns whole columns red and then hits for 3, `missile` drops on the player's tile, and straight missiles run along a row or down a column.
- From column 7 on, the bosses above answer with `smash` unless an earlier rule in `getAttack` fires. Standing next to them is punished.
- Most get faster or tougher when low. The Moonman changes face, and each face changes his stats.

**Tile effects** (`level.lua`, `Tile:addEffect`): zap, antizap, block, wet, rem, burn, revenge, sleep, random.

The tutorial and the tips after losing are in `data.lua`. Use those words as they are.

## Not checked

- Nobody has judged the difficulty by hand yet, only with the demo player.
- The first level's bosses were filmed. Levels 2 and 3 and the other characters were not.
- Who made the songs in `assets/music` is not recorded, apart from two with Fato Shadow in the file name. Check before putting any in this public repo.

`tools/film-rem.lua` is the script that filmed the original.
