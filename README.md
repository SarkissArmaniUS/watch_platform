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

- `/`: home page with the collections and styles.
- `/design`: design studio: the 3D watch, its parts, the check and sending the order. Older links like `/?watch=classic` lead here.
- `/watches`: the shop: watches of well-known brands, to order as they are or to customise. `/watches/<id>` is one watch.
- `/photo`: the photo studio: a picture of the built watch from any side, and a realistic version drawn by AI.
- `/request?id=SH-0001`: a shop order or customisation as the customer sees it.
- `/order?id=DA-0001`: the order as the customer sees it.
- `/master`: the watchmaker room, with the tabs 3D designs and Shop.

Orders are stored only in the browser where they were created.

## Where to change things

- `brands/demo-atelier.json`: name, colours, pictures on the home page, parts, their sizes and the words used in requests.
- `brands/shop.json`: watches in the shop: names, demo prices, details and photo credits. The photos are in `public/images/shop/`.
- `lib/photo.ts`: places in the photo studio and the words for the AI. `lib/photo-ai.ts`: the AI service.
- `components/HomePage.tsx`: the home page. `components/SiteHeader.tsx`: the top bar and the menu.
- `public/images/`: pictures of the home page.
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

## The shop

The main example is our own Chronograph (`product` in `brands/shop.json`), and `NEXT_PUBLIC_PRODUCTS=classic` hides it here too. The prices are made up and nothing is sold. Photos are under free licences and credited on the page of the watch. Most watches show a drawing until their photo is added: `public/images/shop/ATTRIBUTION.md` has the links and the steps. We are not connected with the brands shown, so hide the shop before a presentation to a watch company: set `NEXT_PUBLIC_SHOP=off`.

## The photo studio

Photos from 3D work without any setup. Realistic photos need a free Cloudflare account and two secrets, `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN`: see `docs/05-publish.md`. Without them the site says that the AI is not connected.
