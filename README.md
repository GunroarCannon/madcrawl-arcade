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

Soul Prison and Joycoin are there in their original form too. Click their posters.

## How it is put together

- `arcade/kit.js` does drawing, sound, input, menus and the end screens.
- `arcade/games/` has one file per game.
- `arcade/play.html?g=pig&bot=1` lets a game play itself.
