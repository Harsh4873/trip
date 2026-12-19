# Trip Roadbook Maintenance

Trip is the owner's private, PIN-gated, phone-first travel guide published at `https://harsh.bet/trip/` (base path `/trip/`).

## Product Boundary

- Trip lives on `main` and exports statically via Next.js (`npm run build:pages`) to `out/`.
- `app/PinGate.tsx` renders only a lock screen in `out/index.html` and lazy-loads `app/TripPlanner.tsx` after PIN unlock (`"6002"`). Unlock state is remembered in `localStorage` so invited travelers stay signed in until clicking Lock.
- Never inline hotel names, itineraries, addresses, restaurants, attractions, or trip notes into `out/index.html`, `app/layout.tsx`, `app/page.tsx`, or `app/PinGate.tsx`.
- Retired Bandera / Flying L Ranch content, expense/budget trackers, room-comparison matrices, and interactive checklists stay removed.
- Five phone-first tabs: **Home**, **Calendar** (Google Calendar-style tap-to-expand event sheet with inline hyperlinks to Map/Food/Reminders, websites, and Google Maps), **Food** (prominent type-to-search + location + cuisine genre filters with `From hotel:` drive/walk times), **Map** (prominent type-to-search + area + type filters with `From hotel:` and `Time there:` badges + Google Maps links), and **Reminders** (sectioned cards for Clothes & Weather, Food & Diet, Steamboat & Tickets, Leaving & Exiting, Hotels & Rooms, and Phone & Road).
- Global search searches Food, Map, Calendar events, and Reminders. Food & Map include color-coded hotel proximity badges and a `Closest first` sort. Candy-cane header ribbon, hanging glowing lights, ambient falling snow crystals, tab-change snow/star burst transitions, `Let it snow!` blizzard button, and Web Audio celesta/sleigh-bell chimes (`app/holiday-audio.ts`) respect `prefers-reduced-motion`.
- Keep `noindex,nofollow`, `public/robots.txt` (`Disallow: /`), no `sitemap.xml`, and no `CNAME` inside `out/`.
- All photos in `public/images/` must carry verified reusable licenses and Wikimedia Commons credits. Label illustrative photos clearly.

## Verification

- Never open the deployed site, a browser preview, rendered output, or live URLs. The owner verifies production visually.
- Review source and generated paths as text, and run `npm test`, `npm run lint`, and `npm run build:pages` (or confirm CI and Deploy Pages runs on GitHub Actions when Node is unavailable locally).

## Ship every change to harsh.bet

A request to add a feature, fix a bug, or change this app is standing permission to deploy it to the harsh.bet domain in the same session so the owner can see it immediately. Do not stop at local code. Do not wait for a separate commit, push, or deploy ask.

1. Implement and verify from source using this repository's tests, lint, and static build.
2. Commit on `main` as GitHub user `Harsh4873` (`Harsh4873 <43502626+Harsh4873@users.noreply.github.com>`). Verify with `gh api user` and the commit author. Never invent or switch identity.
3. Keep commit messages and code free of AI fingerprints: no `Co-authored-by:` trailers, no `Made-with: Cursor`, and no Cursor / Codex / Claude / Copilot / ChatGPT / Claude Code taglines, comments, or metadata. If the environment injects a trailer, rewrite the commit with git plumbing (`git commit-tree`) before pushing so GitHub never sees an AI co-author.
4. Push to `origin/main`. That push runs `.github/workflows/deploy-pages.yml` and `.github/workflows/ci.yml` and deploys to GitHub Pages on `harsh.bet/trip/`.
5. Confirm the workflow with `gh run list` / `gh run view`. Never open the live site or a browser preview to verify — the owner checks production.

Do not force-push to `main`. Leave unrelated dirty files out of the commit.

## Privacy

- This repository deploys publicly. Never commit the owner's real name, personal email, home location, origin city, vehicle plate or specific private car details, confirmation numbers, payment info, Hilton account IDs, or traveler names.
- Refer to "the owner" generically; the GitHub commit identity `Harsh4873` is the only owner reference that belongs in the repository.
