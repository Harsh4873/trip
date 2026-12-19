# Trip guide

Phone-first, PIN-gated trip guide for **Christmas Road Trip 2026: New Orleans, LA + Pensacola Beach, FL** (Fri, Dec 25 – Tue, Dec 29, 2026), served at `https://harsh.bet/trip/` with base path `/trip/`.

Enter PIN **`6002`** once — the browser remembers unlock status in `localStorage` until you click **Lock**. The public `index.html` contains only the lock screen; all trip data and photos load lazily after unlock.

## Five phone-first sections

1. **Home** — Instant global search trigger, photo mosaic hero, live countdown, confirmed **Sat Dec 26 · 2:00 PM New Orleans Steamboat Company** anchor card, **Weather & jackets**, 5-day jump strip, and hotel cards.
2. **Calendar** — Day switcher (`Fri 25 – Tue 29`) with weather/jacket banner and Google Calendar-style clickable events featuring inline hyperlink chips to **Food / Map / Reminders**, official websites, and **Google Maps**.
3. **Food** — Prominent type-to-search input + location pills + cuisine genre filters (**Indian, Mexican, Italian, Vegan, Mediterranean, Ethiopian, Pizza, Cafe, Grocery, Road Stop**) covering 44 egg-free vegetarian spots with explicit **From hotel:** drive/walk times.
4. **Map** — Prominent type-to-search input + area & type filters (**Attraction, Hotel, Parking, Beach & Park, Museum, River**), Transfer Day route card, optional custom start/return Maps links, explicit **From hotel:** and **Time there:** badges, and one-tap **Google Maps** buttons across 36 locations.
5. **Reminders** — Clean sectioned cards for **Clothes & Weather**, **Food & Egg-Free Diet**, **Steamboat & Tickets**, **Leaving & Exiting**, **Hotels & Rooms**, and **Phone & Road Essentials**, plus compact hotel info and collapsible sources & Commons credits.

## Festive touches

- Top-bar **Search** opens global search across Food, Map, Calendar events, and Reminders.
- Toggleable **falling snow**, twinkling header string lights, cranberry/pine/gold accents, and smooth animations (`prefers-reduced-motion` respected).
- Synthesized Web Audio API chimes and a Jingle Bells snippet (`app/holiday-audio.ts`) with mute toggle — zero external audio files.

## Development

Requires Node.js 22.13 or newer.

```bash
npm ci
npm test
npm run lint
npm run build:pages
```

See [AGENTS.md](AGENTS.md) for deployment and privacy rules.
