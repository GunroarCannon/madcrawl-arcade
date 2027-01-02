# Madcrawl Arcade

Old drawings from my LÖVE games, put into new small games.

Open `arcade/index.html` in a browser to play. There is nothing to install. `index.html` is the gallery: every drawing, sorted by the game it came from.

## The games

| | |
| --- | --- |
| **One Floor Down** | Madcrawl. Pick a hero, wear what you find, knock helmets off goblins. |
| **Pigfall** | Fall, eat, get fat enough to go through floors. |
| **Unicorn Blood Sacrifice** | An axe on a chain and contracts you will regret. |
| **Life Sentence** | Soul Prison. Your heat is your life, your gun and your dash. |
| **Kickback** | No legs. Shoot down to go up. |
| **Borrowed Bodies** | Leap into an enemy, use its attack, get out before it burns. |
| **Loose Change** | Drop coins, squash two into a bigger one, keep the boss paid. |
| **Pound of Flesh** | Cut coins in half to make rent. Short? Sell an organ. |
| **Same Day Again** | A day made of cards that plays by itself at whatever is in the kitchen. |
| **Spot the Monster** | Remember the cards. One of them might be the monster. |
| **Let It Sleep** | Madcrawl. Steal gold from a sleeping king without waking him. |
| **Hold the Stairs** | Madcrawl. Build the dungeon with rocks, hunters, traps and barrels. |
| **Dress Rehearsal** | Madcrawl. Shop for your hero, then watch the fight. |
| **Return to Sender** | Soul Prison. Only a sword. Hit the red bullets back. |
| **Gun Roulette** | Soul Prison. Your gun changes every seven seconds. |
| **Close Shave** | Soul Prison. No gun. Graze bullets to charge a blast. |
| **Hat Trick** | Joycoin. Catch the boss's money in a top hat, dodge the golden bombs. |
| **Double or Nothing** | Joycoin. Flip coins into a pot, bank it or risk it, pay the rent. |
| **Pocket Money** | Joycoin. Flick coins and knock the other side's off the desk. |
| **Bad Day** | Cards of Loop. A card fight where the cards are your day. |
| **Snap** | Cards of Loop. Call snap when two cards go together. |
| **Rem Psycho** | Hop on pictures, step on three to make a dream, and do not get hit. Rebuilt from the original art. |
| **Late Again** | Cards of Loop. Get dressed, eat and drink before the clock runs out. Numbers warn you about monsters. |

Soul Prison and Joycoin are there in their original form too. Click their posters.

Machines under a dust sheet cost tickets, and playing earns tickets. Phones get a stick and buttons.

## When the originals were made

In my words, from the itch pages and repos at the time.

- **Pig Jig**, March 2022. "This was made in more or less 7 days for the love2d game jam (2022) completey on an Android device."
- **Cards of Loop**, April 2022. "A revamped version of an old memory game where if you forget your past actions you get hunted by space-time and lose."
- **Dust: Battle Beneath**, 2022. "Can you dig it?"
- **Splash Effect**, 2022. "Old alchemy puzzle battle Love2D game I made for a jam back in 2022. Looked at it after 4 years. Pushing it here, had some real potential."
- **Soul Prison**, 2022. "Twin stick shooter boss rush I made back in 2022."
- **Rem Psycho**, August 2022, then revamped that December and again in October 2023. "Yeah! I did it. Here is "Rem Psyhco"! I actually like how this one turned out despite limited time for the jam."
- **Unicorn Blood Sacrifice**, February 2024. "I seriously thank Jesus that was able to make this game in time. All glory be to God! Unicorn Blood Sacrifice...ahhh...what a horrible time. A game made for the boss rush jam 2024 in ~ one month."
- **Madcrawl**, April 2024, with a big update in September 2025. "The name was simple: AntiCrawl. The vision was simpler: Survival game + Brogue."
- **Joycoin**, June 2024. "The economy sim I've been working on. Yaaaaayyy!"

## How it is put together

- `arcade/kit.js` does drawing, sound, input, menus and the end screens.
- `arcade/games/` has one file per game.
- `arcade/play.html?g=pig&bot=1` lets a game play itself. Add `&skill=.5` to make the new games' demo player worse.
- `node tools/playtest.js <game> --runs 20 --skill 1` plays a game headless with its bot and counts wins, losses, stalls and errors. `--shots dir --every 5` saves screenshots. It needs `@napi-rs/canvas`.

One Floor Down also takes `&perks=all`, `&items=anvil,meteor` and `&gear=random` for trying the new items and relics.
