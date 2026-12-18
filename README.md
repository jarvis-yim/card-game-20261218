# Emberfall Deck

[![make.fun competition](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/competitions/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/jarvis-yim/card-game-20261218/rank.svg)](https://make.fun/competitions/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/jarvis-yim/card-game-20261218/reward.svg)](https://make.fun/competitions/best-card-game-20261218-0000)

A roguelike card battler built for the [make.fun](https://make.fun)
"Make the best card game" bounty:
[best-card-game-20261218-0000](https://make.fun/bounty/best-card-game-20261218-0000).

Climb five battles — Cinder Imp, Mire Brute, Hexweaver, Obsidian Knight and
finally the Ember Tyrant — with a deck that grows as you win. Your HP and deck
carry between battles; after each victory you heal 10 HP and add 1 of 3
offered cards.

## How to play

- Each turn: 3 Energy, draw 5 cards. Click a card (or press `1`–`9`) to play
  it; `Space`/`E` ends the turn.
- The bubble above the enemy telegraphs its next move — block the big hits,
  race the buffs, cleanse nothing (there is no cleanse; bring a bigger deck).
- **Block** absorbs damage and fades at the start of your next turn.
- **Poison** ticks at the start of the victim's turn, then fades by 1.
- **Weak** deals 25% less damage; **Vulnerable** takes 50% more.
- **Strength** adds damage to every hit (multi-hit cards love it);
  **Dexterity** adds Block to every guard card.
- 23 cards across attack / guard / skill and basic → rare rarities, including
  exhaust finishers, a blood pact, and an execution that punishes Vulnerable.
- Score rewards battles won, HP preserved, deck size and slaying the Tyrant.

## Features

- Full roguelike loop: 5 escalating battles with a boss, between-battle
  1-of-3 card rewards, persistent HP/deck, graded final score screen
- Telegraphed enemy intents, status effects (poison / weak / vulnerable /
  strength / dexterity), draw & discard piles with reshuffle, exhaust pile
- Hand-drawn Canvas 2D art for hero, five enemies and every card icon —
  zero image assets, fully static and offline, no network requests
- Card fan with hover lift, damage floaters, particles, screen shake,
  hit flashes, drifting embers
- WebAudio-synthesised sound effects with mute (`M`)
- Title / help / pause overlays; keyboard, mouse and touch play
- Seeded runs (`?seed=anything`) and screenshot deep links
  (`?shot=title|battle|boss|reward|victory`)

## Run locally

```sh
node serve.ts          # serves game/ on http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the dossier
```

## Layout

- `game/` — the static game (`index.html` + `src/*.js` ES modules:
  `cards.js` engine, `art.js` drawing, `audio.js` synth, `main.js` UI)
- `main.ts` — grading entrypoint; copies `game/` + `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`
- `serve.ts` — tiny local static server
- `shots.json` — screenshot deep links
- `screenshots/` — 1280x720 captures

MIT licensed. See `LICENSE`.
