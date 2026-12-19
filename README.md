# Trip roadbook

Private, PIN-gated trip dashboard served at `https://harsh.bet/trip/` with base path `/trip/`.

- **PIN `6002`** — **Christmas Road Trip 2026: New Orleans, LA + Pensacola Beach, FL** (Fri, Dec 25 – Tue, Dec 29, 2026, Central Time).
- **PIN `3605`** — **Bandera / Flying L Ranch** (archived Thu, Nov 26 – Sun, Nov 29, 2026 roadbook).

Each PIN opens only its own trip. The public `index.html` contains only the lock screen; trip modules load lazily after unlock.

## Christmas Road Trip 2026 Dashboard

Nine responsive sections styled with a unified neutral background, New Orleans navy/brass accents, and Pensacola Beach ocean/sea-glass accents:

1. **Overview** — Paired city/beach hero, live date-derived countdown, key trip stats, stovetop vs. no-stovetop highlight, destination cards, 5-day timeline, and NWS weather snapshot.
2. **Itinerary** — Interactive time-grid calendar (Day view on phones, Day / 5 days toggle on desktop) with detail sheets, holiday closure alerts, and dated events.
3. **Hotels** — Dedicated stop panels for Homewood Suites French Quarter (`MSYFRHW`) and Hampton Inn Pensacola Beach (`PNSFLHX`) with expandable room cards, Included vs. Paid breakdowns, official Hilton links, click-to-copy addresses, and provenance notes.
4. **Rooms** — Side-by-side 4-room comparison with feature filter chips, property matrix, and optional browser-only sleeping-plan scratchpad (default Unassigned).
5. **Food** — Egg-free vegetarian dietary guide, breakfast schedules (up to 20 guest-breakfasts), checkable studio/no-stove grocery lists, 2-burner meal ideas, and researched restaurants/markets across NOLA, I-10 en route, and Pensacola.
6. **Route & Map** — Optional editable start/return fields (blank by default), Dec 27 transfer window with OSRM estimate, Bob Sikes Bridge cashless toll info, I-10 stops, nearby NOLA self-parking garages, and Gulf Coast distances.
7. **Expenses** — Local USD tracker pre-seeded only with the editable parking estimate (`$160` for 1 car; vehicle count recalculates transparently) and Bob Sikes toll (`$1`), optional ÷5 toggle, and custom lines.
8. **Checklist** — 18 interactive phase-filterable items saved in `localStorage`, plus custom item entry.
9. **Notes** — Local notes scratchpad, verification status matrix, categorized sources, photo credits/gaps, and privacy notice.

## Local development

Requires Node.js 22.13 or newer.

```bash
npm ci
npm run dev
npm test
npm run lint
npm run build:pages
```

`build:pages` exports statically with `basePath: "/trip"` into `out/` and fails if a `CNAME` enters the artifact.

## Privacy and indexing

- `<meta name="robots" content="noindex,nofollow">`
- `public/robots.txt` disallows `/`
- No `sitemap.xml` and no personal names, home addresses, confirmation numbers, payment info, or account IDs in source.
- See `AGENTS.md` for publishing and verification rules.
