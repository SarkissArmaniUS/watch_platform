# watch_platform

A 3D watch configurator: a demo for watch companies.

## Getting started

You need Node.js 22.12 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

| Command | What it does |
|---|---|
| `npm run build` and `npm start` | builds the site for publishing and runs that build |
| `npm test` | tests the catalogue, rules, requests and orders |
| `npm run typecheck` | checks the types |

## Pages

- `/`: configurator, check and sending the order.
- `/order?id=DA-0001`: the order as the customer sees it.
- `/master`: the watchmaker room.

Orders are stored only in the browser where they were created.

## Where to change things

- `brands/demo-atelier.json`: name, colours, parts, their sizes and the words used in requests.
- `lib/rules.ts`: compatibility rules.
- `lib/texts.ts`: all texts on the site.
- `lib/classic-watch.ts`: the Classic watch, built in code from the sizes in the catalogue.
- `lib/chronograph.ts`: the Chronograph, put together from separate parts, and how it is taken apart.
- `lib/style.ts`: matching a watch to colours.
- `public/models/`: the 3D model and its attribution.
- `docs/`: description of the first version, technologies, commands, checklist and publishing.

## Two watches

- **Classic:** our own watch, built in code. It can be shown to companies.
- **Chronograph:** a temporary ready-made model that looks like a Casio G-Shock, split into parts that can be swapped. The name on its dial is `dialName` in the catalogue. To hide it before a presentation, set `NEXT_PUBLIC_PRODUCTS=classic`.
