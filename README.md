# Xem gì hôm nay

Football fixtures, results and standings in Vietnam time, live at <https://lichthidau.dtanh.com>.
Source: <https://github.com/dotuananhz/lichthidau>.
Runs entirely on the Cloudflare free tier, with data from the [football-data.org](https://www.football-data.org/) free plan:
Premier League, La Liga, Serie A, Bundesliga, Ligue 1, Champions League, Euro and World Cup.

The site itself is in Vietnamese; code, comments and docs are in English.

## How it works

- A single Worker (`src/worker.ts`) serves the Astro site and runs a cron job every minute.
- Every minute: one call to `/v4/matches` (yesterday → tomorrow); only changed rows are written to D1.
- 20:00–20:08 UTC (3 AM in Vietnam): one extra call per minute for each competition's standings,
  and the next 7 days of fixtures at 20:08. That is at most 2 requests per minute, well under the free-tier limit of 10.
- 20:30 UTC daily: matches older than 8 days are deleted, so D1 holds roughly the past and next 7 days. Standings are kept.
- Each sync run is logged in the `sync_runs` table (kept for 7 days).
- The home page lets you pick any day within today ± 7 days (Vietnam time).
- The home, competition and favorites pages refresh themselves (every 30 s while a match is live, otherwise every 2 min)
  through `/api/matches`, `/api/competition/<code>` and `/api/teams`.
- UI: Tailwind CSS v4 and shadcn/ui components (React islands in Astro), following the system light/dark mode.
  On phones the date picker sits in a bottom bar and the last-sync time moves to the header.
- Favorite teams: tap the star next to a team. The list lives in the browser's `localStorage` (no sign-in);
  the home page shows a "Đội yêu thích" section on top and `/doi-yeu-thich` lists their fixtures and results.

| Path | Content |
| --- | --- |
| `/`, `/?d=2026-11-29` | Matches on a day (Vietnam time), grouped by competition |
| `/giai/ngoai-hang-anh` | Fixtures, recent results and standings of one competition |
| `/doi-yeu-thich` | Fixtures and results of the favorite teams |
| `/api/matches?d=…` | JSON: matches on a day and the last sync time |
| `/api/competition/PL` | JSON: fixtures, results and standings of one competition |
| `/api/teams?ids=57,86` | JSON: upcoming matches and results of the given teams |
| `POST /admin/sync?task=all` | Manual data load (requires `ADMIN_TOKEN`); `task=past` backfills the last 7 days |

## First-time setup

Requires Node.js 22+ and a Cloudflare account.

```bash
npm install
npx wrangler login

# 1. Create the database, then copy the printed database_id into wrangler.jsonc
npx wrangler d1 create xemgihomnay

# 2. Create the tables
npm run db:migrate:remote

# 3. Set the secrets (get a token at https://www.football-data.org/client/register)
npx wrangler secret put FOOTBALL_DATA_TOKEN
npx wrangler secret put ADMIN_TOKEN   # any long random string, used by /admin/sync

# 4. Deploy
npm run deploy

# 5. Load the first data (takes about 1.5 minutes) instead of waiting for 3 AM
curl -X POST -H "Authorization: Bearer <ADMIN_TOKEN>" https://xemgihomnay.<account>.workers.dev/admin/sync?task=all
```

## Local development

```bash
cp .dev.vars.example .dev.vars        # fill in the tokens
npm run db:migrate:local
npm run preview                        # builds, then runs wrangler dev at http://localhost:8787
curl "http://localhost:8787/cdn-cgi/handler/scheduled?cron=*+*+*+*+*"   # trigger the cron once
```

`npm run dev` (astro dev) also works for UI work, but the cron only runs through `npm run preview`.

Checks: `npm test` (Vietnam-time and cron schedule tests) and `npm run typecheck`.

## Notes

- The free plan delays scores by a few minutes; the "Free w/ Livescores" plan (EUR 12/month) removes the delay with no code changes.
- Times are stored in UTC; conversion to Vietnam time lives in `src/lib/time.ts`.
- The competition list, Vietnamese names and display order live in `src/lib/competitions.ts`.
- Custom domains are configured in `wrangler.jsonc` (`routes`): `lichthidau.dtanh.com` serves the site and the old
  `xemgihomnay.dtanh.com` permanently redirects to it. The Worker and D1 database keep the name `xemgihomnay`.

Add more shadcn components with `npx shadcn@latest add <name>` (`components.json` is already set up).
