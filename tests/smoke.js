/* Tes asap Keuanganku. Jalankan: npm i playwright && npx playwright install chromium && node tests/smoke.js */
const { chromium, devices } = require("playwright");
const { spawn } = require("child_process");
const path = require("path"), fs = require("fs"), os = require("os");
const SITE = path.join(__dirname, "..", "site"), PORT = 8799, URL = `http://localhost:${PORT}/`;
let fails = 0; const ok = (c, m) => { console.log((c ? "✓ " : "✗ ") + m); if (!c) fails++; };
(async () => {
  const srv = spawn("python3", ["-m", "http.server", String(PORT)], { cwd: SITE, stdio: "ignore" });
  await new Promise(r => setTimeout(r, 1200));
  const b = await chromium.launch(); const c = await b.newContext({ ...devices["iPhone 13"], acceptDownloads: true }); const p = await c.newPage();
  const errs = []; p.on("pageerror", e => errs.push(e.message)); p.on("console", m => { if (m.type() === "error" && !/404|Failed to load/.test(m.text())) errs.push(m.text()); });
  const W = ms => p.waitForTimeout(ms), closeCel = async () => { for (let i = 0; i < 8 && await p.isVisible("#cel"); i++) { await p.click("#celOk"); await W(250); } };
  const pin = async d => { for (const k of d) await p.click(`#pad [data-k="${k}"]`); };
  try {
    await p.goto(URL); await W(1200);
    ok(await p.isVisible("#instG"), "layar 'pasang dulu' muncul di browser"); await p.click("#igSkip"); await W(500);
    await p.click("#onbGo"); await p.fill("#onbAge", "27"); await p.click("#onbGo"); await W(300); await p.click("#sexPick [data-x=m]"); await W(500); await p.click("#onbGo"); await W(300);
    await p.fill("#vP1", "Rahasia2026"); await p.fill("#vP2", "Rahasia2026"); await p.check("#vAck"); await p.click("#onbGo"); await W(3500);
    const code = (await p.textContent("#recCode")).trim(); ok(/^[0-9A-Z]{4}(-[0-9A-Z]{4}){4}$/.test(code), "kode pemulihan dibuat");
    await p.check("#recAck"); await p.click("#recOk"); await W(400); await pin("482913"); await W(400); await pin("482913"); await W(7000); await closeCel();
    ok(!(await p.isVisible("#qmode")), "setelah PIN langsung ke mode lengkap"); await p.click("#add2"); await W(300); ok(await p.isVisible("#qmode"), "+ Catat membuka Mode Kilat");
    await p.click("#qSeg [data-t=in]"); await p.fill("#qAmt", "9000000"); await p.click("#qGo"); await W(900); await closeCel();
    ok(/Total aset Rp9\.000\.000/.test(await p.textContent("#qNet")), "total aset ikut berubah");
    if (await p.isVisible("#qmode")) await p.click("#qFull"); await W(300);
    await p.fill("#qIn", "kopi kenangan 25rb, bensin 50rb"); await p.click("#qadd button"); await W(1200); await closeCel();
    const raw = await p.evaluate(async () => { const d = await new Promise(r => { const q = indexedDB.open("keuanganku-brankas"); q.onsuccess = () => r(q.result); }); let t = ""; for (const st of ["tx", "meta", "assets", "inbox"]) t += await new Promise(r => { const x = d.transaction(st).objectStore(st).getAll(); x.onsuccess = () => r(JSON.stringify(x.result, (k, v) => v instanceof Uint8Array ? "" : v)); }); return t; });
    ok(!/kopi|kenangan|bensin|9000000|25000|profile|theme/i.test(raw), "penyimpanan hanya berisi data terenkripsi");
    // Catat Kilat saat terkunci
    await p.reload(); await W(1500); ok(await p.isVisible("#flash"), "Catat Kilat terbuka tanpa PIN");
    await p.fill("#flAmt", "15000"); await p.click("#flGo"); await W(800); ok(/tersimpan/.test(await p.textContent("#flDone")), "catatan terkunci tersimpan");
    await p.evaluate(async () => { const c = await caches.open("keuanganku-share"); await c.put("./__share/1_t", new Response("Transfer Berhasil\nPenerima ADRYAN\nTotal Rp 50.000", { headers: { "Content-Type": "text/plain" } })); });
    await p.goto(URL + "?shared=1"); await W(2000); ok((await p.inputValue("#flAmt")) === "50.000", "resi yang dibagikan terbaca otomatis"); await p.click("#flGo"); await W(800);
    await p.click("#flOpen"); await pin("000000"); await W(3000); ok(/PIN salah/.test(await p.textContent("#lockErr")), "PIN salah ditolak");
    await pin("482913"); await W(4000); await closeCel(); await p.click("#histBtn"); await W(400); const hl = await p.textContent("#list"); await p.click("#hX"); await W(300);
    ok(/15\.000/.test(hl) && /50\.000/.test(hl), "catatan Catat Kilat & resi masuk setelah dibuka");
    // backup 1 ketuk
    if (await p.isVisible("#qmode")) await p.click("#qFull"); await W(300); await p.click("#secBtn"); await W(300); await p.click("#bak"); await W(300);
    const [dl] = await Promise.all([p.waitForEvent("download"), p.click("#bakGo")]); const bk = path.join(os.tmpdir(), "keu-bk.json"); await dl.saveAs(bk);
    const bj = JSON.parse(fs.readFileSync(bk, "utf8")); ok(bj.kind === "brankas" && !/kopi/i.test(JSON.stringify(bj)), "backup 1 ketuk terenkripsi");
    // lupa PIN -> kode pemulihan
    await p.reload(); await W(1500); if (await p.isVisible("#flash")) await p.click("#flOpen");
    await p.click("#lockForgot"); await W(300); await p.fill("#pwIn", code.toLowerCase()); await p.click("#pwOk"); await W(1500);
    await p.fill("#pwIn", "BaruSekali99"); await p.click("#pwOk"); await W(300); await p.fill("#pwIn", "BaruSekali99"); await p.click("#pwOk"); await W(4000); await closeCel();
    ok(await p.isHidden("#lock"), "pulih dengan kode pemulihan");
    // hapus semua, lalu pulihkan backup dengan kata sandi lama
    if (await p.isVisible("#qmode")) await p.click("#qFull");
    await p.click("#secBtn"); await W(300); await p.click("#wipeBtn"); await p.click("#qYes"); await W(200); await p.fill("#pwIn", "HAPUS"); await p.click("#pwOk"); await W(2500);
    if (await p.isVisible("#instG")) await p.click("#igSkip");
    await p.click("#onbGo"); await p.fill("#onbAge", "27"); await p.click("#onbGo"); await W(300); await p.click("#sexPick [data-x=m]"); await W(500); await p.click("#onbGo"); await W(300);
    await p.fill("#vP1", "Lain2028xyz"); await p.fill("#vP2", "Lain2028xyz"); await p.check("#vAck"); await p.click("#onbGo"); await W(3500); await p.check("#recAck"); await p.click("#recOk"); await W(300); await p.click("#lockCancel"); await W(3500); await closeCel();
    if (await p.isVisible("#qmode")) await p.click("#qFull");
    await p.setInputFiles("#imp", bk); await W(300); await p.fill("#pwIn", "Rahasia2026"); await p.click("#pwOk"); await W(5000); await closeCel();
    ok(/dipulihkan/.test(await p.textContent("#toastT")), "backup dipulihkan dengan kata sandi lama");
  } catch (e) { ok(false, "error: " + e.message.split("\n")[0]); }
  ok(!errs.length, "tidak ada error JavaScript" + (errs.length ? ": " + errs.join(" | ") : ""));
  await b.close(); srv.kill(); console.log(fails ? `\n${fails} tes GAGAL` : "\nSemua tes lolos"); process.exit(fails ? 1 : 0);
})();
