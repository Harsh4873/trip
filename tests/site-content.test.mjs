import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);

const read = (rel) => readFile(new URL(rel, root), "utf8");

function hrefsFrom(source) {
  return [...source.matchAll(/\bhref:\s*"([^"]+)"/g)].map((match) => match[1]);
}

test("keeps the site standalone and Pages-safe", async () => {
  const [config, workflow, layout, page, pinGate, packageJson] = await Promise.all([
    read("next.config.ts"),
    read(".github/workflows/deploy-pages.yml"),
    read("app/layout.tsx"),
    read("app/page.tsx"),
    read("app/PinGate.tsx"),
    read("package.json"),
  ]);

  assert.match(config, /basePath: "\/trip"/);
  assert.match(workflow, /test ! -e out\/CNAME/);
  assert.match(layout, /index: false/);
  assert.match(layout, /canonical: "\/trip\/"/);
  assert.match(page, /<PinGate \/>/);
  assert.match(pinGate, /"6002": "nola"/);
  assert.match(pinGate, /"3605": "bandera"/);
  assert.match(pinGate, /PIN_TRIPS/);
  assert.match(pinGate, /sessionStorage/);
  assert.match(pinGate, /dynamic\(\(\) => import\("\.\/TripPlanner"\)\)/);
  assert.doesNotMatch(page, /_sites-preview|SkeletonPreview/);
  assert.doesNotMatch(packageJson, /react-loading-skeleton/);
  await assert.rejects(access(new URL("public/CNAME", root)));
});

test("keeps noindex/nofollow and does not add a sitemap", async () => {
  const layout = await read("app/layout.tsx");
  assert.match(layout, /<meta name="robots" content="noindex,nofollow"/);
  assert.match(layout, /follow: false/);
  await assert.rejects(access(new URL("public/sitemap.xml", root)));
  await assert.rejects(access(new URL("app/sitemap.ts", root)));
});

