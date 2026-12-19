import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);
const read = (rel) => readFile(new URL(rel, root), "utf8");

function hrefsFrom(source) {
  return [...source.matchAll(/\bhref:\s*"([^"]+)"/g)].map((match) => match[1]);
}

test("keeps the site standalone, Pages-safe, and free of Bandera/Flying L", async () => {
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
  assert.match(pinGate, /"6002"/);
  assert.match(pinGate, /localStorage/);
  assert.doesNotMatch(pinGate, /sessionStorage/);
  assert.doesNotMatch(pinGate, /3605/);
  assert.doesNotMatch(pinGate, /bandera/i);
  assert.match(pinGate, /dynamic\(\(\) => import\("\.\/TripPlanner"\)\)/);
  assert.doesNotMatch(packageJson, /react-loading-skeleton/);
  await assert.rejects(access(new URL("public/CNAME", root)));
  await assert.rejects(access(new URL("app/bandera-content.ts", root)));
  await assert.rejects(access(new URL("public/images/downtown-bandera.webp", root)));
});

test("keeps noindex/nofollow and no sitemap", async () => {
  const layout = await read("app/layout.tsx");
  assert.match(layout, /<meta name="robots" content="noindex,nofollow"/);
  assert.match(layout, /follow: false/);
  await assert.rejects(access(new URL("public/sitemap.xml", root)));
  await assert.rejects(access(new URL("app/sitemap.ts", root)));
});

test("PinGate keeps trip details out of the lock screen bundle", async () => {
  const [pinGate, planner] = await Promise.all([
    read("app/PinGate.tsx"),
    read("app/TripPlanner.tsx"),
  ]);
  for (const forbidden of [
    /Homewood/,
    /Hampton/,
    /Pensacola/,
    /New Orleans/,
    /Rampart/,
    /Via De Luna/,
    /Steamboat/,
    /nola-content/,
    /bandera-content/,
    /Flying L/,
  ]) {
    assert.doesNotMatch(pinGate, forbidden);
  }
  assert.match(planner, /import\("\.\/nola-content"\)/);
  assert.match(planner, /dynamic\(\(\) => import\("\.\/ChristmasDashboard"\)\)/);
});

test("every external link in nola-content has an http(s) URL", async () => {
  const data = await read("app/nola-content.ts");
  const hrefs = hrefsFrom(data);
  assert.ok(hrefs.length >= 40, `expected many source hrefs, got ${hrefs.length}`);
  for (const href of hrefs) {
    assert.match(href, /^https?:\/\//, href);
  }
});

test("encodes locked Steamboat Dec 26 2 PM, Indian/veg spots, attractions, weather, and exit guides", async () => {
  const [data, dash] = await Promise.all([
    read("app/nola-content.ts"),
    read("app/ChristmasDashboard.tsx"),
  ]);

  // Confirmed non-negotiable anchor
  assert.match(data, /New Orleans Steamboat Company/);
  assert.match(data, /Boarding 2:00 PM/);
  assert.match(data, /Sails 2:30 PM/);
  assert.match(data, /400 Toulouse St/);
  assert.match(data, /101 Saint Louis St/);
  assert.match(data, /locked: true/);

  // Weather, jackets, leaving & exiting
  assert.match(data, /51°F/);
  assert.match(data, /58–64°F/);
  assert.match(data, /Warm outer jacket/);
  assert.match(data, /Windbreaker/);
  assert.match(data, /Leaving New Orleans · Sun Dec 27/);
  assert.match(data, /Leaving Pensacola Beach · Tue Dec 29/);
  assert.match(data, /Bob Sikes Bridge/);
  assert.match(data, /REAL ID/);

  // Hotels & key rules
  assert.match(data, /Homewood Suites by Hilton New Orleans French Quarter/);
  assert.match(data, /Hampton Inn Pensacola Beach/);
  assert.match(data, /King Executive Suite/);
  assert.match(data, /901 Poydras/);

  // Expanded Indian & vegan food
  for (const spot of [
    "Namaste NOLA",
    "Saffron NOLA",
    "Nirvana Indian Cuisine",
    "Taj Mahal Indian Cuisine",
    "Mantra Original Indian",
    "Turmeric Indian Cuisine",
    "Punjabi Dhaba #2",
    "2 Phat Vegans",
    "Sweet Soulfood",
    "Indian Delight",
    "Tandoor Indian Cuisine",
    "Taste of India",
    "Indian Grill",
    "Dinner India",
    "End of the Line Café",
  ]) {
    assert.ok(data.includes(spot), `missing food spot: ${spot}`);
  }

  // Expanded attractions
  for (const place of [
    "Celebration in the Oaks",
    "The Presbytère",
    "Mardi Gras World",
    "JAMNOLA",
    "Vue Orleans",
    "Oak Alley Plantation",
    "Fort Pickens",
    "National Naval Aviation Museum",
    "Pensacola Lighthouse",
    "Graffiti Bridge",
    "Gulf Breeze Zoo",
    "USS Alabama",
  ]) {
    assert.ok(data.includes(place), `missing attraction: ${place}`);
  }

  // Clean 5-tab UI, NO Flying L, NO money tracker
  for (const label of ["Home", "Plan", "Eat", "Explore", "Stays & Pack"]) {
    assert.ok(dash.includes(label), `missing tab ${label}`);
  }
  assert.doesNotMatch(dash, /Expenses|estimatedAmount|actualAmount|splitByTravelers/);
  assert.doesNotMatch(data, /Flying L|Bandera|Harsh Dave|Honda Accord|\bKaty\b|@gmail\.com/i);
});

test("keeps all 23 verified Wikimedia Commons photos on disk", async () => {
  const data = await read("app/nola-content.ts");
  const expectedFiles = [
    "jackson-square.webp",
    "pensacola-pier.jpg",
    "pensacola-beach.jpg",
    "steamboat-natchez.webp",
    "celebration-oaks.webp",
    "cafe-du-monde.webp",
    "st-charles-streetcar.webp",
    "garden-district.webp",
    "frenchmen-street.webp",
    "city-park.webp",
    "honey-island.webp",
    "bourbon-street.jpg",
    "presbytere.jpg",
    "nola-riverfront.jpg",
    "oak-alley.jpg",
    "fort-pickens.jpg",
    "pensacola-lighthouse.jpg",
    "naval-aviation.jpg",
    "graffiti-bridge.jpg",
    "uss-alabama.jpg",
    "paneer-naan.jpg",
    "masala-dosa.jpg",
    "indian-thali.jpg",
  ];
  for (const file of expectedFiles) {
    assert.ok(data.includes(`/images/${file}`), `missing photo ref ${file}`);
    await access(new URL(`public/images/${file}`, root));
  }
});
