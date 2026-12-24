# Neon Nomads

[![Make the best open world game](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/competition/best-open-world-game-20261224-0000) [![Rank](https://make.fun/badge/best-open-world-game-20261224-0000/ttksdhz/open-world-neon-nomads/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000) [![Reward](https://make.fun/badge/best-open-world-game-20261224-0000/ttksdhz/open-world-neon-nomads/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

> The rank and reward badges for this entry
> (`https://make.fun/badge/best-open-world-game-20261224-0000/<owner>/<repo>/rank.svg`
> and `.../reward.svg`) are added once the entry's GitHub repository exists —
> no placeholder is left in a URL above.

An open world game for the **Make the best open world game** bounty on
[make.fun](https://make.fun/bounty/best-open-world-game-20261224-0000):
wander a sprawling neon desert, claim seven ancient relics, and outwit the
rival wanderers who want them for themselves.

## The game

You are a nomad in a glowing desert the size of a small country. A dashed
route links seven landmarks — the Neon Spire, Dune Gate, Rust Bazaar, Crashed
Satellite, Mirage Oasis, Sunken Arcade and Glow Canyon — and one relic sleeps
near each of them. Cross the world on foot or on a hoverbike, scavenge scrap,
craft gadgets from what you find, and win skill duels against the rivals
Vex, Marlow and Kite, who roam the desert and challenge you on contact.

- **Explore** — a 3600 × 3600 open world with a minimap, a full world map (M),
  and a glowing route to follow.
- **Collect** — 7 relics to claim, 26 scrap piles to scavenge, 3 hoverbike pads.
- **Craft** — Pulse (reveal relics on the map), Shield (block a duel loss),
  Boost (a burst of speed), each built from scrap.
- **Duel** — a timing bar: stop the marker inside the green zone to win.
- **Win / lose** — claim all 7 relics to take the desert; lose all integrity
  and the desert keeps you.

## Play it

Open `game/index.html` in desktop Chrome (or serve `game/` with any static
server). No network, no build step, no install — every file the game loads
lives under `game/`.

| Key | Action |
| --- | --- |
| WASD / Arrows | Move |
| E | Mount / dismount the hoverbike (near a green pad) |
| 1 / 2 / 3 | Craft Pulse / Shield / Boost (or click the buttons) |
| SPACE | Stop the duel marker (or click the bar) |
| M | World map |
| Enter | Restart after the end screen |

## Layout

- `game/index.html` — the page, HUD and overlays.
- `game/src/config.js` — world constants, palette, landmarks, tuning.
- `game/src/random.js` — the seeded generator (the same desert every visit).
- `game/src/world.js` — procedural generation: landmarks, relics, scrap, pads.
- `game/src/player.js` — the nomad: movement with weight, pickups, crafting.
- `game/src/rivals.js` — the three rival wanderers and their duels.
- `game/src/render.js` — all canvas drawing, minimap and world map.
- `game/src/ui.js` — HUD, toasts, duel bar, start/end screens.
- `game/src/shots.js` — deterministic screenshot poses (`?shot=1|2|3`).
- `game/src/main.js` — the game loop, input and state machine.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  the output directory and writes `dossier.json` with the kit's library.
- `screenshots/` — three real renders of the game (the first is the cover).

## License

MIT — see [LICENSE](LICENSE).
