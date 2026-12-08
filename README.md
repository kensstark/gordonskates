# GordonSkates

A kitchen and nutrition assistant for Malaysian households.

- **Track what you eat** against daily targets, using public nutrition data
  from USDA FoodData Central and Open Food Facts (search or barcode).
- **Know what's in your kitchen**: fridge, freezer and pantry with use-by
  reminders. Add items by hand or scan a photo with Gordon AI.
- **Cook with what you have**: recipes ranked by how much of each one is
  already in your kitchen, plus AI meal ideas that use what expires first.
- **Safe by default**: passwordless sign-in, row-level security, no API keys
  in the app, data export and account deletion. See [SECURITY.md](SECURITY.md).

Built with React 19, Vite, Tailwind CSS, Capacitor (iOS) and Supabase
(Postgres, Auth, Edge Functions). AI runs on Google Gemini, server-side only.

## Run it locally

```bash
npm ci
npm run dev
```

With no `.env.local`, the app runs in **demo mode**: data stays in your
browser, food search calls Open Food Facts directly, and AI is off.

To use the full stack, create a Supabase project and follow
[docs/SETUP.md](docs/SETUP.md).

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm test` | Unit, flow and database security tests (Vitest + PGlite) |
| `npm run lint` | ESLint |
| `npm run build` | Production build into `dist/` |
| `npm run check:functions` | Type-check the edge functions (needs Deno) |
| `npm run ios` | Build and sync into the iOS project |

## Project layout

```
src/
  screens/        One file per screen
  components/ui   Shared accessible building blocks
  context/        Auth and data providers
  lib/            Pure logic: targets, pantry matching, totals (unit tested)
  services/api.js All data access (Supabase or local demo storage)
  data/           Starter recipe library
supabase/
  migrations/     Database schema and row-level security
  functions/      Edge functions: food-search, food-barcode, gordon-ai, delete-account
  tests/          Row-level security tests
```

## Data sources and licences

- USDA FoodData Central: public domain (CC0). Please credit FoodData Central.
- Open Food Facts: Open Database Licence (ODbL). Attribution is shown in the app.

Nutrition values are estimates and are not medical advice.

## Licence

MIT. See [LICENSE](LICENSE).
