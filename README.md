[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/Farras45/best-soccer-game/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/Farras45/best-soccer-game/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

# Ember Foxes vs Tide Herons — Street Cup Final

A complete 2D top-down soccer game for desktop Chrome: 5v5, a 3-minute match,
and a cup to win. The Ember Foxes (orange) take on the Tide Herons (teal) in
front of a jumping crowd, with a scoreboard, a running clock, stamina, and a
full-time result screen.

## How to play

- **WASD / arrows** — move the controlled player (gold ring)
- **Space / X** — pass to the teammate in your aim direction (the ball leads the receiver)
- **C or mouse click (hold to charge)** — shoot toward the cursor; shots rise and dip
- **Shift** — sprint (drains stamina; tired players slow down)
- **S or right-click** — press / tackle to win the ball back
- **Tab** — switch to the nearest teammate · **R** — restart after full time

Teammates run into space and call for the ball, opponents press the carrier,
and goalkeepers dive at shots. Score, keep a clean sheet, and tick off the
MATCH GOALS checklist in the top-right corner.

## Run it

Serve `game/` with any static server and open `index.html` — no build step,
no network requests, all art drawn on canvas and all sounds synthesised
with WebAudio.

Deterministic screenshot scenes: `?shot=kickoff`, `?shot=play`,
`?shot=goal`, `?shot=fulltime`.