test("every external link in content data has an http(s) URL", async () => {
  for (const file of ["app/bandera-content.ts", "app/nola-content.ts"]) {
    const data = await read(file);
    const hrefs = hrefsFrom(data);
    assert.ok(hrefs.length >= 20, `${file}: expected many source hrefs, got ${hrefs.length}`);
    for (const href of hrefs) {
      assert.match(href, /^https?:\/\//, `${file} ${href}`);
    }
  }
});

test("PinGate lazy-loads TripPlanner and keeps trip content out of lock screen", async () => {
  const [pinGate, planner] = await Promise.all([
    read("app/PinGate.tsx"),
    read("app/TripPlanner.tsx"),
  ]);
  assert.match(pinGate, /dynamic\(\(\) => import\("\.\/TripPlanner"\)\)/);
  assert.doesNotMatch(pinGate, /bandera-content/);
  assert.doesNotMatch(pinGate, /nola-content/);
  assert.doesNotMatch(pinGate, /Homewood/);
  assert.doesNotMatch(pinGate, /Hampton/);
  assert.doesNotMatch(pinGate, /Pensacola/);
  assert.doesNotMatch(pinGate, /New Orleans/);
  assert.doesNotMatch(pinGate, /Rampart/);
  assert.doesNotMatch(pinGate, /Via De Luna/);
  assert.doesNotMatch(pinGate, /Cafe du Monde/);
  assert.doesNotMatch(pinGate, /Celebration in the Oaks/);
  assert.match(pinGate, />TR</);
  assert.match(pinGate, /Trip roadbook/);
  assert.match(planner, /import\("\.\/bandera-content"\)/);
  assert.match(planner, /import\("\.\/nola-content"\)/);
  assert.match(planner, /dynamic\(\(\) => import\("\.\/ChristmasDashboard"\)\)/);
  assert.doesNotMatch(planner, /trip-switcher|onTripId|trip-roadbook-selected/);
});

test("does not expose owner real name, personal email, or vehicle details in Christmas trip", async () => {
  const [bandera, nola, dash, planner, pinGate, layout] = await Promise.all([
    read("app/bandera-content.ts"),
    read("app/nola-content.ts"),
    read("app/ChristmasDashboard.tsx"),
    read("app/TripPlanner.tsx"),
    read("app/PinGate.tsx"),
    read("app/layout.tsx"),
  ]);
  const joined = `${bandera}\n${nola}\n${dash}\n${planner}\n${pinGate}\n${layout}`;
  assert.doesNotMatch(joined, /Harsh Dave/);
  assert.doesNotMatch(joined, /\bBoss\b/);
  assert.doesNotMatch(joined, /@gmail\.com/);
  assert.doesNotMatch(nola, /Honda Accord/i);
  assert.doesNotMatch(nola, /\bKaty\b/);
  assert.doesNotMatch(nola, /College Station/);
});

test("Christmas Road Trip 2026 encodes both hotels, exact room types, dates, and research", async () => {
  const [nola, dash] = await Promise.all([
    read("app/nola-content.ts"),
    read("app/ChristmasDashboard.tsx"),
  ]);

  // Correct 2026 calendar weekdays & dates
  assert.match(nola, /Fri, Dec 25 – Tue, Dec 29, 2026/);
  assert.match(nola, /2026-12-25T16:00:00-06:00/);
  assert.match(nola, /2026-12-27T11:00:00-06:00/);
  assert.match(nola, /2026-12-27T16:00:00-06:00/);
  assert.match(nola, /2026-12-29T11:00:00-06:00/);

  // Hotels & room categories
  assert.match(nola, /Homewood Suites by Hilton New Orleans French Quarter/);
  assert.match(nola, /MSYFRHW/);
  assert.match(nola, /317 N Rampart St/);
  assert.match(nola, /901 Poydras/);
  assert.match(nola, /1 King Studio Courtyard View/);
  assert.match(nola, /Hampton Inn Pensacola Beach/);
  assert.match(nola, /PNSFLHX/);
  assert.match(nola, /2 Via De Luna Dr/);
  assert.match(nola, /Two Queens Pool View Room Plan/);
  assert.match(nola, /One King Gulf View Balcony NS/);
  assert.match(nola, /King Executive Suite/);

  // Practical facts & research additions
  assert.match(nola, /Egg-free vegetarian/);
  assert.match(nola, /Bob Sikes Bridge/);
  assert.match(nola, /208\.7 miles|208\.7 mi/);
  assert.match(nola, /3 hours 59 minutes|3h 59m/);
  assert.match(nola, /Celebration in the Oaks/);
  assert.match(nola, /Fort Pickens/);
  assert.match(nola, /National Naval Aviation Museum/);
  assert.match(nola, /Historic Pensacola Village/);
  assert.match(nola, /End of the Line Café/);
  assert.match(nola, /Taste of India/);
  assert.match(nola, /Rouses Market/);
  assert.match(nola, /Publix/);
  assert.match(nola, /Ever'man/);
  assert.match(nola, /51°F/);
  assert.match(nola, /estimatedAmount: "130"/);
  assert.match(nola, /estimatedAmount: "30"/);

  // Dashboard interactive sections
  for (const label of [
    "Overview",
    "Itinerary",
    "Hotels",
    "Rooms",
    "Food",
    "Route & Map",
    "Expenses",
    "Checklist",
    "Notes",
  ]) {
    assert.ok(dash.includes(label), `ChristmasDashboard missing tab ${label}`);
  }
  assert.match(dash, /localStorage/);
  assert.match(dash, /Unassigned/);
  assert.match(dash, /copy|Copy address/i);
});

test("keeps verified Wikimedia Commons photos on disk with credits", async () => {
  const nola = await read("app/nola-content.ts");
  const expectedFiles = [
    "jackson-square.webp",
    "cafe-du-monde.webp",
    "steamboat-natchez.webp",
    "st-charles-streetcar.webp",
    "garden-district.webp",
    "frenchmen-street.webp",
    "celebration-oaks.webp",
    "city-park.webp",
    "honey-island.webp",
    "pensacola-pier.jpg",
    "pensacola-beach.jpg",
    "fort-pickens.jpg",
    "pensacola-lighthouse.jpg",
    "naval-aviation.jpg",
    "uss-alabama.jpg",
  ];
  for (const file of expectedFiles) {
    assert.ok(nola.includes(`/images/${file}`), `nola-content missing photo ${file}`);
    await access(new URL(`public/images/${file}`, root));
  }
});

test("preserves archived Bandera roadbook under PIN 3605", async () => {
  const data = await read("app/bandera-content.ts");
  assert.match(data, /Flying L Ranch/);
  assert.match(data, /675 Flying L Dr, Bandera, TX 78003/);
  assert.match(data, /Thu Nov 26 to Sun Nov 29, 2026/);
  assert.match(data, /originCity: "Katy, TX"/);
  const unverifiedCount = (data.match(/unverified:\s*true/g) ?? []).length;
  assert.ok(unverifiedCount >= 15, `expected Bandera UNVERIFIED flags, got ${unverifiedCount}`);
});
