# 🔥 EMBERLINE — Hold the Ashford Crossing

![make.fun](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)
![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Takoyaki061/make-fun-turn-based-tactics-game/rank.svg)
![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Takoyaki061/make-fun-turn-based-tactics-game/reward.svg)

Entry for the [Best Turn-Based Tactics Game](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600) bounty on make.fun.

A complete, original turn-based tactics game that plays offline in a desktop
browser from static files. Five lantern-keepers hold a river crossing —
one bridge, two fords, pinewoods, hills and healing braziers — against the
seven-strong Ashen Host.

## How to play

Serve the game folder and open it in Chrome:

```sh
node serve.ts        # then open http://localhost:8080
```

Or open `game/index.html` through any static file server. No network, no
build step, no external assets — all art and sound are generated in code.

- **Click a keeper** (teal ring). Blue tiles are their move range; the
  dashed line previews the path and its movement cost.
- **Click a blue tile to move**, then **click a red foe to attack**.
  Hovering a foe first shows the damage forecast: hit %, damage, crit,
  terrain reasons, and the counterattack you would take.
- **★ Ability** per class: Warden *Brace*, Archer *Flare Shot* (marks a
  target), Adept *Ember Nova* (cross-shaped blast, friendly fire),
  Skirmisher *Hit & Run*, Mender *Mend*.
- **END TURN** hands over to the Ashen Host AI. Braziers mend adjacent
  keepers +4 HP each round. Defeat the whole Host to win.

Terrain matters: Pinewood gives cover (−20% to be hit), High Hill grants
+2 attack and +10% hit, the Ford leaves you exposed, and the River and
Crags block movement — except for the Wraith, which drifts over anything.

Keys: `Tab` next keeper · arrows/WASD cursor · `Enter` confirm ·
`Esc` cancel · `Q` ability · `Z` undo move · `E` end turn · `H` help ·
`R` restart.

## Layout

- `game/index.html` — the page; `game/src/` holds one module per job:
  `config`, `map`, `units`, `pathfinding`, `combat`, `ai`, `render`,
  `hud`, `input`, `audio`, `shots`, `main`.
- `screenshots/` — four real renders of the game.
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`.
- `shots.json` — the staged states the screenshots were taken from.

Run the hand-in locally with:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed. Built for the make.fun turn-based tactics bounty.
