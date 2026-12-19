# Trip guide

Private, PIN-gated trip guide for **Christmas Road Trip 2026: New Orleans, LA + Pensacola Beach, FL** (Fri, Dec 25 – Tue, Dec 29, 2026), served at `https://harsh.bet/trip/` with base path `/trip/`.

Enter PIN **`6002`** once — the browser remembers unlock status in `localStorage` until you click **Lock**. The public `index.html` contains only the lock screen; all trip data and photos load lazily after unlock.

## Five clean sections

1. **Home** — Vibrant photo mosaic hero, live countdown, confirmed **Sat Dec 26 · 2:00 PM New Orleans Steamboat Company** anchor card, **Weather & what to wear** strip (live NWS Dec 25 forecast + late-Dec climate norms), 5-day photo jump strip, and hotel snapshots.
2. **Plan** — Airy photo-forward day cards (`Fri 25 · Sat 26 · Sun 27 · Mon 28 · Tue 29`) with per-day weather and jacket tips, locked 2:00 PM Steamboat anchor, and timed **Leaving & Exiting** steps for Dec 27 and Dec 29.
3. **Eat** — Photo-rich **egg-free vegetarian & Indian** guide (7 New Orleans Indian spots, 3 Pensacola Indian spots, I-10 stops, vegan cafes, and groceries) plus quick 2-burner vs. no-stove meal ideas.
4. **Explore** — Photo gallery of attractions across New Orleans, the Mississippi River, Pensacola Beach, Pensacola, and I-10 drive stops with holiday open/closed pills and one-tap Maps links.
5. **Stays & Pack** — Scannable hotel & room cards, **Leaving & Exiting checklists**, **Packing list (jackets & cold-weather layers first)**, optional custom Maps origin/return links, nearby NOLA self-park garages, and collapsible sources & Wikimedia Commons credits.

No budget/money tracker. All Bandera / Flying L Ranch files are removed.

## Development

Requires Node.js 22.13 or newer.

```bash
npm ci
npm test
npm run lint
npm run build:pages
```

See [AGENTS.md](AGENTS.md) for deployment and privacy rules.
