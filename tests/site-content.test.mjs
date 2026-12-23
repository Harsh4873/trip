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
    /Portofino/,
    /Hilton Pensacola/,
    /PNSPEHF/,
    /Pensacola/,
    /New Orleans/,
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
  assert.ok(hrefs.length >= 45, `expected many source hrefs, got ${hrefs.length}`);
  for (const href of hrefs) {
    assert.match(href, /^https?:\/\//, href);
  }
});

test("uses phone-first 5 tabs (Home, Calendar, Food, Map, Reminders) with no checklists or money/comparison bloat", async () => {
  const [data, dash] = await Promise.all([
    read("app/nola-content.ts"),
    read("app/ChristmasDashboard.tsx"),
  ]);

  for (const tab of ["Home", "Calendar", "Food", "Map", "Reminders"]) {
    assert.ok(dash.includes(`label: "${tab}"`), `missing tab ${tab}`);
  }
  assert.doesNotMatch(dash, /type="checkbox"/);
  assert.doesNotMatch(dash, /Compare all 4 rooms|Expenses|estimatedAmount|actualAmount/i);
  assert.match(dash, /EventSheet/);
  assert.match(dash, /GlobalSearchModal/);
  assert.match(dash, /Search entire trip/);
  assert.match(dash, /From hotel:/);
  assert.match(dash, /Time there:/);
  assert.match(dash, /holiday-audio/);
  assert.match(dash, /<Snowfall/);
  assert.match(dash, /triggerSnowBurst/);
  assert.match(dash, /Let it snow!/);
  assert.match(dash, /parseProximity/);
  assert.match(dash, /Closest first/);
  assert.match(dash, /fairy-strand/);
  assert.match(dash, /remHits/);
  assert.match(dash, /View location in Map/);
  assert.match(dash, /Google Maps/);
  assert.match(dash, /aria-label="Search food spots"/);
  assert.match(dash, /aria-label="Search map places"/);

  // Food genres & added cuisines
  for (const genre of ["Indian", "Mexican", "Italian", "Vegan", "Mediterranean", "Ethiopian", "Asian", "Pizza", "Cafe", "Grocery"]) {
    assert.ok(data.includes(`genre: "${genre}"`), `missing genre ${genre}`);
  }
  const foodCount = [...data.matchAll(/id:\s*"fd-[^"]+"/g)].length;
  const mapCount = [...data.matchAll(/id:\s*"mp-[^"]+"/g)].length;
  assert.ok(foodCount >= 64, `expected >= 64 food spots, got ${foodCount}`);
  assert.ok(mapCount >= 56, `expected >= 56 map places, got ${mapCount}`);
  assert.match(data, /relatedLinks:\s*\[/);
  assert.match(data, /fromHotel:\s*"/);
  assert.match(data, /stayTime:\s*"/);
  for (const spot of [
    "Namaste NOLA",
    "Saffron NOLA",
    "Aroma Indian Cuisine",
    "Thaihey NOLA",
    "Budsi's Authentic Thai",
    "Felipe's Taqueria",
    "The Velvet Cactus",
    "1000 Figs",
    "Anatolia Mediterranean",
    "I-Tal Garden",
    "Lamara Coffee & Kitchen",
    "Angelo Brocato",
    "El Gato Negro",
    "Juan's Flying Burrito",
    "Barracuda",
    "Domenica",
    "Paladar 511",
    "Breads on Oak",
    "Shaya",
    "Café Abyssinia",
    "Sky's Pizza Pie",
    "Louis Armstrong Park",
    "French Market",
    "Historic New Orleans Collection",
    "Audubon Aquarium",
    "Audubon Park",
    "Audubon Zoo",
    "Crescent Park",
    "Backstreet Cultural Museum",
    "Music Box Village",
    "Newcomb Art Museum",
    "Lafitte's Blacksmith Shop",
    "Botanical Garden & Storyland",
    "Casino Beach",
    "Opal Beach",
    "Hilton Pensacola Beach",
    "Shoreline Park",
    "Downtown Palafox Street",
    "Plaza Ferdinand VII",
    "Blue Wahoos Stadium",
    "Bruce Beach Park",
    "Bay Bluffs Preserve",
    "Big Lagoon State Park",
    "Tarkiln Bayou Preserve",
    "Perdido Key State Park",
    "Johnson Beach",
    "Pensacola Museum of Art",
    "Taste of India",
    "Agapi Bistro + Garden",
    "Jordan Valley Restaurant",
    "Levant Mediterranean Grill",
    "In & Out Kitchen",
    "SaBai on Jefferson",
    "Siam Thai Cuisine",
    "Momotaro Ramen",
    "O'Zone Pizza Pub",
    "Lamonte Gelato",
    "Craft Gourmet Bakery",
    "Cactus Flower Cafe",
    "Cactus Cantina",
    "Pedro's Tacos",
    "Angelena's",
    "Bonelli's",
    "Papa's Pizza",
    "End of the Line",
  ]) {
    assert.ok(data.includes(spot), `missing spot: ${spot}`);
  }

  // Confirmed Steamboat Dec 26 2 PM + Reminders sections + privacy
  assert.match(data, /New Orleans Steamboat Company/);
  assert.match(data, /Boarding 2:00 PM/);
  assert.match(data, /locked: true/);
  for (const sec of [
    "Clothes & Weather",
    "Food & Egg-Free Diet",
    "Steamboat & Tickets",
    "Leaving & Exiting",
    "Hotels & Rooms",
    "Phone & Road Essentials",
  ]) {
    assert.ok(data.includes(sec), `missing reminder section ${sec}`);
  }
  assert.doesNotMatch(data, /Flying L|Bandera|Harsh Dave|Honda Accord|\bKaty\b|@gmail\.com/i);
  assert.match(data, /Hilton Pensacola Beach/);
  assert.match(data, /mp-hilton/);
  assert.match(data, /12 Via de Luna Dr/);
  assert.match(data, /PNSPEHF/);
  assert.match(data, /11:00 AM CT/);
  assert.doesNotMatch(data, /Hampton Inn|mp-hampton|PNSFLHX|King Executive|Gilligan/);
  assert.doesNotMatch(data, /Portofino|mp-portofino|5 Portofino|5-1002|10:00 AM CT/);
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
