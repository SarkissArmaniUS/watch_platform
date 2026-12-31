# Technologies

Versions are the latest on npm as of 31 December 2026. `package-lock.json` fixes the exact versions on install, and that is also when we check that they work together.

## First version

| Task | Technology | Version | Why |
|---|---|---|---|
| Site | Next.js + React | 16.5 / 19.3 | the site, the watchmaker page and later the server in one project; easy to publish on Vercel |
| Language | TypeScript | 7.1 | errors in part data show up before launch |
| 3D in the browser | Three.js | 0.188 | free, no licence fees |
| 3D inside React | React Three Fiber + drei | 9.8 / 10.7 | camera, light and model loading without extra code |
| Styling | Tailwind CSS | 4.3 | quick to restyle for a company |
| Build state | Zustand | 5.1 | the selected parts in one place |
| Catalogue data check | Zod | 4.6 | a company catalogue with an error will not load |
| Rule tests | Vitest | 5.1 | the test examples from the description |
| Browser tests | Playwright | 1.66 | customer path, speed, phone |
| 3D compression | glTF Transform | 4.5 | 7.5 MB became 1.6 MB |
| Preparing parts | Blender | yours | export format GLB |

You need Node.js 22.12 or newer. The libraries in the table are free and open source.

## Where things are stored

| What | Where |
|---|---|
| 3D models | `.glb` files in `public/models` |
| Company catalogue, rules, texts | JSON and TypeScript files in the repository |
| Orders in the demo | in the browser, test data |

## Later, when needed

- **Database:** PostgreSQL for registration and real orders.
- **Email:** a service that sends emails to the customer and the watchmaker.
- **AI:** the Claude API for live explanations, paid for separately.
- **Vercel Pro:** probably before showing it to companies, $20 a month.

## How we work

Claude writes files to the `watch_platform` folder. Only you commit, push, pull and merge.
