# Rogue RPS

A roguelike deck-builder built on rock paper scissors. Fight down 20 floors, draft abilities and cards, shop between fights, and try to survive the endless mode.

[![CI](https://github.com/mhndhayek/rogue-rps/actions/workflows/ci.yml/badge.svg)](https://github.com/mhndhayek/rogue-rps/actions/workflows/ci.yml)

**[Play it in your browser](https://mhndhayek.github.io/rogue-rps/)** (phone or desktop, installable, works offline)

<img src="docs/battle.png" alt="A battle on floor 1 against a slime" width="360">

## What is in it

- 20 floors on a branching map with monster, camp, shop and boss rooms, then endless mode with scaling enemies
- 24 enemy types across 5 biomes, 4 bosses with their own abilities
- 13 cards, 20 abilities and 9 pieces of equipment across 3 slots
- A character creator, CSS animations, synthesized music and sound, and an offline-capable PWA

## Run it

With Docker:

```bash
docker compose up --build        # http://localhost:8080
```

Without Docker:

```bash
python3 server.py                # http://localhost:3456
```

## Test it

```bash
npm ci
npx playwright install chromium
npm test
```

The tests run in a real browser. They cover the game rules (253 unit tests), check that every enemy has art, install the service worker and reload with the network off, and play a round from the menu. CI also builds the container and plays through it.

## Layout

```
public/              the game exactly as it is served
  js/constants.js    all game data: enemies, cards, abilities, shop
  js/game.js         run state machine: floors, nodes, rounds
  js/combat.js       rock paper scissors resolution and damage
  js/dungeon-map.js  branching map generation
  js/renderer.js     screens, map and battle UI
  js/music.js        procedural music
  sw.js              offline cache
tests/               unit tests and a small test framework
tools/               test runner, smoke test, art generators
docker/              nginx config
```

## Engineering notes

- **No framework and no build step.** Plain ES modules rendering to the DOM with CSS and SVG. Node is only used for tests.
- **Hardened container.** Unprivileged nginx, pinned base image, read-only filesystem, all capabilities dropped, and a Content Security Policy that blocks inline and third-party scripts.
- **How it was built.** I used AI coding agents, and the art is AI-generated. The tests are how I check the result.
