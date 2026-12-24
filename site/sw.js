/* Service worker: simpan seluruh aplikasi + pembaca foto agar bisa dibuka tanpa internet. */
const VERSION = "__BUILD__";
const CACHE = "keuanganku-" + VERSION;
const SHELL = ["./", "index.html", "app.js", "parse.js", "market.json", "manifest.webmanifest", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "privacy.html", "terms.html", "config.js", "legal.js", "oauth.html", "oauth.js"];
const KEEP = ["keuanganku-ready", "keuanganku-share"];
const OCR = ["vendor/tesseract.min.js", "vendor/worker.min.js", "vendor/tesseract-core-simd-lstm.wasm.js", "vendor/tesseract-core-lstm.wasm.js", "vendor/lang/ind.traineddata.gz", "vendor/lang/eng.traineddata.gz"];

self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(SHELL.map(u => new Request(u, { cache: "reload" })));
    // pembaca foto: salin dari versi sebelumnya (tidak diunduh ulang) supaya update cepat terpasang
    try { for (const k of await caches.keys()) { if (k === CACHE || !k.startsWith("keuanganku-") || KEEP.includes(k)) continue; const o = await caches.open(k); for (const u of OCR) { if (await c.match(u)) continue; const hit = await o.match(u); if (hit) await c.put(u, hit); } } } catch (err) {}
    self.skipWaiting();
  })());
});

async function fillOCR() {
  try { const c = await caches.open(CACHE); for (const u of OCR) if (!(await c.match(u))) await c.add(new Request(u, { cache: "reload" }));
    const m = await caches.open("keuanganku-ready"); await m.put("ok", new Response("1")); } catch (err) { /* dicoba lagi saat online */ }
}

self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE && !KEEP.includes(k)) await caches.delete(k);
    await self.clients.claim();
    fillOCR();
  })());
});

self.addEventListener("fetch", e => {
  const req = e.request;
  // Terima resi yang dibagikan dari aplikasi lain (m-banking, galeri): simpan sementara di perangkat lalu buka Catat Kilat.
  if (req.method === "POST" && new URL(req.url).pathname.endsWith("/share-target")) {
    e.respondWith((async () => {
      try {
        const fd = await req.formData(), c = await caches.open("keuanganku-share"), t = Date.now(); let i = 0;
        for (const f of fd.getAll("files")) if (f && f.size) await c.put("./__share/" + t + "_" + (i++), new Response(f, { headers: { "Content-Type": f.type || "image/jpeg" } }));
        const text = ["title", "text", "url"].map(k => fd.get(k)).filter(v => typeof v === "string" && v.trim()).join("\n");
        if (text) await c.put("./__share/" + t + "_t", new Response(text, { headers: { "Content-Type": "text/plain" } }));
      } catch (err) {}
      return Response.redirect(new URL("./?shared=1", self.registration.scope).href, 303);
    })());
    return;
  }
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    if (new URL(req.url).pathname.endsWith("/market.json")) {
      try { const res = await fetch(req, { cache: "no-store" }); if (res.ok) { c.put("market.json", res.clone()); return res; } } catch (err) {}
      return (await c.match("market.json")) || new Response("{}", { headers: { "Content-Type": "application/json" } });
    }
    const hit = await c.match(req, { ignoreSearch: true }) || (req.mode === "navigate" ? await c.match("index.html") : null);
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res.ok && new URL(req.url).pathname.includes("/vendor/")) c.put(req, res.clone());
      return res;
    } catch (err) {
      return new Response("Offline", { status: 503 });
    }
  })());
});
