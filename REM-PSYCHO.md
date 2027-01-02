# Rem Psycho: bringing the real game to the arcade

**State, 2 January 2027.** Nothing here is built yet. The source is now in the private repo `GunroarCannon/rem-psycho`, on `main`. The session needs access to that repo.

`arcade/games/rem.js` was made before the source turned up, by guessing from two itch GIFs. It has the right look and the wrong rules. Players step on pictures to collect three, and its boss names, numbers and upgrades are invented.

## Proposed job

The user has not ruled on this layout. It follows how Joycoin and Soul Prison are done.

1. Write `arcade/games/remog.js`, the original rules on the arcade kit. `joyog.js` is the pattern to copy.
2. In `arcade/list.js`, the Rem Psycho wall's poster is `p:['og_rem.webp','Rem Psycho, the original',350,-2]`. Add `'remog'` as the fifth item so the poster opens it.
3. The guessed game could stay as a separate machine called Bad Dream, the name its file header already uses.
4. Pack the original art from `dreamer/assets`, and add Rem Psycho to the drawings gallery.
5. Check it in motion next to `tools/rem-original.jpg`. Its rows are Sir. Hooker, YOLO, the Moonman, the fish and 5kb/s. Those are frames from the real game.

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

- The game was only filmed with a bot that heals itself. Nobody has judged the difficulty or the sound.
- The first level's bosses were filmed. Levels 2 and 3 and the other characters were not.
- Who made the songs in `assets/music` is not recorded, apart from two with Fato Shadow in the file name. Check before putting any in this public repo.

`tools/film-rem.lua` is the script that filmed the original.
