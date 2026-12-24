/*
 * Opens the trip without a connection, pictures included, from the first visit on.
 * A page load asks the network first, so a new version shows the next time it is opened online. The saved copy
 * answers when there is no connection, or when the network takes longer than three seconds.
 */
const APP = '/trip/';
const PREFIX = 'trip-app-';
const WAIT_MS = 3000;

const pathOf = (value, base) => new URL(value, base).pathname;
const isBuilt = (path) => path.startsWith(`${APP}_next/`);

/** The scripts, styles and icons the page names. */
function filesIn(html) {
  const urls = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((match) => new URL(match[1], self.location.origin));
  return [...new Set(urls
    .filter((url) => url.origin === self.location.origin && url.pathname.startsWith(APP) && !url.pathname.endsWith('/'))
    .map((url) => url.pathname + url.search))];
}

/** Save what the built files name: later parts of the page, fonts and pictures. One that fails is fetched again when it is needed. */
async function saveRest(cache, files) {
  const seen = new Set(files);
  const queue = [...files];
  while (queue.length) {
    const path = queue.shift();
    if (!/\.(?:css|js)$/.test(path)) continue;
    const hit = await cache.match(path);
    if (!hit) continue;
    const text = await hit.text();
    const named = [
      ...[...text.matchAll(/static\/chunks\/[\w.~-]+\.(?:css|js)/g)].map((match) => `${APP}_next/${match[0]}`),
      ...[...text.matchAll(/url\(["']?([^"')]+\.woff2)["']?\)/g)].map((match) => pathOf(match[1], self.location.origin + path)),
      ...[...text.matchAll(/images\/[\w.-]+\.(?:jpe?g|webp|png)/g)].map((match) => `${APP}${match[0]}`),
    ];
    for (const next of named) {
      if (seen.has(next)) continue;
      seen.add(next);
      await cache.add(next).then(() => queue.push(next)).catch(() => undefined);
    }
  }
}

/** Save a version whole, then drop the ones before it. A version is named by its hashed files. */
async function save(response) {
  const html = await response.text();
  const files = filesIn(html);
  const name = PREFIX + files.filter(isBuilt).map((path) => path.split('/').pop()).join('+');
  if (await caches.has(name)) return;
  const cache = await caches.open(name);
  try {
    await cache.addAll(files);
    await cache.put(APP, new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }));
  } catch (error) {
    await caches.delete(name);
    throw error;
  }
  const old = (await caches.keys()).filter((key) => key.startsWith(PREFIX) && key !== name);
  await Promise.all(old.map((key) => caches.delete(key)));
  await saveRest(cache, files);
}

async function keep(request, response) {
  const name = (await caches.keys()).filter((key) => key.startsWith(PREFIX)).pop();
  if (name) await (await caches.open(name)).put(request, response);
}

self.addEventListener('install', (event) => {
  event.waitUntil(fetch(APP, { cache: 'no-cache' }).then(save).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || !url.pathname.startsWith(APP)) return;

  if (request.mode === 'navigate') {
    // Only the app itself is saved. Help and any other page needs the network.
    if (url.pathname !== APP) return;
    const saved = () => caches.match(APP);
    const fresh = fetch(request);
    event.waitUntil(fresh.then((response) => (response.ok ? save(response.clone()) : undefined)).catch(() => undefined));
    const slow = new Promise((resolve) => { setTimeout(resolve, WAIT_MS); }).then(saved).then((hit) => hit ?? fresh);
    event.respondWith(Promise.race([fresh.catch(async () => (await saved()) ?? Response.error()), slow.catch(() => Response.error())]));
    return;
  }

  // Built files carry a hash in their name and the pictures don't change, so a saved one is used first.
  if (isBuilt(url.pathname) || url.pathname.startsWith(`${APP}images/`)) {
    event.respondWith(caches.match(request).then((hit) => hit ?? fetch(request).then((response) => {
      if (response.ok) event.waitUntil(keep(request, response.clone()));
      return response;
    })));
    return;
  }

  event.respondWith(fetch(request).then((response) => {
    if (response.status === 200) event.waitUntil(keep(request, response.clone()));
    return response;
  }).catch(async () => (await caches.match(request)) ?? Response.error()));
});
