# Trip guide

Phone-first, PIN-gated trip guide for **Christmas Road Trip 2026: New Orleans, LA + Pensacola Beach, FL** (Fri, Dec 25 – Tue, Dec 29, 2026), served at `https://harsh.bet/trip/` with base path `/trip/`.

Enter PIN **`6002`** once — the browser remembers unlock status in `localStorage` until you click **Lock**. The public `index.html` contains only the lock screen; all trip data and photos load lazily after unlock.

## Five phone-first sections

1. **Home** — Instant global search trigger, photo mosaic hero, live countdown, confirmed **Sat Dec 26 · 2:00 PM New Orleans Steamboat Company** anchor card, **Weather & jackets**, 5-day jump strip, and hotel cards.
2. **Calendar** — Day switcher (`Fri 25 – Tue 29`) with weather/jacket banner and Google Calendar-style clickable events featuring inline hyperlink chips to **Food / Map / Reminders**, official websites, and **Google Maps**.
3. **Food** — Prominent type-to-search input + location pills + cuisine genre filters (**Indian, Mexican, Italian, Vegan, Mediterranean, Ethiopian, Thai & Asian, Pizza, Cafe, Grocery, Road Stop**) + **Closest first** sort covering 64 egg-free vegetarian spots with color-coded proximity badges and explicit **From hotel:** drive/walk times.
4. **Map** — Prominent type-to-search input + area & type filters (**Attraction, Hotel, Parking, Beach & Park, Museum, River**) + **Closest first** sort, Transfer Day route card, optional custom start/return Maps links, color-coded proximity badges, explicit **From hotel:** and **Time there:** labels, and one-tap **Google Maps** buttons across 56 locations.
5. **Reminders** — Clean sectioned cards for **Clothes & Weather**, **Food & Egg-Free Diet**, **Steamboat & Tickets**, **Leaving & Exiting**, **Hotels & Rooms**, and **Phone & Road Essentials**, plus compact hotel info and collapsible sources & Commons credits.

## Festive touches

- Top-bar **Search** opens global search across Food, Map, Calendar events, and Reminders.
- Candy-cane top ribbon, hanging glowing Christmas string lights, ambient falling snow crystals (`❄` `❅` `❆`), **Let it snow!** blizzard button, and a **swirling snow & gold star burst on every tab change and day switch** (`prefers-reduced-motion` respected).
- Synthesized Web Audio API celesta bells, sleigh-bell shimmer, and a longer Jingle Bells motif (`app/holiday-audio.ts`) with mute toggle — zero external audio files.

## Development

Requires Node.js 22.13 or newer.

```bash
npm ci
npm test
npm run lint
npm run build:pages
```

See [AGENTS.md](AGENTS.md) for deployment and privacy rules.
