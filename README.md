# TIDELEDGER

![turn-based tactics](https://img.shields.io/badge/genre-turn--based%20tactics-1d6f86)
![classes](https://img.shields.io/badge/classes-14-e0a458)
![skills](https://img.shields.io/badge/skills-56-e0a458)
![maps](https://img.shields.io/badge/maps-24-3f8f6b)
![bosses](https://img.shields.io/badge/bosses-10-c4503f)
![no build step](https://img.shields.io/badge/build-none-22242c)

## About

TIDELEDGER is a turn-based tactics campaign on the Drowned Coast, played in the browser with no
library and no network request. The tide rewrites the map every round: shallow water costs two
move, deep water stops all, and a unit caught in the flood is displaced. Orders are priced in
command points, and where you stand decides the flank. 85% is the lethal line: a hit there
restores morale, a miss costs double, and a side at zero morale routs. Combos add damage. The
campaign runs 24 maps and 10 bosses, and the Tidelord waits at the end.

Click a tinted tile to move, pick an order and a target to aim, Space ends the turn, Esc steps back.

## Run it

```
node serve.ts
```

Then open http://localhost:8080.

## Hand it in

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Copies `game/` and `screenshots/` to the output directory and writes `dossier.json`.
