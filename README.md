# Scale & Cinder — Dragon Card Duel

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/joko30-maker/scale-and-cinder-dragon-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/joko30-maker/scale-and-cinder-dragon-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

An original dragon card battler built for the
[make.fun "Make the best card game" bounty](https://make.fun/bounty/best-card-game-20261218-0000).

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any static
server). No network, no build step.

- **Five duels**: climb from Pell the Puddlewing to Searmother Ignivar.
- **Read the intent**: the dragon's next move is always telegraphed — shield
  before a breath, strike before it guards.
- **Element wheel**: Flame ▲ beats Thorn ❧ beats Storm ◆ beats Tide ● beats
  Flame; Stone ⬣ beats Storm. Advantage deals +50% damage.
- **Resonance**: two cards of one element in a turn make the second 50%
  stronger.
- **Draft**: after each win, pick 1 of 3 new cards and mend +14 HP.
- Burn, venom, hexes and weakening reward planning, not just big numbers.

Controls: click a card or press **1–5**, **Space** ends the turn, **H** for
rules, **M** for sound. All sound is synthesized with WebAudio; all art is
CSS and emoji glyphs drawn by the game's own code.

## Layout

- `game/` — the playable game (`index.html`, `style.css`, `src/` split into
  cards / state / render / audio / main)
- `screenshots/` — real renders of the game (cover duel, title, victory, defeat)
- `main.ts` — hand-in: copies `game/` + `screenshots/` out and writes
  `dossier.json` with the kit's `buildDossier`
- `vendor/makefun-game.ts` — the make.fun kit library, unchanged

MIT licensed.
