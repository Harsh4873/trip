import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);

test("static Pages export keeps the PIN shell free of itinerary content", async () => {
  try {
    await access(new URL("out/index.html", root));
  } catch {
    assert.ok(true, "pages build not present; skipped");
    return;
  }

  const html = await readFile(new URL("out/index.html", root), "utf8");
  assert.match(html, /noindex,nofollow|noindex, nofollow|noindex/);
  for (const leaked of [
    /Flying L/,
    /Bandera/,
    /Homewood Suites/,
    /Hampton Inn/,
    /Portofino/,
    /Hilton Pensacola/,
    /Pensacola Beach/,
    /New Orleans/,
    /317 N Rampart/,
    /2 Via De Luna/,
    /5 Portofino/,
    /12 Via de Luna/,
    /MSYFRHW/,
    /PNSFLHX/,
    /PNSPEHF/,
    /5-1002/,
    /Steamboat/,
    /Cafe du Monde/,
    /Celebration in the Oaks/,
    /Fort Pickens/,
    /Taste of India/,
    /End of the Line/,
    /Saffron NOLA/,
    /Nirvana/,
    /6002/,
  ]) {
    assert.doesNotMatch(html, leaked);
  }
  assert.match(html, /Ready to roll|4-digit|passcode|PIN/i);
  await assert.rejects(access(new URL("out/CNAME", root)));
  await assert.rejects(access(new URL("out/sitemap.xml", root)));
});
