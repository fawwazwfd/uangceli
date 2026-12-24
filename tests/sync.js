/* Tes sinkron Google Drive dengan Google tiruan (tanpa internet). Jalankan: node tests/sync.js */
const { chromium, devices } = require("playwright");
const { spawn } = require("child_process");
const path = require("path");
const SITE = path.join(__dirname, "..", "site"), PORT = 8798, BASE = `http://localhost:${PORT}/`;
let fails = 0; const ok = (c, m) => { console.log((c ? "✓ " : "✗ ") + m); if (!c) fails++; };
const drive = new Map(); let nid = 1;
async function mock(ctx) {
  await ctx.route("**/config.js", async r => { const res = await r.fetch(); r.fulfill({ response: res, body: (await res.text()).replace(/googleClientId: "[^"]*"/, 'googleClientId: "tes.apps.googleusercontent.com"') }); });
  await ctx.route("https://accounts.google.com/**", r => { const u = new URL(r.request().url()); r.fulfill({ status: 302, headers: { location: u.searchParams.get("redirect_uri") + "#access_token=TOK&expires_in=3599&state=" + u.searchParams.get("state") } }); });
  await ctx.route("https://www.googleapis.com/**", async r => {
    const q = r.request(), u = new URL(q.url()); if (q.headers().authorization !== "Bearer TOK") return r.fulfill({ status: 401, body: "{}" });
    const cors = { "access-control-allow-origin": "*", "content-type": "application/json" };
    if (q.method() === "OPTIONS") return r.fulfill({ status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" } });
    if (u.pathname === "/drive/v3/files") return r.fulfill({ headers: cors, body: JSON.stringify({ files: [...drive.keys()].map(id => ({ id })) }) });
    let m = u.pathname.match(/^\/drive\/v3\/files\/(\w+)$/); if (m) return r.fulfill({ headers: cors, body: drive.get(m[1]) });
    m = u.pathname.match(/^\/upload\/drive\/v3\/files\/(\w+)$/); if (m) { drive.set(m[1], q.postData()); return r.fulfill({ headers: cors, body: "{}" }); }
    if (u.pathname === "/upload/drive/v3/files") { const body = q.postData().split("\r\n\r\n")[2].split("\r\n--")[0]; const id = "f" + nid++; drive.set(id, body); return r.fulfill({ headers: cors, body: JSON.stringify({ id }) }); }
    r.fulfill({ status: 404, body: "{}" });
  });
}
(async () => {
  const srv = spawn("python3", ["-m", "http.server", String(PORT)], { cwd: SITE, stdio: "ignore" }); await new Promise(r => setTimeout(r, 1200));
  const b = await chromium.launch(); const errs = [];
  const dev = async () => { const c = await b.newContext({ ...devices["iPhone 13"] }); await mock(c); const p = await c.newPage(); p.on("pageerror", e => errs.push(e.message)); return p; };
  const W = (p, ms) => p.waitForTimeout(ms);
  const closeCel = async p => { for (let i = 0; i < 8 && await p.isVisible("#cel"); i++) { await p.click("#celOk"); await W(p, 250); } };
  const register = async (p, pw) => {
    await p.goto(BASE); await W(p, 1000); await p.click("#igSkip"); await W(p, 400);
    await p.click("#onbGo"); await p.fill("#onbAge", "27"); await p.click("#onbGo"); await W(p, 300); await p.click("#sexPick [data-x=m]"); await W(p, 400); await p.click("#onbGo"); await W(p, 300);
    await p.fill("#vP1", pw); await p.fill("#vP2", pw); await p.check("#vAck"); await p.click("#onbGo"); await W(p, 3500);
    const code = (await p.textContent("#recCode")).trim(); await p.check("#recAck"); await p.click("#recOk"); await W(p, 400); await p.click("#lockCancel"); await W(p, 1500); await closeCel(p);
    if (await p.isVisible("#qmode")) await p.click("#qFull"); await W(p, 300); return code;
  };
  const add = async (p, t) => { await p.fill("#qIn", t); await p.click("#qadd button"); await W(p, 1000); await closeCel(p); };
  const listTxt = async p => { if (await p.isVisible("#secX")) await p.click("#secX"); if (await p.isVisible("#qmode")) await p.click("#qFull"); await p.click("#histBtn"); await W(p, 400); const s = await p.textContent("#list"); await p.click("#hX"); await W(p, 300); return s; };
  const syncNow = async p => { await p.click("#syncBtn"); await W(p, 2500); };
  try {
    // HP A
    const A = await dev(); await register(A, "Rahasia2026"); await add(A, "kopi kenangan 25rb, bensin 50rb");
    await A.click("#secBtn"); await W(A, 300); await A.click('[data-s="gson"]'); await W(A, 3500); await A.click("#secX");
    ok(drive.size === 1, "sinkron aktif: 1 file di Drive"); ok(!/kopi|kenangan|25000/i.test([...drive.values()][0]), "isi file di Drive terenkripsi");
    if (await A.isVisible("#affirm")) await W(A, 500);
    // HP B: pulihkan dari Drive di layar pertama
    const B = await dev(); await B.goto(BASE); await W(B, 1000); await B.click("#igSkip"); await W(B, 400);
    await B.click("#rstOpen"); await W(B, 300); await B.click("#rstDrive"); await W(B, 2500);
    await B.fill("#pwIn", "Rahasia2026"); await B.click("#pwOk"); await W(B, 4000); await B.click("#lockCancel"); await W(B, 2500); await closeCel(B);
    if (await B.isVisible("#qmode")) await B.click("#qFull"); await W(B, 400);
    ok(/Kopi kenangan/.test(await listTxt(B)) && /Bensin/.test(await listTxt(B)), "HP baru: data kembali setelah masuk Google + kata sandi");
    ok(await B.isVisible("#syncBtn"), "HP baru: sinkron langsung aktif");
    // B menambah, A menerima
    await add(B, "parkir 5rb"); await W(B, 6000);
    await syncNow(A); ok(/Parkir/.test(await listTxt(A)), "catatan dari HP B muncul di HP A");
    // A menghapus, B ikut terhapus
    await A.click("#histBtn"); await W(A, 400); await A.locator("#list .tx", { hasText: "Bensin" }).first().click(); await W(A, 500); await A.click("#del"); await W(A, 6000); await A.click("#hX"); await W(A, 300);
    await syncNow(B); ok(!/Bensin/.test(await listTxt(B)), "hapus di HP A ikut terhapus di HP B");
    // ganti kata sandi di A -> B ikut
    await A.click("#secBtn"); await W(A, 300); await A.click('[data-s="pass"]'); await W(A, 300);
    for (const v of ["Rahasia2026", "BaruSekali99", "BaruSekali99"]) { await A.fill("#pwIn", v); await A.click("#pwOk"); await W(A, 600); }
    await W(A, 9000); await A.click("#secX").catch(() => {}); await syncNow(B);
    await B.reload(); await W(B, 1500); if (await B.isVisible("#flash")) await B.click("#flOpen");
    await B.fill("#lockPw", "BaruSekali99"); await B.click("#lockGo"); await W(B, 3500); ok(!(await B.isVisible("#lock")), "kata sandi baru dari HP A berlaku di HP B");
    // HP C: akun baru lalu nyalakan sinkron -> gabung
    const C = await dev(); await register(C, "LainLagi123"); await add(C, "sate 30rb");
    await C.click("#secBtn"); await W(C, 300); await C.click('[data-s="gson"]'); await W(C, 2500);
    ok(await C.isVisible("#ovQ"), "HP dengan akun lain ditanya untuk menggabungkan"); await C.click("#qYes"); await W(C, 300);
    await C.fill("#pwIn", "BaruSekali99"); await C.click("#pwOk"); await W(C, 9000);
    const ct = await listTxt(C); ok(/Sate/.test(ct) && /Parkir/.test(ct) && /Kopi/.test(ct), "data HP C dan data di Drive tergabung");
    await syncNow(A); ok(/Sate/.test(await listTxt(A)), "catatan HP C sampai ke HP A");
    ok(!errs.length, "tidak ada error JavaScript" + (errs.length ? ": " + errs.join(" | ") : ""));
  } catch (e) { console.error(e); fails++; }
  await b.close(); srv.kill(); console.log(fails ? `\n${fails} tes gagal` : "\nSemua tes sinkron lolos"); process.exit(fails ? 1 : 0);
})();
