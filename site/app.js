/* Keuanganku — versi publik: semua data terenkripsi dan hanya tersimpan di perangkat pengguna. */
/* Keuanganku — pencatat keuangan offline. Semua data disimpan di perangkat (IndexedDB). */
{
const STANDALONE = true;
const $ = i => document.getElementById(i);
const MON = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
const HARI = ["Minggu","Senin","Selasa","Rabu","Kamis","Jumat","Sabtu"];
const CATS = {
  out: [["makan","Makan & minum","#f7e463"],["transport","Transportasi","#4fc1c6"],["belanja","Belanja umum","#ff9f7a"],["tagihan","Tagihan & pulsa","#8fa2ff"],["rumah","Rumah","#c6a4ff"],["kesehatan","Kesehatan","#7be0a8"],["hiburan","Hiburan","#ff7ab8"],["pendidikan","Pendidikan","#ffd08a"],["sedekah","Sedekah & zakat","#a8f0f2"],["lain","Lainnya","#b9c1e6"]],
  in: [["gaji","Gaji","#4fc1c6"],["usaha","Usaha","#f7e463"],["konten","Konten & iklan","#ff9f7a"],["bonus","Bonus","#8fa2ff"],["hadiah","Hadiah","#ff7ab8"],["lainin","Lainnya","#b9c1e6"]]
};
const ICON = { makan: "makan", transport: "transport", belanja: "belanja", tagihan: "tagihan", rumah: "rumah", kesehatan: "kesehatan", hiburan: "hiburan", pendidikan: "pendidikan", sedekah: "sedekah", lain: "dots", gaji: "gaji", usaha: "usaha", konten: "konten", bonus: "gift", hadiah: "gift", lainin: "dots",
  bank: "bank", ewallet: "wallet", emas: "emas", invest: "invest", properti: "properti", kendaraan: "transport", piutang: "piutang", asetlain: "dots", kartu: "kartu", paylater: "clock", cicilan: "rumah", pinjaman: "piutang", utanglain: "dots" };
Object.assign(ICON, { coffee: "coffee", clip: "clip", shield: "shield", flame: "flame", medal: "medal", target: "target" });
const ico = id => `<svg><use href="#i-${ICON[id] || "dots"}"/></svg>`;
const animState = new WeakMap();
function animNum(el, v) {
  const from = animState.has(el) ? animState.get(el) : 0; animState.set(el, v);
  if (from === v || matchMedia("(prefers-reduced-motion: reduce)").matches) { el.textContent = rp(v); return; }
  const t0 = performance.now(), d = 650;
  const step = t => { const k = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - k, 3); el.textContent = rp(from + (v - from) * e); if (k < 1 && animState.get(el) === v) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
const CMAP = {}; for (const t in CATS) for (const [id, nm, c] of CATS[t]) CMAP[id] = { nm, c, t };
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
let PRIV = false; try { PRIV = localStorage.getItem("kPriv") === "1"; } catch (e) {}
const rp = n => PRIV ? "Rp•••••" : (n < 0 ? "−" : "") + "Rp" + Math.abs(Math.round(n)).toLocaleString("id-ID");
const rpS = n => { if (PRIV) return "•••"; const a = Math.abs(n); return a >= 1e9 ? (a / 1e9).toFixed(1).replace(".", ",") + " M" : a >= 1e6 ? (a / 1e6).toFixed(1).replace(".", ",") + " jt" : a >= 1e3 ? Math.round(a / 1e3) + " rb" : String(a); };
const pad = n => String(n).padStart(2, "0");
const dstr = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const todayStr = () => { const d = new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
const digits = s => parseInt(String(s).replace(/\D/g, ""), 10) || 0;
const fmtIn = el => { const n = digits(el.value); el.value = n ? n.toLocaleString("id-ID") : ""; };
const newId = () => "t" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

/* ================= penyimpanan: IndexedDB (cadangan: localStorage) ================= */
const LOCAL = (() => {
  let dbp = null;
  const open = () => dbp || (dbp = new Promise((res, rej) => {
    const r = indexedDB.open("keuanganku", 2);
    r.onupgradeneeded = () => { const d = r.result; const has = n => d.objectStoreNames.contains(n);
      if (!has("tx")) d.createObjectStore("tx", { keyPath: "id" }); if (!has("photos")) d.createObjectStore("photos"); if (!has("meta")) d.createObjectStore("meta");
      if (!has("assets")) d.createObjectStore("assets", { keyPath: "id" }); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  }));
  const run = async (store, mode, fn) => { const d = await open(); return new Promise((res, rej) => { const t = d.transaction(store, mode); const s = t.objectStore(store); const out = fn(s); t.oncomplete = () => res(out && "result" in out ? out.result : undefined); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); }); };
  return {
    all: () => run("tx", "readonly", s => s.getAll()),
    put: rec => run("tx", "readwrite", s => s.put(rec)),
    del: id => run("tx", "readwrite", s => s.delete(id)),
    getMeta: k => run("meta", "readonly", s => s.get(k)),
    setMeta: (k, v) => run("meta", "readwrite", s => s.put(v, k)),
    getPhoto: rec => run("photos", "readonly", s => s.get(rec.id)),
    setPhoto: (id, blob) => run("photos", "readwrite", s => s.put(blob, id)).then(() => undefined),
    delPhoto: rec => run("photos", "readwrite", s => s.delete(rec.id)),
    dropAsset: async () => {},
    photoKeys: () => run("photos", "readonly", s => s.getAllKeys()),
    assets: () => run("assets", "readonly", s => s.getAll()),
    putAsset: a => run("assets", "readwrite", s => s.put(a)),
    delAsset: id => run("assets", "readwrite", s => s.delete(id))
  };
})();
let DB = LOCAL;

let tx = new Map(), budget = 0, ready = false, assets = new Map(), kasAwal = 0, view = "cat";
const AKIND = {
  aset: [["bank", "Tabungan / bank", "#4fc1c6"], ["ewallet", "E-wallet", "#8fa2ff"], ["emas", "Emas", "#f7e463"], ["invest", "Investasi", "#7be0a8"], ["properti", "Properti", "#c6a4ff"], ["kendaraan", "Kendaraan", "#ff9f7a"], ["piutang", "Piutang", "#ffd08a"], ["asetlain", "Lainnya", "#b9c1e6"]],
  utang: [["kartu", "Kartu kredit", "#ff8a76"], ["paylater", "Paylater", "#ff7ab8"], ["cicilan", "Cicilan / KPR", "#ffb3a5"], ["pinjaman", "Pinjaman", "#e8452c"], ["utanglain", "Utang lain", "#d98c80"]]
};
const KMAP = {}; for (const k in AKIND) for (const [id, nm, c] of AKIND[k]) KMAP[id] = { nm, c, k };
const now = new Date();
let ym = [now.getFullYear(), now.getMonth()];

async function put(rec) { tx.set(rec.id, rec); render(); try { await DB.put(rec); } catch (e) { toast("Gagal menyimpan di perangkat."); } }
async function drop(id) { tx.delete(id); render(); try { await DB.del(id); } catch (e) { toast("Gagal menghapus."); } }

/* ================= tampilan ================= */
const monthRows = () => { const pre = ym[0] + "-" + pad(ym[1] + 1); return [...tx.values()].filter(r => r.date && r.date.startsWith(pre)); };
function render() {
  if (view === "aset") renderAset();
  if (view === "rev") renderReview();
  if (view === "dia") { renderDia(); renderMonths12(); }
  if (view === "plan") renderPlan();
  if (ready) { evalChallenges(); checkMilestones(); }
  if (view === "rev") { renderJourney(); renderZakat(); }
  if (ready) renderQuick();
  if (view === "rev" && ready) renderWeek();
  if (view === "cat" && ready) { renderBrWarn(); renderRutin(); renderGalBtn(); renderBakNudge(); }
  $("monLbl").textContent = MON[ym[1]] + " " + ym[0];
  const rows = monthRows();
  let tin = 0, tout = 0; 
  for (const r of rows) {
    if (r.type === "in") tin += r.amount; else tout += r.amount;
  }
  animNum($("bal"), tin - tout); animNum($("tin"), tin); animNum($("tout"), tout);
  const isNow = ym[0] === now.getFullYear() && ym[1] === now.getMonth();
  $("balLbl").textContent = isNow ? "Saldo bulan ini" : "Saldo";

  const b = $("budget");
  if (budget > 0) {
    const p = Math.min(100, tout / budget * 100), left = budget - tout;
    b.innerHTML = `<div class="row"><span>${left >= 0 ? "Sisa anggaran " + esc(rp(left)) : "Lewat anggaran " + esc(rp(-left))}</span><span>${Math.round(tout / budget * 100)}% dari ${esc(rpS(budget))}</span></div><div class="track"><i class="${left < 0 ? "over" : ""}" style="width:${p}%"></i></div>`;
  } else b.innerHTML = "";

  renderHist();
}
function txGroupsHTML(vis) {
  const groups = []; let cur = null;
  for (const r of vis) { if (!cur || cur.d !== r.date) groups.push(cur = { d: r.date, items: [] }); cur.items.push(r); }
  return groups.map(g => {
    const [y, m, d] = g.d.split("-").map(Number); const dt = new Date(y, m - 1, d);
    const net = g.items.reduce((s, r) => s + (r.type === "in" ? r.amount : -r.amount), 0);
    const lbl = g.d === todayStr() ? "Hari ini" : HARI[dt.getDay()] + ", " + d + " " + MON[m - 1];
    return `<div class="day"><h3><span>${esc(lbl)}</span><span style="color:${net < 0 ? "#ff8f7a" : "var(--in)"}">${net > 0 ? "+" : ""}${esc(rp(net))}</span></h3><div class="dlist">` + g.items.map(r => {
      const c = CMAP[r.cat] || CMAP.lain;
      const sub = (r.photo ? `<svg><use href="#i-clip"/></svg>` : "") + esc(r.note ? c.nm : (r.type === "in" ? "Pemasukan" : "Pengeluaran"));
      return `<button type="button" class="tx" data-id="${esc(r.id)}"><div class="dot" style="background:${c.c}">${ico(r.cat)}</div><div><div class="t">${esc(r.note || c.nm)}</div><div class="s">${sub}</div></div><div class="a ${r.type === "in" ? "in" : "out"}">${r.type === "in" ? "+" : "−"}${esc(rp(r.amount))}</div></button>`;
    }).join("") + `</div></div>`;
  }).join("");
}

/* ================= total aset ================= */
function kasNow() { let i = 0, o = 0; for (const r of tx.values()) r.type === "in" ? i += r.amount : o += r.amount; return { i, o, kas: kasAwal + i - o }; }
function last12() {
  const ms = []; for (let k = 11; k >= 0; k--) { const d = new Date(now.getFullYear(), now.getMonth() - k, 1); ms.push({ key: d.getFullYear() + "-" + pad(d.getMonth() + 1), lbl: MON[d.getMonth()].slice(0, 3), full: MON[d.getMonth()] + " " + d.getFullYear(), i: 0, o: 0 }); }
  for (const r of tx.values()) { const m = ms.find(x => r.date && r.date.startsWith(x.key)); if (m) r.type === "in" ? m.i += r.amount : m.o += r.amount; }
  return ms;
}
function renderMonths12() {
  const ms = last12();
  const mx = Math.max(1, ...ms.map(m => Math.max(m.i, m.o)));
  if (selM == null || selM > 11) selM = 11;
  $("mbars").innerHTML = ms.map((m, k) => { const n = m.i - m.o; return `<button type="button" class="m${k === selM ? " sel" : ""}" data-m="${k}" aria-label="${esc(m.full)}"><b style="color:${n < 0 ? "#ff8a76" : n > 0 ? "var(--in)" : "var(--mute)"}">${n ? (n > 0 ? "+" : "−") + esc(rpS(n)) : "0"}</b><div class="pair"><i class="a" style="height:${m.i / mx * 100}%"></i><i class="b" style="height:${m.o / mx * 100}%"></i></div><span>${m.lbl}</span></button>`; }).join("");
  const sm = ms[selM], sn = sm.i - sm.o, ti = ms.reduce((a, m) => a + m.i, 0), to = ms.reduce((a, m) => a + m.o, 0);
  $("mdet").innerHTML = `<span><b>${esc(sm.full)}</b></span><span>Masuk <b style="color:var(--in)">${esc(rp(sm.i))}</b></span><span>Keluar <b style="color:#ff8a76">${esc(rp(sm.o))}</b></span><span>Selisih <b style="color:${sn < 0 ? "#ff8a76" : "var(--in)"}">${esc(rp(sn))}</b></span><span style="flex-basis:100%;color:var(--mute)">12 bulan: masuk ${esc(rp(ti))} · keluar ${esc(rp(to))} · selisih ${esc(rp(ti - to))}</span>`;

}
function renderAset() {
  renderBadges();
  const { i, o, kas } = kasNow();
  $("kAwal").textContent = rp(kasAwal); $("kIn").textContent = rp(i); $("kOut").textContent = rp(o);
  animNum($("kTot"), kas); $("kTotRow").classList.toggle("neg", kas < 0);
  const items = [...assets.values()].sort((a, b) => (a.kind === "utang") - (b.kind === "utang") || b.value - a.value);
  let A = Math.max(0, kas), L = kas < 0 ? -kas : 0; const parts = [];
  if (kas > 0) parts.push(["Kas", kas, "#3b4fd8"]);
  const byK = {};
  for (const a of items) { if (a.kind === "utang") L += a.value; else { A += a.value; byK[a.type] = (byK[a.type] || 0) + a.value; } }
  for (const k in byK) parts.push([KMAP[k]?.nm || "Lainnya", byK[k], KMAP[k]?.c || "#b9c1e6"]);
  const net = A - L;
  animNum($("nw"), net); animNum($("nwA"), A); animNum($("nwL"), L);
  $("nwBox").classList.toggle("neg", net < 0);
  parts.sort((a, b) => b[1] - a[1]);
  $("comp").innerHTML = A ? parts.map(([, v, c]) => `<i style="width:${v / A * 100}%;background:${c}"></i>`).join("") : "";
  $("legend").innerHTML = A ? parts.map(([n, v, c]) => `<span style="--c:${c}">${esc(n)} ${Math.round(v / A * 100)}%</span>`).join("") : "";

  const ms = last12();
  { // garis tren kas 12 bulan
    const first = ms[0].key; let base = kasAwal;
    for (const r of tx.values()) if (r.date && r.date.slice(0, 7) < first) base += r.type === "in" ? r.amount : -r.amount;
    const pts = []; let run = base; for (const m of ms) { run += m.i - m.o; pts.push(run); }
    const lo = Math.min(...pts, base), hi = Math.max(...pts, base), span = (hi - lo) || 1;
    const xy = pts.map((v, k) => [k / 11 * 300, 62 - (v - lo) / span * 54]);
    const line = xy.map((p, k) => (k ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
    $("spark").innerHTML = `<path d="${line} L300 70 L0 70Z" fill="#ffffff1f"/><path d="${line}" fill="none" stroke="#ffffffaa" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>`;
  }
  $("aCnt").textContent = items.length ? items.length + " item" : "";
  const kasRow = `<button type="button" class="asset auto" data-kas="1"><div class="dot" style="background:linear-gradient(135deg,#7b8bff,#3242d8);color:#fff">${ico("ewallet")}</div><div><div class="t">Kas<span class="tag">otomatis</span></div><div class="s">Otomatis dari pemasukan & pengeluaran</div></div><div class="a ${kas < 0 ? "neg" : ""}">${esc(rp(kas))}</div></button>`;
  $("aList").innerHTML = kasRow + items.map(a => { const k = KMAP[a.type] || KMAP.asetlain; const neg = a.kind === "utang"; return `<button type="button" class="asset" data-aid="${esc(a.id)}"><div class="dot" style="background:${k.c}">${ico(a.type)}</div><div><div class="t">${esc(a.name || k.nm)}</div><div class="s">${esc(k.nm)}${neg ? (a.monthly ? " · cicilan " + esc(rpS(a.monthly)) + "/bln" : " · utang") + (a.rate ? " · " + esc(String(a.rate).replace(".", ",")) + "%" : "") : ""}</div></div><div class="a ${neg ? "neg" : ""}">${neg ? "−" : ""}${esc(rp(a.value))}</div></button>`; }).join("");
}
let aEdit = null, aKind = "aset", aType = "bank";
let selM = null;
function setAKind(k) {
  aKind = k; for (const b of document.querySelectorAll("#aSeg button")) b.classList.toggle("on", b.dataset.k === k);
  $("debtF").hidden = k !== "utang";
  if (!KMAP[aType] || KMAP[aType].k !== k) aType = AKIND[k][0][0];
  $("aChips").innerHTML = pickHTML(AKIND[k], aType, "Jenis");
}
function openAsset(id) {
  aEdit = id || null; const a = id ? assets.get(id) : null;
  $("aT").textContent = a ? "Ubah " + (a.kind === "utang" ? "utang" : "aset") : "Tambah aset atau utang";
  aType = a ? a.type : "bank"; setAKind(a ? a.kind : "aset");
  $("aVal").value = a ? a.value.toLocaleString("id-ID") : ""; $("aName").value = a ? a.name || "" : "";
  $("aCic").value = a && a.monthly ? a.monthly.toLocaleString("id-ID") : ""; $("aRate").value = a && a.rate ? String(a.rate).replace(".", ",") : "";
  $("aDel").hidden = !a; $("aPaid").hidden = !(a && a.kind === "utang"); $("aErr").textContent = "";
  $("ovA").classList.add("on"); if (!a) setTimeout(() => $("aVal").focus(), 60);
}
let kasNeg = false;
function openKas() { kasNeg = kasAwal < 0; $("kasVal").value = kasAwal ? Math.abs(kasAwal).toLocaleString("id-ID") : ""; $("kasSign").textContent = kasNeg ? "−Rp" : "Rp"; $("ovKas").classList.add("on"); setTimeout(() => $("kasVal").focus(), 60); }
function setView(v) {
  view = v;
  for (const b of document.querySelectorAll(".tabs button")) b.classList.toggle("on", b.dataset.v === v);
  document.querySelector(".tabs").classList.toggle("aset", v === "aset"); document.querySelector(".tabs").classList.toggle("rev", v === "rev"); document.querySelector(".tabs").classList.toggle("dia", v === "dia"); document.querySelector(".tabs").classList.toggle("plan", v === "plan");
  $("vCat").hidden = v !== "cat"; $("vAset").hidden = v !== "aset"; $("vRev").hidden = v !== "rev"; $("vDia").hidden = v !== "dia"; $("vPlan").hidden = v !== "plan";
  $("add").hidden = v !== "cat";
  document.querySelector(".top h1").textContent = v === "cat" ? "Keuanganku" : v === "aset" ? "Total aset" : v === "dia" ? "Diagram" : v === "plan" ? "Rencana" : "Review";
  render(); scrollTo(0, 0);
}

/* ================= diagram per pos ================= */
const PAL = ["#ffd84d", "#4fc1c6", "#ff8f7a", "#8fa2ff", "#c6a4ff", "#7be0a8", "#ff7ab8", "#f5a623", "#5ad1ff", "#b9c1e6"];
const INV_T = ["bank", "ewallet", "emas", "invest", "properti"];
const POS = {
  aset: { nm: "Total aset", c: ["#1fbfae", "#0b5d66"] },
  in: { nm: "Pemasukan", c: ["#2bb5a8", "#145f73"] },
  out: { nm: "Pengeluaran", c: ["#e8452c", "#7a1f3d"] },
  inv: { nm: "Investasi & tabungan", c: ["#4a5cff", "#2a1f9e"] }
};
const dia = { pre: "bulan", from: "", to: "", pos: "out", path: [], hl: null };
function presetRange(p) {
  const t = new Date(), y = t.getFullYear(), m = t.getMonth(), today = dstr(t);
  if (p === "bulan") return [dstr(new Date(y, m, 1)), today];
  if (p === "lalu") return [dstr(new Date(y, m - 1, 1)), dstr(new Date(y, m, 0))];
  if (p === "3" || p === "6" || p === "12") return [dstr(new Date(y, m - (+p - 1), 1)), today];
  if (p === "tahun") return [y + "-01-01", today];
  let lo = today; for (const r of tx.values()) if (r.date && r.date < lo) lo = r.date; return [lo, today];
}
function assetAt(a, D) {
  if (!Array.isArray(a.hist) || !a.hist.length) return a.value;
  let v = 0; for (const h of a.hist) { if (h.d <= D) v = h.v; else break; } return v;
}
function kasAt(D) { let k = kasAwal, i = 0, o = 0; for (const r of tx.values()) if (r.date && r.date <= D) r.type === "in" ? i += r.amount : o += r.amount; return { kas: k + i - o, i, o }; }
// mengelompokkan menjadi irisan {k, nm, v, c, icon, drill}
function groupTx(rows, by) {
  const m = new Map();
  for (const r of rows) {
    const k = by === "cat" ? r.cat : (String(r.note || "").trim().toLowerCase().replace(/\s+/g, " ") || "~");
    const g = m.get(k) || { k, v: 0, n: 0, rows: [], nm: by === "cat" ? (CMAP[k] || CMAP.lain).nm : (String(r.note || "").trim() || "Tanpa keterangan") };
    g.v += r.amount; g.n++; g.rows.push(r); m.set(k, g);
  }
  return [...m.values()].sort((a, b) => b.v - a.v);
}
function capSlices(arr, max) {
  if (arr.length <= max) return arr;
  const head = arr.slice(0, max - 1), rest = arr.slice(max - 1);
  return [...head, { k: "~rest", nm: "Lainnya (" + rest.length + ")", v: rest.reduce((s, x) => s + x.v, 0), n: rest.reduce((s, x) => s + (x.n || 0), 0), rows: rest.flatMap(x => x.rows || []), items: rest.flatMap(x => x.items || []), rest: true }];
}
function posData(pos, path, F, T) {
  const rows = [...tx.values()].filter(r => r.date && r.date >= F && r.date <= T);
  if (pos === "in" || pos === "out") {
    const rs = rows.filter(r => r.type === pos);
    if (!path.length) return { total: rs.reduce((s, r) => s + r.amount, 0), slices: groupTx(rs, "cat").map(g => ({ ...g, c: (CMAP[g.k] || CMAP.lain).c, icon: g.k, drill: true })), rows: null, count: rs.length };
    const cat = rs.filter(r => r.cat === path[0]);
    const sl = capSlices(groupTx(cat, "note"), 8).map((g, i) => ({ ...g, c: PAL[i % PAL.length], icon: path[0], drill: false }));
    return { total: cat.reduce((s, r) => s + r.amount, 0), slices: sl, rows: cat, count: cat.length };
  }
  // aset & investasi: posisi per tanggal akhir
  const items = [...assets.values()].filter(a => a.kind !== "utang").map(a => ({ a, v: assetAt(a, T) })).filter(x => x.v > 0);
  const pick = pos === "inv" ? items.filter(x => INV_T.includes(x.a.type)) : items;
  const K = kasAt(T);
  if (!path.length) {
    const by = new Map();
    if (pos === "aset" && K.kas > 0) by.set("~kas", { k: "~kas", nm: "Kas", v: K.kas, c: "#7b8bff", icon: "ewallet", drill: true, items: [] });
    for (const x of pick) { const g = by.get(x.a.type) || { k: x.a.type, nm: (KMAP[x.a.type] || KMAP.asetlain).nm, v: 0, c: (KMAP[x.a.type] || KMAP.asetlain).c, icon: x.a.type, drill: true, items: [] }; g.v += x.v; g.items.push(x); by.set(x.a.type, g); }
    const sl = [...by.values()].sort((a, b) => b.v - a.v);
    let L = K.kas < 0 ? -K.kas : 0; for (const a of assets.values()) if (a.kind === "utang") L += assetAt(a, T);
    return { total: sl.reduce((s, x) => s + x.v, 0), slices: sl, L, K, rangeIn: rows.filter(r => r.type === "in").reduce((s, r) => s + r.amount, 0), rangeOut: rows.filter(r => r.type === "out").reduce((s, r) => s + r.amount, 0) };
  }
  if (path[0] === "~kas") {
    const sl = [{ k: "a", nm: "Saldo awal", v: Math.max(0, kasAwal), c: "#8fa2ff", icon: "ewallet" }, { k: "i", nm: "Total pemasukan s.d. " + fmtDate(T), v: K.i, c: "#43d6c9", icon: "up" }].filter(x => x.v > 0);
    return { total: K.kas, slices: sl, kasInfo: K };
  }
  const g = pick.filter(x => x.a.type === path[0]).sort((a, b) => b.v - a.v);
  return { total: g.reduce((s, x) => s + x.v, 0), slices: g.map((x, i) => ({ k: x.a.id, nm: x.a.name || (KMAP[x.a.type] || KMAP.asetlain).nm, v: x.v, c: PAL[i % PAL.length], icon: x.a.type, aid: x.a.id })) };
}
function ringSVG(sl, total, sw, withKeys) {
  let acc = 0; const n = sl.filter(x => x.v > 0).length;
  return `<circle cx="21" cy="21" r="15.9155" fill="none" stroke="#ffffff12" stroke-width="${sw}"/>` + sl.map(x => {
    if (x.v <= 0 || !total) return ""; const f = x.v / total * 100, seg = Math.max(0.3, f - (n > 1 ? 1 : 0));
    const el = `<circle${withKeys ? ` data-k="${esc(x.k)}"` : ""} cx="21" cy="21" r="15.9155" fill="none" stroke="${x.c}" stroke-width="${sw}" stroke-dasharray="${seg} ${100 - seg}" stroke-dashoffset="${-acc}" pathLength="100"><title>${esc(x.nm)} ${Math.round(f)}%</title></circle>`;
    acc += f; return el;
  }).join("");
}
const pctD = f => f >= 10 || f === 0 ? Math.round(f) + "%" : f < 0.1 ? "<0,1%" : f.toFixed(1).replace(".", ",") + "%";
function renderDia() {
  if (!dia.from) [dia.from, dia.to] = presetRange(dia.pre);
  let F = dia.from, T = dia.to; if (F > T) [F, T] = [T, F];
  $("dFrom").value = F; $("dTo").value = T;
  for (const b of $("dPre").children) b.classList.toggle("on", b.dataset.p === dia.pre);
  const nDays = Math.round((new Date(T) - new Date(F)) / 864e5) + 1;

  // kartu ringkas
  $("dGrid").innerHTML = Object.keys(POS).map(k => {
    const d = posData(k, [], F, T), P = POS[k];
    const sub = k === "aset" ? (d.L ? "bersih " + rpS(d.total - d.L) : d.slices.length + " jenis") : k === "inv" ? (d.rangeIn ? "ditabung " + (d.rangeIn - d.rangeOut < 0 ? "−" : "") + rpS(d.rangeIn - d.rangeOut) : d.slices.length + " jenis") : d.count + " transaksi";
    return `<button type="button" class="dcard${dia.pos === k ? " on" : ""}" data-pos="${k}" style="--c1:${P.c[0]};--c2:${P.c[1]}"><span class="k">${esc(P.nm)}</span><span class="v">${esc((d.total < 0 ? "−" : "") + "Rp" + rpS(d.total))}</span><span class="s">${esc(sub)}</span><svg viewBox="0 0 42 42" aria-hidden="true">${ringSVG(d.slices.map(x => ({ ...x, c: x.c })), d.total, 9, false).replace('stroke="#ffffff12"', 'stroke="#ffffff30"')}</svg></button>`;
  }).join("");
  // detail
  const d = posData(dia.pos, dia.path, F, T), P = POS[dia.pos];
  let crumb = "";
  if (dia.path.length) {
    const nm = dia.path[0] === "~kas" ? "Kas" : dia.pos === "in" || dia.pos === "out" ? (CMAP[dia.path[0]] || CMAP.lain).nm : (KMAP[dia.path[0]] || KMAP.asetlain).nm;
    crumb = `<button type="button" class="back" data-up="1" aria-label="Kembali">‹</button><button type="button" data-up="1">${esc(P.nm)}</button><i>›</i><span>${esc(nm)}</span>`;
  } else crumb = `<span>${esc(P.nm)}</span>`;
  $("dCrumb").innerHTML = crumb;
  const sl = d.slices, tot = sl.reduce((s, x) => s + x.v, 0);
  if (dia.hl && !sl.some(x => x.k === dia.hl)) dia.hl = null;
  $("dDonut").innerHTML = ringSVG(sl, tot, 6.2, true);
  $("dDonut").classList.toggle("hl", !!dia.hl);
  if (dia.hl) for (const c of $("dDonut").querySelectorAll("circle[data-k]")) c.classList.toggle("sel", c.dataset.k === dia.hl);
  const h = dia.hl && sl.find(x => x.k === dia.hl);
  $("dCen").innerHTML = !tot ? `<span>Belum ada data</span>` : h ? `<span><b>${esc(pctD(h.v / tot * 100))}</b><em>${esc(h.nm)}</em>${esc(rpS(h.v))}</span>` : `<span><b>${esc(rpS(d.total))}</b>${esc(dia.path.length ? "total" : dia.pos === "aset" || dia.pos === "inv" ? "per " + fmtDate(T) : dia.pos === "in" ? "masuk" : "keluar")}</span>`;
  $("dDonut").setAttribute("aria-label", P.nm + ": " + sl.map(x => x.nm + " " + pctD(x.v / (tot || 1) * 100)).join(", "));
  // statistik
  const st = [];
  if (!dia.path.length && (dia.pos === "in" || dia.pos === "out")) {
    st.push(`<span>${d.count} transaksi</span>`, `<span>Rata-rata <b>${esc(rpS(d.total / nDays))}</b>/hari</span>`);
    const ms = nDays / 30.4; if (ms >= 1.5) st.push(`<span>±<b>${esc(rpS(d.total / ms))}</b>/bulan</span>`);
  } else if (!dia.path.length && dia.pos === "aset") {
    st.push(`<span>Utang <b style="color:#ff8f7a">${esc(rp(d.L))}</b></span>`, `<span>Bersih <b>${esc(rp(d.total - d.L))}</b></span>`);
  } else if (!dia.path.length && dia.pos === "inv") {
    const sv = d.rangeIn - d.rangeOut; st.push(`<span>Ditabung di rentang ini <b style="color:${sv < 0 ? "#ff8f7a" : "var(--in)"}">${esc(rp(sv))}</b></span>`);
    if (d.rangeIn) st.push(`<span>${Math.round(sv / d.rangeIn * 100)}% dari pemasukan</span>`);
    const all = posData("aset", [], F, T).total; if (all) st.push(`<span>${Math.round(d.total / all * 100)}% dari total aset</span>`);
  } else if (d.kasInfo) {
    st.push(`<span>Saldo awal <b>${esc(rp(kasAwal))}</b></span>`, `<span>Masuk <b style="color:var(--in)">${esc(rp(d.kasInfo.i))}</b></span>`, `<span>Keluar <b style="color:#ff8f7a">${esc(rp(d.kasInfo.o))}</b></span>`);
  } else if (dia.path.length && d.rows) {
    st.push(`<span>${d.count} transaksi</span>`); const all = posData(dia.pos, [], F, T).total; if (all) st.push(`<span>${pctD(d.total / all * 100)} dari total ${dia.pos === "in" ? "pemasukan" : "pengeluaran"}</span>`);
  }
  $("dStat").innerHTML = st.join("");
  const mx = Math.max(1, ...sl.map(x => x.v));
  $("dLgd").innerHTML = sl.length ? sl.map(x => { const f = x.v / (tot || 1) * 100; const canDrill = x.drill && !(x.k === "~kas" && false);
    return `<button type="button" class="lrow${dia.hl === x.k ? " sel" : ""}" data-k="${esc(x.k)}"${x.drill ? ` data-drill="1"` : x.aid ? ` data-aid="${esc(x.aid)}"` : ""}><div class="dot" style="background:${x.c}">${ico(x.icon)}</div><div class="n">${esc(x.nm)}<small>${esc(pctD(f))}${x.n ? " · " + x.n + "x" : ""}</small></div><div class="v">${esc(rp(x.v))}</div><span class="chev">${canDrill || x.aid ? "›" : ""}</span><div class="bar"><i style="width:${x.v / mx * 100}%;background:${x.c}"></i></div></button>`; }).join("")
    : `<div class="empty">${dia.pos === "aset" || dia.pos === "inv" ? "Belum ada aset per tanggal ini. Tambahkan di menu Aset." : "Tidak ada transaksi di rentang tanggal ini."}</div>`;
  // daftar transaksi (level rincian)
  let list = d.rows;
  if (list && dia.hl) { const g = sl.find(x => x.k === dia.hl); if (g && g.rows) list = g.rows; }
  if (list && list.length) {
    list = list.slice().sort((a, b) => b.date.localeCompare(a.date) || (b.ts || 0) - (a.ts || 0));
    $("dTx").hidden = false;
    $("dTx").innerHTML = list.slice(0, 200).map(r => { const c = CMAP[r.cat] || CMAP.lain; return `<button type="button" class="tx" data-id="${esc(r.id)}"><div class="dot" style="background:${c.c}">${ico(r.cat)}</div><div><div class="t">${esc(r.note || c.nm)}</div><div class="s">${r.photo ? `<svg><use href="#i-clip"/></svg>` : ""}${esc(fmtDate(r.date))}</div></div><div class="a ${r.type === "in" ? "in" : "out"}">${r.type === "in" ? "+" : "−"}${esc(rp(r.amount))}</div></button>`; }).join("");
  } else { $("dTx").hidden = true; $("dTx").innerHTML = ""; }
}
$("dPre").addEventListener("click", e => { const b = e.target.closest("button[data-p]"); if (!b) return; dia.pre = b.dataset.p; [dia.from, dia.to] = presetRange(dia.pre); dia.hl = null; renderDia(); });
for (const id of ["dFrom", "dTo"]) $(id).addEventListener("change", () => { const v = $(id).value; if (!v) return; dia[id === "dFrom" ? "from" : "to"] = v; dia.pre = "custom"; dia.hl = null; renderDia(); });
$("dGrid").addEventListener("click", e => { const b = e.target.closest(".dcard"); if (!b) return; dia.pos = b.dataset.pos; dia.path = []; dia.hl = null; renderDia(); if (matchMedia("(max-width:959px)").matches) $("dDet").scrollIntoView({ behavior: "smooth", block: "start" }); });
$("dCrumb").addEventListener("click", e => { if (e.target.closest("[data-up]")) { dia.path = []; dia.hl = null; renderDia(); } });
$("dDonut").addEventListener("click", e => { const c = e.target.closest("circle[data-k]"); if (!c) return; dia.hl = dia.hl === c.dataset.k ? null : c.dataset.k; renderDia(); });
$("dLgd").addEventListener("click", e => {
  const b = e.target.closest(".lrow"); if (!b) return;
  if (b.dataset.drill) { dia.path = [b.dataset.k]; dia.hl = null; renderDia(); $("dDet").scrollIntoView({ behavior: "smooth", block: "start" }); return; }
  if (b.dataset.aid) { openAsset(b.dataset.aid); return; }
  dia.hl = dia.hl === b.dataset.k ? null : b.dataset.k; renderDia();
});
$("dTx").addEventListener("click", e => { const b = e.target.closest(".tx"); if (b) openSheet(b.dataset.id); });

/* ================= usia, bebas finansial, rencana jangka panjang ================= */
let profile = null, goals = [], ffRet = 7, gEdit = null, gType = "nikah";
const ageNow = () => profile && profile.birthYear ? new Date().getFullYear() - profile.birthYear : null;
// kelompok umur BPS; pengali terhadap rata-rata upah nasional (pola Sakernas: terendah 15–19, puncak 40–59)
const AGE_G = [[15, 19], [20, 24], [25, 29], [30, 34], [35, 39], [40, 44], [45, 49], [50, 54], [55, 59], [60, 64], [65, 120]];
const WAGE_AGE = [0.58, 0.78, 0.95, 1.04, 1.09, 1.12, 1.12, 1.13, 1.18, 0.92, 0.75];
// perkiraan siklus hidup kekayaan terhadap median dewasa (tidak ada data resmi per umur di Indonesia)
const WEALTH_AGE = [0.08, 0.2, 0.42, 0.68, 0.9, 1.1, 1.28, 1.42, 1.5, 1.48, 1.35];
const ageIdx = a => { for (let i = 0; i < AGE_G.length; i++) if (a <= AGE_G[i][1]) return i; return AGE_G.length - 1; };
const ageLbl = i => AGE_G[i][1] > 100 ? AGE_G[i][0] + "+ th" : AGE_G[i][0] + "–" + AGE_G[i][1] + " th";
// patokan umum: aset bersih = n × pemasukan setahun
const BENCH = [[25, 0], [30, 1], [35, 2], [40, 3], [45, 4], [50, 6], [55, 7], [60, 8], [67, 10]];
function benchAt(a) { if (a <= BENCH[0][0]) return 0; for (let i = 1; i < BENCH.length; i++) if (a <= BENCH[i][0]) { const [a0, v0] = BENCH[i - 1], [a1, v1] = BENCH[i]; return v0 + (v1 - v0) * (a - a0) / (a1 - a0); } return 10; }
function ageCompare() {
  const a = ageNow(); if (a == null || !MK) return null;
  const i = ageIdx(a), T = totals(), inc = avgMonthly("i");
  const usd = MK.usdidr.value, med = MK.wealth.medianUSD * usd, sW = Math.sqrt(2 * Math.log(MK.wealth.meanUSD / MK.wealth.medianUSD));
  const sI = sigmaFromGini(MK.expenditure.gini || 0.368);
  const wMed = med * WEALTH_AGE[i], wMean = wMed * Math.exp(sW * sW / 2);
  const sx = profile && profile.sex === "m" ? 3.69 / 3.39 : profile && profile.sex === "f" ? 2.86 / 3.39 : 1;
  const iMean = MK.wage.mean * WAGE_AGE[i] * sx, iMed = iMean / Math.exp(sI * sI / 2);
  return { a, i, grp: ageLbl(i), net: T.net, inc,
    w: { p: T.net > 0 ? pctLogn(T.net, wMed, sW) : 0, mean: wMean, med: wMed },
    n: inc > 0 ? { p: pctLogn(inc, iMed, sI), mean: iMean, med: iMed } : null,
    bench: benchAt(a), multiple: inc > 0 ? T.net / (inc * 12) : null };
}

/* ---- rencana pengeluaran besar ---- */
// [id, nama, warna, ikon, biaya contoh hari ini, kenaikan harga %/th]
const GOALT = [["nikah", "Menikah", "#ff7ab8", "heart", 150e6, 5], ["mobil", "Beli mobil", "#4fc1c6", "transport", 250e6, 3], ["rumah", "DP rumah", "#c6a4ff", "rumah", 150e6, 5],
  ["travel", "Travelling", "#ffd84d", "plane", 25e6, 4], ["umrah", "Umrah / haji", "#7be0a8", "moon", 35e6, 5], ["anak", "Pendidikan anak", "#8fa2ff", "pendidikan", 100e6, 8],
  ["gadget", "Gadget", "#ff9f7a", "phone", 15e6, 0], ["renov", "Renovasi", "#f5a623", "rumah", 50e6, 4], ["glain", "Lainnya", "#b9c1e6", "target", 10e6, 3]];
const GMAP = {}; for (const [id, nm, c, ic, cost, inf] of GOALT) GMAP[id] = { nm, c, ic, cost, inf };
for (const [id, , , ic] of GOALT) if (!ICON[id]) ICON[id] = ic;
const ICON_G = id => `<svg><use href="#i-${(GMAP[id] || GMAP.glain).ic === "transport" || (GMAP[id] || GMAP.glain).ic === "rumah" || (GMAP[id] || GMAP.glain).ic === "pendidikan" ? (GMAP[id] || GMAP.glain).ic : (GMAP[id] || GMAP.glain).ic}"/></svg>`;
const monthsTo = ym2 => { const [y, m] = ym2.split("-").map(Number), d = new Date(); return (y - d.getFullYear()) * 12 + (m - 1 - d.getMonth()); };
function goalRet(n) { // imbal hasil wajar per jangka waktu, mengikuti suku bunga saat ini
  const bi = MK ? MK.biRate.value : 6, sbn = MK ? MK.sbn10y.value : 7.5;
  if (n <= 24) return { r: Math.max(3.5, bi - 1.5), ins: "pasar uang / deposito" };
  if (n <= 60) return { r: Math.max(5, sbn - 1.5), ins: "SBN ritel / reksa dana obligasi" };
  return { r: Math.max(7, sbn + 1), ins: "campuran obligasi + saham (reksa dana)" };
}
function goalCalc(g) {
  const n = Math.max(1, monthsTo(g.when)), G = GMAP[g.type] || GMAP.glain;
  const inf = (g.inf != null ? g.inf : G.inf) / 100, fv = g.cost * Math.pow(1 + inf, n / 12);
  const { r, ins } = goalRet(n), rm = r / 100 / 12, grow = Math.pow(1 + rm, n);
  const need = Math.max(0, fv - (g.saved || 0) * grow), pm = need <= 0 ? 0 : need * rm / (grow - 1);
  return { n, fv, pm, r, ins, done: (g.saved || 0) * grow >= fv, prog: Math.min(1, (g.saved || 0) / fv), year: +g.when.slice(0, 4) };
}
const saveGoals = () => DB.setMeta("goals", goals).catch(() => toast("Gagal menyimpan."));

/* ---- simulasi bebas finansial ---- */
function ffInputs() {
  const T = totals(), inc = avgMonthly("i"), exp = avgMonthly("o");
  let cap = Math.max(0, T.kas), cons = 0;
  for (const a of assets.values()) {
    if (a.kind === "utang") { if (a.type !== "cicilan") cons += a.value; }
    else if (["bank", "ewallet", "invest", "emas"].includes(a.type)) cap += a.value;
  }
  return { cap: cap - cons, inc, exp, save: inc - exp, infl: Math.max(2.5, MK ? MK.inflation.value : 3) / 100 };
}
function ffSim(o) { // tahunan, nominal. target = 25 × pengeluaran setahun (aturan 4%)
  const r = o.ret / 100, i = o.infl, Y0 = new Date().getFullYear(); let C = o.cap; const pts = [{ y: 0, c: C, t: 25 * 12 * o.exp }];
  const gl = (o.goals || []).map(g => ({ y: goalCalc(g).year - Y0, fv: goalCalc(g).fv }));
  let hit = null;
  if (o.exp <= 0) return { hit: null, pts, reason: "noexp" };
  for (let y = 1; y <= 70; y++) {
    const sv = o.save * 12 * Math.pow(1 + i, y - 1);
    C = C * (1 + r) + sv * (1 + r / 2) - gl.filter(g => g.y === y || (y === 1 && g.y <= 0)).reduce((s, g) => s + g.fv, 0);
    const T = 25 * 12 * o.exp * Math.pow(1 + i, y);
    pts.push({ y, c: C, t: T });
    if (hit == null && C >= T && C > 0) { hit = y; if (y >= 3) { for (let k = 1; k <= 4 && y + k <= 70; k++) { const yy = y + k; C = C * (1 + r) + o.save * 12 * Math.pow(1 + i, yy - 1) * (1 + r / 2); pts.push({ y: yy, c: C, t: 25 * 12 * o.exp * Math.pow(1 + i, yy) }); } break; } }
  }
  if (pts[0].c >= pts[0].t && pts[0].t > 0) hit = 0;
  return { hit, pts, reason: hit == null ? (o.save <= 0 ? "nosave" : "far") : null };
}
function ffYearTxt(h) { if (h == null) return "–"; return String(new Date().getFullYear() + h); }

function renderPlan() {
  const a = ageNow();
  $("ageLbl").textContent = a != null ? "Usia " + a + " th" : "Isi usia";
  for (const b of $("ffRet").children) b.classList.toggle("on", +b.dataset.r === ffRet);
  const I = ffInputs(), sc = healthScore();
  const base = { cap: I.cap, exp: I.exp, save: I.save, infl: I.infl, ret: ffRet, goals };
  const S = ffSim(base);
  $("ffHealth").innerHTML = `Kesehatan<b>${sc || "–"}</b>${esc(hLbl(sc))}`;
  if (!tx.size || I.exp <= 0) {
    $("ffPre").textContent = "Perkiraan tercapai"; $("ffYear").textContent = "–"; $("ffAge").textContent = "";
    $("ffTxt").textContent = "Catat pemasukan dan pengeluaran minimal 1 bulan supaya tahun bebas finansialmu bisa dihitung.";
  } else if (S.hit == null) {
    $("ffPre").textContent = "Perkiraan tercapai"; $("ffYear").textContent = "Belum terlihat"; $("ffAge").textContent = "";
    $("ffTxt").textContent = S.reason === "nosave" ? `Saat ini belum ada sisa yang bisa dikembangkan. Langkah pertama: sisihkan 10% pemasukan; tabel di bawah menunjukkan dampaknya.` : `Dengan tabungan ${rpS(I.save)}/bln, butuh lebih dari 70 tahun. Naikkan rasio menabung (lihat tabel di bawah).`;
  } else {
    const Y = new Date().getFullYear() + S.hit;
    $("ffPre").textContent = S.hit === 0 ? "Sudah tercapai" : "Perkiraan tercapai"; $("ffYear").textContent = Y;
    $("ffAge").textContent = a != null ? `di usia ${a + S.hit} tahun · ${S.hit} tahun lagi` : `${S.hit} tahun lagi · isi usia untuk melihat umurmu nanti`;
    $("ffTxt").innerHTML = `Saat itu aset investasimu ±<b>${esc(rpS(S.pts[S.hit].t))}</b>, cukup membiayai pengeluaran ${esc(rpS(I.exp * Math.pow(1 + I.infl, S.hit)))}/bln (setara ${esc(rpS(I.exp))} hari ini) tanpa bekerja, dengan menarik 4% per tahun.`;
  }
  // grafik
  { const P = S.pts.slice(0, Math.max(S.hit != null ? S.hit + 5 : 30, 10)), n = P.length - 1 || 1;
    const hi = Math.max(1, ...P.map(p => Math.max(p.c, p.t))), lo = Math.min(0, ...P.map(p => p.c));
    const X = k => k / n * 320, Yp = v => 112 - (v - lo) / (hi - lo || 1) * 104;
    const ln = key => P.map((p, k) => (k ? "L" : "M") + X(k).toFixed(1) + " " + Yp(p[key]).toFixed(1)).join(" ");
    const Y0 = new Date().getFullYear(); let g = "";
    const gy = goals.map(x => goalCalc(x).year - Y0).filter(y => y > 0 && y <= n);
    $("ffLegG").hidden = !gy.length;
    for (const y of gy) g += `<line x1="${X(y)}" x2="${X(y)}" y1="6" y2="112" stroke="#ff8f7a" stroke-width="1.4" stroke-dasharray="3 3" vector-effect="non-scaling-stroke"/>`;
    const hx = S.hit != null && S.hit <= n ? `<circle cx="${X(S.hit)}" cy="${Yp(P[S.hit].t)}" r="4.5" fill="#ffd84d" stroke="#0b1433" stroke-width="2" vector-effect="non-scaling-stroke"/>` : "";
    $("ffChart").innerHTML = (lo < 0 ? `<line x1="0" x2="320" y1="${Yp(0)}" y2="${Yp(0)}" stroke="#ffffff40" stroke-width="1" vector-effect="non-scaling-stroke"/>` : "") + g +
      `<path d="${ln("c")} L320 ${Yp(lo)} L0 ${Yp(lo)}Z" fill="#ffffff24"/><path d="${ln("t")}" fill="none" stroke="#ffd84d" stroke-width="2.2" stroke-dasharray="5 4" vector-effect="non-scaling-stroke"/><path d="${ln("c")}" fill="none" stroke="#fff" stroke-width="2.4" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>` + hx +
      `<text x="2" y="10" fill="#ffffffb0" font-size="9">${Y0}</text><text x="318" y="10" fill="#ffffffb0" font-size="9" text-anchor="end">${Y0 + n}</text>`;
  }
  // tabel rasio menabung → tahun
  if (I.inc > 0) {
    const cur = Math.round(I.save / I.inc * 100), rows = [5, 10, 20, 30, 40, 50];
    if (!rows.includes(cur) && cur > 0 && cur < 80) rows.push(cur);
    rows.sort((x, y) => x - y);
    const lvl = s => s >= 40 ? "Tabungan sangat kuat" : s >= 20 ? "Tabungan sehat" : s >= 10 ? "Cukup" : s > 0 ? "Minim" : "Defisit";
    $("ffTab").innerHTML = rows.map(sr => {
      const e = I.inc * (1 - sr / 100), r = ffSim({ ...base, exp: e, save: I.inc - e });
      const me = sr === cur;
      return `<div class="ffRow${me ? " me" : ""}"><span class="sr">${sr}%</span><span class="lv"><b>${lvl(sr)}</b>${me ? '<span class="tagMe">kamu</span>' : ""}<br>tabung ${esc(rpS(I.inc * sr / 100))}/bln</span><span class="yr">${r.hit == null ? "70+ th" : esc(ffYearTxt(r.hit))}<small>${r.hit == null ? "" : a != null ? "usia " + (a + r.hit) : r.hit + " th lagi"}</small></span></div>`;
    }).join("") + (cur <= 0 ? `<div class="ffRow me"><span class="sr">${cur}%</span><span class="lv"><b>Defisit</b><span class="tagMe">kamu</span><br>pengeluaran melebihi pemasukan</span><span class="yr">–</span></div>` : "");
  } else $("ffTab").innerHTML = `<div class="empty">Catat pemasukan dulu untuk melihat tabel ini.</div>`;
  // cara lebih cepat
  const ways = [];
  if (S.hit != null && S.hit > 0 && I.inc > 0) {
    const t1 = ffSim({ ...base, exp: I.exp * 0.9, save: I.save + I.exp * 0.1 });
    if (t1.hit != null && t1.hit < S.hit) ways.push({ lv: "good", t: `Hemat 10% pengeluaran → ${ffYearTxt(t1.hit)}`, x: `Kurangi ${rpS(I.exp * 0.1)}/bln: lebih cepat ${S.hit - t1.hit} tahun, karena target ikut turun.` });
    const t2 = ffSim({ ...base, save: I.save + I.inc * 0.1 });
    if (t2.hit != null && t2.hit < S.hit) ways.push({ lv: "good", t: `Naik gaji/usaha sampingan 10% → ${ffYearTxt(t2.hit)}`, x: `Tambahan ${rpS(I.inc * 0.1)}/bln langsung ditabung: lebih cepat ${S.hit - t2.hit} tahun.` });
    if (ffRet < 10) { const t3 = ffSim({ ...base, ret: ffRet + 2 }); if (t3.hit != null && t3.hit < S.hit) ways.push({ lv: "info", t: `Imbal hasil +2% → ${ffYearTxt(t3.hit)}`, x: `Misalnya geser dana menganggur ke obligasi/reksa dana. Risiko naik, sesuaikan dengan profilmu.` }); }
    if (goals.length) { const t4 = ffSim({ ...base, goals: [] }); if (t4.hit != null && t4.hit < S.hit) ways.push({ lv: "warn", t: `Rencana besar menunda ${S.hit - t4.hit} tahun`, x: `Tanpa rencana besar: ${ffYearTxt(t4.hit)}. Pertimbangkan versi yang lebih hemat.` }); }
  }
  if (I.cap < 0) ways.unshift({ lv: "bad", t: "Utang konsumtif lebih besar dari tabungan", x: "Lunasi dulu kartu kredit/paylater/pinjaman; bunganya menghapus hasil investasi." });
  $("ffWays").innerHTML = ways.length ? ways.map(w => `<div class="adv ${w.lv}"><div class="ai"><svg><use href="#i-${ADV_IC[w.lv]}"/></svg></div><div><b>${esc(w.t)}</b><p>${esc(w.x)}</p></div></div>`).join("") : `<div class="empty">${S.hit === 0 ? "Kamu sudah bebas finansial menurut aturan 4%. Jaga!" : "Belum cukup data."}</div>`;
  // rencana
  const gs = goals.map(g => ({ g, c: goalCalc(g) })).sort((x, y) => x.g.when.localeCompare(y.g.when));
  const tot = gs.reduce((s, x) => s + x.c.pm, 0), surplus = I.save;
  $("gCnt").textContent = gs.length ? gs.length + " rencana" : "";
  if (gs.length) {
    const ok = surplus >= tot; $("gSum").className = "gSum";
    const biggest = gs.slice().sort((x, y) => y.c.pm - x.c.pm)[0];
    let tip = "";
    if (!ok && biggest) { const shift = { ...biggest.g, when: (biggest.c.year + 2) + biggest.g.when.slice(4) }, c2 = goalCalc(shift); tip = ` Mundurkan “${biggest.g.name || GMAP[biggest.g.type].nm}” 2 tahun → hemat ${rpS(biggest.c.pm - c2.pm)}/bln, atau pilih versi lebih hemat.`; }
    $("gSum").innerHTML = `<small>Perlu disisihkan untuk semua rencana</small><b>${esc(rp(tot))}/bln</b><p>${surplus > 0 ? (ok ? `Tabunganmu ${esc(rpS(surplus))}/bln cukup. Sisa ${esc(rpS(surplus - tot))}/bln untuk dana pensiun.` : `Tabunganmu sekarang ${esc(rpS(surplus))}/bln. Langkah berikutnya: tambah ${esc(rpS(tot - surplus))}/bln.` + esc(tip)) : "Mulai dari menyisihkan sedikit tiap bulan; aplikasi akan menghitung sisanya." }</p>`;
    // grafik pengeluaran jangka panjang per tahun
    const Y0 = new Date().getFullYear(), by = {}; for (const x of gs) by[x.c.year] = (by[x.c.year] || 0) + x.c.fv;
    const ys = Object.keys(by).map(Number).sort(), y1 = Math.max(Y0 + 5, ys[ys.length - 1] || Y0), span = y1 - Y0 + 1, mx = Math.max(1, ...Object.values(by));
    const bw = Math.max(6, Math.min(26, 300 / span - 4));
    let svg = `<line x1="10" x2="310" y1="104" y2="104" stroke="#ffffff20"/>`;
    for (let y = Y0; y <= y1; y++) { const x = 10 + (y - Y0 + 0.5) / span * 300; if (by[y]) { const h = by[y] / mx * 78; const c = gs.find(z => z.c.year === y); svg += `<rect x="${x - bw / 2}" y="${104 - h}" width="${bw}" height="${h}" rx="4" fill="${(GMAP[c.g.type] || GMAP.glain).c}"/><text x="${x}" y="${98 - h}" fill="#f1f3ff" font-size="9.5" font-weight="700" text-anchor="middle">${esc(rpS(by[y]))}</text>`; }
      if (by[y] || y === Y0 || y === y1) svg += `<text x="${x}" y="117" fill="#97a3d4" font-size="9" text-anchor="middle">${y}</text>` + (a != null ? `<text x="${x}" y="128" fill="#97a3d480" font-size="8" text-anchor="middle">${a + y - Y0} th</text>` : ""); }
    $("gChart").innerHTML = svg; $("gChart").style.display = "";
  } else { $("gSum").className = "gSum"; $("gSum").innerHTML = `<small>Belum ada rencana</small><b>Rencanakan pengeluaran besarmu</b><p>Nikah, mobil, rumah, liburan… Aplikasi menghitung biayanya nanti (dengan kenaikan harga) dan berapa yang perlu disisihkan tiap bulan.</p>`; $("gChart").style.display = "none"; }
  $("gList").innerHTML = gs.map(({ g, c }) => { const G = GMAP[g.type] || GMAP.glain; const [y, m] = g.when.split("-").map(Number);
    return `<button type="button" class="goal" data-gid="${esc(g.id)}"><div class="dot" style="background:${G.c}">${ico(g.type)}</div><div class="t">${esc(g.name || G.nm)}</div><div class="m">${c.done ? "Siap ✓" : esc(rpS(c.pm)) + "/bln"}<small>${esc(MON[m - 1].slice(0, 3))} ${y}${a != null ? " · usia " + (a + y - new Date().getFullYear()) : ""}</small></div><div class="s">Hari ini ${esc(rpS(g.cost))} → nanti ±${esc(rpS(c.fv))}</div><div class="pg"><i style="width:${Math.max(2, c.prog * 100)}%;background:${G.c}"></i></div><div class="ins">Simpan di ${esc(c.ins)} (±${String(c.r.toFixed(1)).replace(".", ",")}%/th) · terkumpul ${esc(rpS(g.saved || 0))}</div></button>`; }).join("");
  $("gList").hidden = !gs.length;
  $("gTpl").innerHTML = GOALT.filter(([id]) => id !== "glain" && !goals.some(g => g.type === id)).slice(0, 6).map(([id, nm]) => `<button type="button" data-t="${id}">+ ${esc(nm)}</button>`).join("");
  $("ffNote").textContent = "Perkiraan, bukan nasihat keuangan.";
}
function renderAge() {
  const A = ageCompare(); $("ageSec").hidden = !A; if (!A) return;
  $("ageGrp").textContent = A.grp;
  const above = A.net > A.w.mean, p = Math.round(A.w.p);
  $("ageHead").className = "ageHead" + (A.w.p >= 50 ? "" : " low");
  $("ageHead").innerHTML = A.net <= 0 ? `<b>Usia ${A.a}: saatnya mulai membangun aset</b>Aset bersihmu belum positif. Fokus lunasi utang konsumtif dan sisihkan 10–20% pemasukan.`
    : A.w.p >= 50 ? `<b>${above ? "Kamu di atas rata-rata orang seusiamu!" : "Kamu di atas sebagian besar orang seusiamu!"}</b>Di usia ${A.a}, ±${p}% orang seusiamu (${esc(A.grp)}) asetnya masih di bawahmu${above ? `, dan kamu ${String((A.net / A.w.mean).toFixed(1)).replace(".", ",")}× rata-rata mereka` : ""}.`
    : `<b>Usia ${A.a}: masih bisa dikejar</b>Aset bersihmu di atas ±${p}% orang seusiamu. Rata-ratanya ±${esc(rpS(A.w.mean))}, selisih ${esc(rpS(A.w.mean - A.net))}.`;
  const card = (t, v, pct, l, r, sub) => `<div class="ageC"><div class="h"><span>${esc(t)}</span><span>${esc(sub)}</span></div><div class="v">${esc(v)}</div><div class="scale"><em style="left:50%"></em><i style="left:${Math.max(1, Math.min(99, pct))}%"></i></div><div class="f"><span>${esc(l)}</span><span>${esc(r)}</span></div></div>`;
  let h = card("Aset bersih vs seusiamu", A.net > 0 ? topTxt(A.w.p).replace("Di atas", "Di atas") : "Belum positif", A.w.p, "Median ±" + rpS(A.w.med), "Rata-rata ±" + rpS(A.w.mean), "kamu " + rpS(A.net));
  if (A.n) h += card("Pemasukan vs pekerja " + (profile && profile.sex === "m" ? "pria " : profile && profile.sex === "f" ? "wanita " : "") + "seusiamu", topTxt(A.n.p), A.n.p, "Median ±" + rpS(A.n.med) + "/bln", "Rata-rata ±" + rpS(A.n.mean) + "/bln", "kamu " + rpS(A.inc) + "/bln");
  if (A.multiple != null && A.a >= 25) { const tgt = A.bench, m = A.multiple, pc = tgt > 0 ? Math.min(100, m / tgt * 100) : 100;
    h += `<div class="ageC"><div class="h"><span>Patokan umum usia ${A.a}</span><span>target ${String(tgt.toFixed(1)).replace(".", ",")}× pemasukan setahun</span></div><div class="v">${m >= tgt ? "Sesuai patokan ✓" : String(Math.max(0, m).toFixed(1)).replace(".", ",") + "× dari " + String(tgt.toFixed(1)).replace(".", ",") + "×"}</div><div class="scale" style="background:#ffffff14"><i style="left:${Math.max(1, pc)}%"></i></div><div class="f"><span>Usia 30: 1× · 40: 3× · 50: 6× · 60: 8×</span><span>${esc(rpS(tgt * A.inc * 12))}</span></div></div>`; }
  $("ageCards").innerHTML = h;
}
function ageAdvice() {
  const a = ageNow(); if (a == null || !tx.size) return null;
  const inc = avgMonthly("i"), T = totals();
  if (a < 30) { const n = Math.max(1, 55 - a) * 12, rm = 0.07 / 12, fv = 500000 * (Math.pow(1 + rm, n) - 1) / rm;
    return { lv: "info", t: `Usia ${a}: waktu adalah modal terbesarmu`, x: `Investasi rutin Rp500 rb/bln dari sekarang bisa jadi ±${rpS(fv)} di usia 55 (asumsi 7%/th).` }; }
  if (a < 45 && inc > 0) { const tg = benchAt(a), m = T.net / (inc * 12);
    return m >= tg ? { lv: "good", t: `Aset sesuai patokan usia ${a}`, x: `Aset bersihmu ${m.toFixed(1).replace(".", ",")}× pemasukan setahun (patokan ${tg.toFixed(1).replace(".", ",")}×).` }
      : { lv: "warn", t: `Kejar patokan usia ${a}`, x: `Aset bersih baru ${Math.max(0, m).toFixed(1).replace(".", ",")}× pemasukan setahun, patokan ${tg.toFixed(1).replace(".", ",")}×. Naikkan porsi tabungan/investasi.` }; }
  if (a >= 45) return { lv: "info", t: `Usia ${a}: amankan menuju pensiun`, x: `Perbesar porsi obligasi/SBN dan dana darurat; kurangi aset berisiko tinggi secara bertahap.` };
  return null;
}

/* ---- Celi, maskot (karakter orang) ---- */
function celi(mood = "happy", extra = "") {
  const SK = "#f7cba4", SD = "#d99a6c", H = "#3a2622", HO = "#ffb020", HD = "#d98a00", K = "#2f1d1a";
  const ey = 54;
  const eyes = {
    happy: `<path d="M40 ${ey}q5-6 10 0M70 ${ey}q5-6 10 0" stroke="${K}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`,
    cheer: `<path d="M39 ${ey - 1}q6-7 12 0M69 ${ey - 1}q6-7 12 0" stroke="${K}" stroke-width="3.6" fill="none" stroke-linecap="round"/>`,
    sleep: `<path d="M40 ${ey}q5 4.5 10 0M70 ${ey}q5 4.5 10 0" stroke="${K}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    smile: `<ellipse cx="45" cy="${ey}" rx="4.4" ry="5" fill="${K}"/><ellipse cx="75" cy="${ey}" rx="4.4" ry="5" fill="${K}"/><circle cx="46.6" cy="${ey - 1.8}" r="1.6" fill="#fff"/><circle cx="76.6" cy="${ey - 1.8}" r="1.6" fill="#fff"/>`,
    cheerup: `<ellipse cx="45" cy="${ey + 1}" rx="4.4" ry="5" fill="${K}"/><ellipse cx="75" cy="${ey + 1}" rx="4.4" ry="5" fill="${K}"/><circle cx="46.6" cy="${ey - .8}" r="1.6" fill="#fff"/><circle cx="76.6" cy="${ey - .8}" r="1.6" fill="#fff"/><path d="M38 44l12 2.5M82 44l-12 2.5" stroke="${H}" stroke-width="2.6" stroke-linecap="round"/>`
  };
  eyes.wave = eyes.smile;
  const mouth = mood === "cheer" ? `<path d="M53 64q7 9 14 0z" fill="${K}"/><path d="M56 67q4 3 8 0" fill="#ff7a8a"/>` : mood === "sleep" ? `<ellipse cx="60" cy="66" rx="2.6" ry="2.2" fill="${K}"/>` : `<path d="M54 64q6 5 12 0" stroke="${K}" stroke-width="2.8" fill="none" stroke-linecap="round"/>`;
  const arm = (d) => `<path d="${d}" stroke="${HD}" stroke-width="9" stroke-linecap="round" fill="none"/><path d="${d}" stroke="${HO}" stroke-width="6" stroke-linecap="round" fill="none"/>`;
  const hand = (x, y) => `<circle cx="${x}" cy="${y}" r="5" fill="${SK}" stroke="${SD}" stroke-width="1.8"/>`;
  const arms = mood === "cheer" ? arm("M40 84q-12-6-14-20") + arm("M80 84q12-6 14-20") + hand(26, 62) + hand(94, 62)
    : mood === "wave" ? arm("M40 86q-6 8-2 14") + arm("M80 84q14-4 16-18") + hand(38, 100) + hand(96, 64)
    : arm("M40 86q-6 8-2 14") + arm("M80 86q6 8 2 14") + hand(38, 100) + hand(82, 100);
  const top = mood === "cheer" ? `<g><circle cx="60" cy="8" r="8" fill="#ffd84d" stroke="#d99a00" stroke-width="2"/><text x="60" y="11.8" font-size="9.5" font-weight="900" text-anchor="middle" fill="#a86f00" font-family="system-ui,sans-serif">Rp</text></g><path class="spk" d="M20 18l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#ffd84d"/><path class="spk" d="M100 12l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6z" fill="#8ff5ec"/>`
    : mood === "sleep" ? `<text class="z" x="92" y="28" font-size="14" font-weight="900" fill="#8fa2ff" font-family="system-ui,sans-serif">z</text><text class="z z2" x="100" y="18" font-size="11" font-weight="900" fill="#8fa2ff" font-family="system-ui,sans-serif">z</text>`
    : mood === "cheerup" ? `<path class="spk" d="M101 26c-3-5-10-2-7 4l7 7 7-7c3-6-4-9-7-4z" fill="#ff6f91"/>` : "";
  return `<svg class="celi ${mood}" viewBox="0 0 120 112" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"${extra}><ellipse cx="60" cy="107" rx="30" ry="4.5" fill="#00000026"/><g class="bob">${top}
<path d="M36 108v-14q0-20 24-20t24 20v14z" fill="${HO}" stroke="${HD}" stroke-width="2.6" stroke-linejoin="round"/>
<path d="M50 76q10 8 20 0" stroke="${HD}" stroke-width="2.4" fill="none" stroke-linecap="round"/><rect x="49" y="92" width="22" height="9" rx="4.5" fill="${HD}" opacity=".35"/>
${arms}
<circle cx="30.5" cy="54" r="5.5" fill="${SK}" stroke="${SD}" stroke-width="2"/><circle cx="89.5" cy="54" r="5.5" fill="${SK}" stroke="${SD}" stroke-width="2"/>
<circle cx="60" cy="50" r="30" fill="${SK}" stroke="${SD}" stroke-width="2.6"/>
<path d="M29.5 50q-1-31 30.5-31q31 0 30.5 31q-4-12-14-15q-6 9-22 9q-8 0-12-5q-9 3-13 11z" fill="${H}"/>
<path d="M58 21q6-9 14-6q-7 1-10 8z" fill="${H}"/>
${eyes[mood] || eyes.smile}
<ellipse cx="37" cy="61" rx="6" ry="3.8" fill="#ff7a8a" opacity=".4"/><ellipse cx="83" cy="61" rx="6" ry="3.8" fill="#ff7a8a" opacity=".4"/>
${mouth}</g></svg>`;
}
function celiImg(mood) { return new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(celi(mood)); }); }

/* ---- tema ---- */
const THEMES = [["malam", "Malam Ceria", "biru tua, tenang", "#121b45", "#f1f3ff", "linear-gradient(140deg,#4a5cff,#2a1f9e)", "#1a2659", "#ffb020"],
  ["pastel", "Pastel Manis", "lembut & ceria", "#ffffff", "#2d2350", "linear-gradient(140deg,#ff9ec4,#c49bff)", "#f3e8ff", "#ff7ab8"],
  ["hutan", "Hutan Segar", "hijau menyegarkan", "#0f3a31", "#effff8", "linear-gradient(140deg,#1fae7a,#0b4f5c)", "#0a2a24", "#c6f36b"],
  ["senja", "Senja Oranye", "hangat & semangat", "#3a1630", "#fff3ec", "linear-gradient(140deg,#ff8a3d,#9d2a6b)", "#260c1f", "#ffc24d"],
  ["terang", "Terang Bersih", "putih & rapi", "#ffffff", "#141b34", "linear-gradient(140deg,#4a5cff,#2a1f9e)", "#eef1f8", "#ffb020"]];
let theme = "malam";
function applyTheme(t) {
  theme = THEMES.some(x => x[0] === t) ? t : "malam";
  if (theme === "malam") delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = theme;
  try { localStorage.setItem("kTheme", theme); } catch (e) {}
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim() || "#070d26";
}
try { applyTheme(localStorage.getItem("kTheme") || "malam"); } catch (e) {}
{ const tb = document.querySelector(".tabs"); tb.classList.add("ico"); let inFrame = true; try { inFrame = window.self !== window.top; } catch (e) {} if (!inFrame) { tb.classList.add("bottom"); document.body.classList.add("hasBottomNav"); } }
$("logoCeli").innerHTML = celi("happy");

/* ---- onboarding bertahap ---- */
let onbSteps = [], onbI = 0, onbSex = null, onbPrevTheme = null;
function showOnb(only) {
  onbSteps = only === "new" ? ["hi", "age", "sex", "theme", "pass"] : only === "age" ? ["age"] : only === "theme" ? ["theme"] : !profile ? ["hi", "age", "sex", "theme"] : ["hi", "sex", "theme"];
  onbI = 0; onbSex = profile && "sex" in profile ? profile.sex : null; onbPrevTheme = theme;
  $("onbAge").value = ageNow() || ""; $("onbErr").textContent = ""; $("onb").hidden = false; onbShow();
}
function onbShow() {
  const st = onbSteps[onbI];
  for (const el of document.querySelectorAll(".onbStep")) el.hidden = el.dataset.s !== st;
  $("onbDots").innerHTML = onbSteps.length > 1 ? onbSteps.map((_, i) => `<i class="${i === onbI ? "on" : ""}"></i>`).join("") : "";
  $("onbCeli").innerHTML = celi({ hi: "wave", age: "smile", sex: "happy", theme: "cheer", pass: "cheerup" }[st]);
  if (st === "pass") setTimeout(() => $("vP1").focus(), 80);
  $("onb").classList.toggle("th3", st === "theme");
  $("onbBack").hidden = onbI === 0; $("onbGo").textContent = onbI === onbSteps.length - 1 ? "Mulai!" : st === "hi" ? "Kenalan yuk" : "Lanjut";
  $("onbNote").hidden = st === "theme" || st === "pass";
  if (st === "sex") for (const b of $("sexPick").children) b.classList.toggle("on", onbSex !== null && b.dataset.x === (onbSex || ""));
  if (st === "theme") $("thPick").innerHTML = THEMES.map(([id, nm, sub, tb, ti, th, tp, ta]) => `<button type="button" class="th${id === theme ? " on" : ""}" data-t="${id}" style="--tb:${tb};--ti:${ti};--th:${th};--tp:${tp};--ta:${ta}"><span class="pv"><i></i><b></b></span>${esc(nm)}<small>${esc(sub)}</small></button>`).join("");
  if (st === "age") setTimeout(() => $("onbAge").focus(), 80);
}
$("onbAge").addEventListener("input", () => { $("onbAge").value = $("onbAge").value.replace(/\D/g, "").slice(0, 2); });
$("sexPick").addEventListener("click", e => { const b = e.target.closest("button[data-x]"); if (!b) return; onbSex = b.dataset.x; for (const x of $("sexPick").children) x.classList.toggle("on", x === b); setTimeout(() => $("onbF").requestSubmit(), 180); });
$("thPick").addEventListener("click", e => { const b = e.target.closest("button[data-t]"); if (!b) return; applyTheme(b.dataset.t); for (const x of $("thPick").children) x.classList.toggle("on", x === b); });
$("onbBack").onclick = () => { if (onbI > 0) { onbI--; $("onbErr").textContent = ""; onbShow(); } };
$("onbF").addEventListener("submit", async e => {
  e.preventDefault(); const st = onbSteps[onbI]; $("onbErr").textContent = "";
  if (st === "age") { const v = parseInt($("onbAge").value, 10); if (!(v >= 15 && v <= 90)) { $("onbErr").textContent = "Isi umur antara 15 dan 90 tahun."; return; }
    profile = Object.assign({}, profile || {}, { birthYear: new Date().getFullYear() - v, at: todayStr() }); }
  if (st === "sex") profile = Object.assign({}, profile || {}, { sex: onbSex || "" });
  if (st === "pass") {
    const p1 = $("vP1").value, p2 = $("vP2").value;
    if (p1.length < 8) { $("onbErr").textContent = "Kata sandi minimal 8 karakter."; return; }
    if (!/[A-Za-z]/.test(p1) || !/\d/.test(p1)) { $("onbErr").textContent = "Gabungkan huruf dan angka supaya kuat."; return; }
    if (p1 !== p2) { $("onbErr").textContent = "Kata sandi tidak sama."; return; }
    if (!$("vAck").checked) { $("onbErr").textContent = "Centang dulu pernyataan di atas."; return; }
    $("onbGo").disabled = true; $("onbGo").textContent = "Mengenkripsi…";
    let rcode = null;
    try { rcode = await VAULT.create(p1); DB = VAULT; } catch (er) { $("onbGo").disabled = false; $("onbGo").textContent = "Mulai!"; $("onbErr").textContent = "Gagal membuat brankas. Pastikan bukan mode Private."; return; }
    $("vP1").value = $("vP2").value = ""; $("onbGo").disabled = false;
    $("onb").hidden = true; await showRecCode(rcode, true); await vaultPinSetup(null);
  }
  if (onbI < onbSteps.length - 1) { onbI++; onbShow(); return; }
  $("onb").hidden = true; render();
  try { if (profile) await DB.setMeta("profile", profile); await DB.setMeta("theme", theme); } catch (er) {}
  if (gateRes && DB === VAULT) { const r = gateRes; gateRes = null; r(VAULT); }
  if (onbSteps.length > 1) { notifShown = false; maybeNotify(); affirm("Siap! Ayo mulai catat hari ini", "Ketik cepat di atas, mis. “kopi 25rb”. Aku akan menyemangatimu.", "y"); }
});
$("ageBtn").onclick = () => showOnb("age");
$("thBtn").onclick = () => { $("ovSec").classList.remove("on"); showOnb("theme"); };

$("ffRet").addEventListener("click", e => { const b = e.target.closest("button[data-r]"); if (!b) return; ffRet = +b.dataset.r; renderPlan(); DB.setMeta("ffRet", ffRet).catch(() => {}); });

/* ---- lembar rencana ---- */
function setGType(t, setCost) {
  gType = t; const G = GMAP[t];
  $("gChips").innerHTML = pickHTML(GOALT, t, "Jenis");
  $("gHint").textContent = "";
  if (setCost && !digits($("gCost").value)) $("gCost").placeholder = G.cost.toLocaleString("id-ID");
  if (setCost) $("gName").placeholder = G.nm;
}
function openGoal(id, type) {
  gEdit = id || null; const g = id ? goals.find(x => x.id === id) : null;
  $("gT").textContent = g ? "Ubah rencana" : "Rencana pengeluaran besar";
  $("gCost").value = g ? g.cost.toLocaleString("id-ID") : ""; $("gName").value = g ? g.name || "" : "";
  $("gSaved").value = g && g.saved ? g.saved.toLocaleString("id-ID") : "";
  const d = new Date(); $("gWhen").min = d.getFullYear() + "-" + pad(d.getMonth() + 1);
  $("gWhen").value = g ? g.when : (d.getFullYear() + 3) + "-" + pad(d.getMonth() + 1);
  setGType(g ? g.type : type || "nikah", true);
  $("gDel").hidden = !g; $("gErr").textContent = ""; $("ovG").classList.add("on");
  if (!g) setTimeout(() => $("gCost").focus(), 60);
}
$("gChips").addEventListener("change", e => setGType(e.target.value, true));
for (const id of ["gCost", "gSaved"]) $(id).addEventListener("input", () => fmtIn($(id)));
$("gAdd").onclick = () => openGoal();
$("gTpl").addEventListener("click", e => { const b = e.target.closest("button[data-t]"); if (b) openGoal(null, b.dataset.t); });
$("gList").addEventListener("click", e => { const b = e.target.closest(".goal"); if (b) openGoal(b.dataset.gid); });
$("gCancel").onclick = () => $("ovG").classList.remove("on");
$("ovG").addEventListener("click", e => { if (e.target === $("ovG")) $("ovG").classList.remove("on"); });
$("formG").addEventListener("submit", e => {
  e.preventDefault(); const cost = digits($("gCost").value) || GMAP[gType].cost, when = $("gWhen").value;
  if (!/^\d{4}-\d{2}$/.test(when)) { $("gErr").textContent = "Pilih target waktunya."; return; }
  if (monthsTo(when) < 0) { $("gErr").textContent = "Target waktu sudah lewat."; return; }
  const g = { id: gEdit || "g" + newId().slice(1), type: gType, name: $("gName").value.trim().slice(0, 40), cost, when, saved: digits($("gSaved").value) };
  goals = goals.filter(x => x.id !== g.id).concat(g); $("ovG").classList.remove("on"); render(); saveGoals();
  toast(gEdit ? "Rencana diperbarui" : "Rencana ditambahkan");
});
$("gDel").onclick = () => { const id = gEdit, old = goals.find(x => x.id === id); goals = goals.filter(x => x.id !== id); $("ovG").classList.remove("on"); render(); saveGoals(); toast("Dihapus", () => { goals.push(old); render(); saveGoals(); }); };

/* ================= kebiasaan: streak, afirmasi, pencapaian, level, tantangan ================= */
let checkins = [], msGot = undefined, chState = {}, recur = [], islami = false, debtsPaid = 0;
const addDays = (ds, n) => { const [y, m, d] = ds.split("-").map(Number); return dstr(new Date(y, m - 1, d + n)); };
const tsDay = ts => dstr(new Date(ts));
function activeDays() {
  const s = new Set(checkins);
  for (const r of tx.values()) { if (r.date) s.add(r.date); if (r.ts && !r.rid) s.add(tsDay(r.ts)); }
  return s;
}
function streakInfo() {
  const A = activeDays(), t = todayStr(); let n = 0, credits = 1, d = t, gaps = 0;
  const todayDone = A.has(t);
  if (!todayDone) d = addDays(t, -1);
  for (let k = 0; k < 2000; k++) {
    if (A.has(d)) { n++; if (n % 7 === 0) credits = Math.min(2, credits + 1); }
    else if (credits > 0 && n > 0 && A.has(addDays(d, -1))) { credits--; gaps++; }
    else break;
    d = addDays(d, -1);
  }
  return { n, todayDone, gaps };
}
const STREAK_MS = [3, 7, 14, 30, 50, 100, 200, 365];
function nextStreakMs(n) { return STREAK_MS.find(x => x > n) || n + 100; }
function weekStart(ds) { const [y, m, d] = ds.split("-").map(Number), dt = new Date(y, m - 1, d), wd = (dt.getDay() + 6) % 7; return dstr(new Date(y, m - 1, d - wd)); }
function sumOut(from, to, f) { let s = 0; for (const r of tx.values()) if (r.type === "out" && r.date >= from && r.date <= to && (!f || f(r))) s += r.amount; return s; }

/* ---- skor kesehatan berbobot ---- */
function healthParts() {
  if (!tx.size && !assets.size) return null;
  const inc = avgMonthly("i"), exp = avgMonthly("o"), T = totals(), D = debts();
  const sr = inc > 0 ? (inc - exp) / inc * 100 : 0;
  const pSave = inc > 0 ? Math.max(0, Math.min(30, sr / 30 * 30)) : 0;
  const cover = exp > 0 ? T.liquid / exp : (T.liquid > 0 ? 6 : 0);
  const pEf = cover >= 3 ? 20 + Math.min(5, (cover - 3) / 3 * 5) : cover / 3 * 20;
  const inst = D.reduce((a, d) => a + (d.monthly || 0), 0), dti = inc ? inst / inc * 100 : (D.length ? 50 : 0);
  let pDebt = !D.length ? 25 : dti <= 10 ? 25 : dti <= 30 ? 25 - (dti - 10) / 20 * 10 : Math.max(0, 15 - (dti - 30) / 20 * 15);
  const pricey = D.filter(d => d.r >= HIGH_RATE).reduce((a, d) => a + d.value, 0);
  if (pricey && inc) pDebt = Math.max(0, pDebt - Math.min(8, pricey / (inc * 3) * 8));
  const pInv = T.A > 0 ? Math.min(10, T.inv / T.A * 100 / 30 * 10) : 0;
  const A = activeDays(); let days = 0; for (let k = 0; k < 30; k++) if (A.has(addDays(todayStr(), -k))) days++;
  const pHab = Math.min(10, days / 20 * 10);
  return [["Menabung", pSave, 30], ["Dana darurat", pEf, 25], ["Utang", pDebt, 25], ["Investasi", pInv, 10], ["Kebiasaan", pHab, 10]];
}
function healthScore() { const P = healthParts(); if (!P) return 0; return Math.max(5, Math.round(P.reduce((a, p) => a + p[1], 0))); }
const hLbl = sc => sc >= 80 ? "Sangat sehat" : sc >= 65 ? "Sehat" : sc >= 45 ? "Bertumbuh" : sc > 0 ? "Mulai menata" : "Belum ada data";

/* ---- input cepat ---- */
const QK = { makan: /kopi|coffee|makan|nasi|bakso|mie|mi ayam|ayam|sarapan|jajan|gofood|grabfood|shopeefood|minum|snack|resto|warteg|boba|roti|martabak|sate|soto|pecel|seblak|starbucks|kenangan|janji jiwa|tomoro|mixue|teh|es /i,
  transport: /grab(?!food)|gojek|gocar|goride|ojek|ojol|bensin|pertalite|pertamax|solar|parkir|tol|kereta|krl|mrt|lrt|busway|transjakarta|taksi|angkot|bus|travel|tiket pesawat|maxim/i,
  belanja: /belanja|shopee|tokopedia|tokped|lazada|baju|sepatu|celana|indomaret|alfamart|supermarket|pasar|sayur|skincare|kosmetik|tiktok shop/i,
  tagihan: /listrik|pln|pulsa|kuota|paket data|internet|wifi|indihome|bpjs|pdam|token|langganan|netflix|spotify|youtube premium|icloud|asuransi|cicilan/i,
  rumah: /kost|kos |kos$|sewa|kontrakan|galon|gas|elpiji|lpg|sabun|deterjen|laundry|perabot/i,
  kesehatan: /obat|dokter|apotek|klinik|vitamin|rumah sakit|\brs\b|periksa|gigi/i,
  hiburan: /nonton|bioskop|game|konser|liburan|hotel|karaoke|steam|top ?up/i,
  pendidikan: /buku|kursus|les|spp|ukt|kuliah|sekolah|seminar|kelas online/i,
  sedekah: /sedekah|infaq|infak|zakat|donasi|amal|masjid|wakaf|kotak amal/i };
const QIN = { gaji: /gaji|gajian|salary/i, konten: /endorse|adsense|konten|iklan|sponsor|affiliate|afiliasi/i, bonus: /bonus|thr|insentif/i, hadiah: /hadiah|angpao|angpau|kado/i, usaha: /jualan|usaha|untung|omzet|penjualan|orderan|fee|honor|proyek|project/i };
const INWORD = /^\+|\b(gaji|gajian|terima|diterima|dapat|dapet|masuk|bonus|thr|endorse|adsense|jualan|untung|omzet|refund|cashback|honor|fee|hadiah|angpao|dibayar|pemasukan)\b/i;
function parseQuick(text) {
  const out = []; const t0 = todayStr();
  for (let seg of String(text).split(/;|\n|,(?!\d)/)) {
    seg = seg.trim(); if (!seg) continue;
    let date = t0; if (/\bkemarin\b/i.test(seg)) { date = addDays(t0, -1); seg = seg.replace(/\bkemarin\b/i, ""); }
    const re = /(?:rp\.?\s*)?(\d+(?:[.,]\d+)*)\s*(rb|ribu|k|jt|juta|m|miliar)?(?![a-z])/gi; let m, best = null;
    while ((m = re.exec(seg))) { const unit = (m[2] || "").toLowerCase(); let n;
      if (unit) { const mul = /^(rb|ribu|k)$/.test(unit) ? 1e3 : /^(jt|juta)$/.test(unit) ? 1e6 : 1e9;
        const num = /^\d+\.\d{1,2}$/.test(m[1]) ? m[1] : m[1].replace(/\./g, "").replace(",", ".");
        n = parseFloat(num) * mul;
        // "2jt 500rb" / "1 juta 500 ribu" dijumlah
        if (best && best.mul > mul && best.end !== undefined && /^\s*$/.test(seg.slice(best.end, m.index))) { best = { n: Math.round(best.n + n), s: seg.slice(best.st, m.index + m[0].length), st: best.st, end: m.index + m[0].length, mul }; continue; }
        if (best && best.mul) break;
        best = { n: Math.round(n), s: m[0], st: m.index, end: m.index + m[0].length, mul }; continue; }
      n = parseInt(m[1].replace(/[.,]/g, ""), 10); if (n < 1000) n *= 1000;
      if (best && best.mul) { if (/^\s*$/.test(seg.slice(best.end, m.index)) && best.mul > n && m[0].trim()) { best = { n: best.n + n, s: seg.slice(best.st, m.index + m[0].length), st: best.st, end: m.index + m[0].length, mul: 1 }; } break; }
      if (!best || n > best.n) best = { n: Math.round(n), s: m[0] }; }
    if (!best || !(best.n > 0)) { out.push({ bad: true, raw: seg }); continue; }
    const type = INWORD.test(seg) ? "in" : "out";
    let note = seg.replace(best.s, " ").replace(/^\+/, "").replace(/\s+/g, " ").trim().replace(/^(beli|bayar|buat|untuk)\s+/i, (w) => w);
    let cat = null; const map = type === "in" ? QIN : QK;
    for (const k in map) if (map[k].test(" " + note.toLowerCase() + " ")) { cat = k; break; }
    if (!cat) cat = type === "in" ? "lainin" : "lain";
    note = note ? note.charAt(0).toUpperCase() + note.slice(1) : (CMAP[cat] || {}).nm;
    out.push({ type, amount: best.n, cat, note: note.slice(0, 80), date });
  }
  return out;
}
function qPreview() {
  const v = $("qIn").value; if (!v.trim()) { $("qPrev").hidden = true; return; }
  const P = parseQuick(v); $("qPrev").hidden = !P.length;
  $("qPrev").innerHTML = P.map(p => p.bad ? `<span class="bad">“${esc(p.raw.slice(0, 20))}”: nominal?</span>` : `<span class="${p.type}">${esc(p.note)} · ${esc((CMAP[p.cat] || {}).nm)}${p.date !== todayStr() ? " · kemarin" : ""} <b>${p.type === "in" ? "+" : "−"}${esc(rp(p.amount))}</b></span>`).join("");
}
$("qIn").addEventListener("input", qPreview);
$("qadd").addEventListener("submit", e => {
  e.preventDefault(); const P = parseQuick($("qIn").value).filter(p => !p.bad);
  if (!P.length) { toast("Tulis nama dan nominalnya, mis. “kopi 25rb”."); return; }
  const recs = P.map((p, i) => ({ id: newId(), type: p.type, amount: p.amount, cat: p.cat, date: p.date, note: p.note, ts: Date.now() + i, photo: false }));
  const before = streakInfo(); for (const r of recs) put(r);
  $("qIn").value = ""; qPreview(); $("qIn").blur();
  afterRecord(recs, before, () => { for (const r of recs) drop(r.id); });
});

/* ---- transaksi rutin ---- */
const saveRecur = () => DB.setMeta("recur", recur).catch(() => {});
async function genRecurring() {
  if (!recur.length) return; const t = todayStr(); let made = 0;
  for (const rl of recur) {
    let [y, m] = rl.from.split("-").map(Number);
    for (let k = 0; k < 36; k++) {
      const key = y + "-" + pad(m); const dim = new Date(y, m, 0).getDate(), date = key + "-" + pad(Math.min(rl.day, dim));
      if (date > t) break;
      const id = "r_" + rl.id + "_" + key;
      if (!tx.has(id) && !(rl.skip || []).includes(key)) { const rec = { id, rid: rl.id, type: rl.type, amount: rl.amount, cat: rl.cat, date, note: rl.note, ts: Date.now() + k, photo: false }; tx.set(id, rec); try { await DB.put(rec); } catch (e) {} made++; }
      m++; if (m > 12) { m = 1; y++; }
    }
  }
  if (made) { render(); toast(made + " transaksi rutin dicatat otomatis"); }
}
function renderRutin() {
  const tot = recur.reduce((a, r) => a + (r.type === "out" ? r.amount : 0), 0);
  $("rutinBtn").hidden = !recur.length; $("rutinT").textContent = recur.length + " transaksi rutin" + (tot ? " · " + rpS(tot) + "/bln keluar" : "");
  $("rList").innerHTML = recur.length ? recur.map(r => { const c = CMAP[r.cat] || CMAP.lain; return `<div class="tx"><div class="dot" style="background:${c.c}">${ico(r.cat)}</div><div><div class="t">${esc(r.note || c.nm)}</div><div class="s">tiap tanggal ${r.day} · ${esc(c.nm)}</div></div><div style="display:flex;align-items:center;gap:8px"><b class="a ${r.type}">${r.type === "in" ? "+" : "−"}${esc(rpS(r.amount))}</b><button type="button" class="cancel" data-rdel="${esc(r.id)}" style="min-height:36px;padding:0 10px">Hapus</button></div></div>`; }).join("") : `<div class="empty">Belum ada. Centang “Ulangi tiap bulan” saat mencatat gaji, kost, cicilan atau langganan.</div>`;
}
$("rutinBtn").onclick = () => { $("ovSec").classList.remove("on"); renderRutin(); $("ovR").classList.add("on"); };
$("rX").onclick = () => $("ovR").classList.remove("on");
$("ovR").addEventListener("click", e => { if (e.target === $("ovR")) $("ovR").classList.remove("on"); const b = e.target.closest("[data-rdel]"); if (b) { recur = recur.filter(r => r.id !== b.dataset.rdel); saveRecur(); renderRutin(); render(); toast("Transaksi rutin dihentikan"); } });

/* ---- harian & afirmasi ---- */
function renderDaily() {
  const S = streakInfo(), el = $("daily"); const nxt = nextStreakMs(S.n);
  el.className = "daily" + (S.todayDone ? " done" : "");
  const lastAct = [...activeDays()].sort().pop(), away = lastAct && lastAct < addDays(todayStr(), -1);
  if (S.todayDone) el.innerHTML = `<div class="fl cl">${celi("cheer")}<b>${S.n}</b></div><div class="tx2"><b>${S.n >= 2 ? "Streak " + S.n + " hari!" : "Hari ini sudah tercatat"}</b><span>${S.n >= 2 ? `${nxt - S.n} hari lagi menuju ${nxt} hari. Kamu konsisten!` : "Besok catat lagi untuk memulai streak."}</span></div>`;
  else el.innerHTML = `<div class="fl cl">${celi(away ? "sleep" : "wave")}<b>${S.n}</b></div><div class="tx2"><b>${away ? "Celi kangen kamu!" : S.n ? "Jaga streak " + S.n + " harimu" : "Hari ini ada pengeluaran?"}</b><span>${away ? "Yuk catat lagi, mulai dari hari ini. Tidak apa-apa kok." : S.n ? "Hari ini ada pengeluaran? Cukup 10 detik." : "Mulai streak pertamamu hari ini."}</span></div><div class="bt"><button type="button" data-d="add">Catat</button><button type="button" class="gh" data-d="none">Tidak ada</button></div>`;
}
$("daily").addEventListener("click", e => {
  const b = e.target.closest("button[data-d]"); if (!b) return;
  if (b.dataset.d === "add") { $("qIn").focus(); return; }
  const before = streakInfo(), t = todayStr(); if (!checkins.includes(t)) checkins.push(t); checkins = checkins.slice(-400); DB.setMeta("checkins", checkins).catch(() => {});
  const mon = t.slice(0, 7), ns = checkins.filter(d => d.startsWith(mon)).length; render();
  const S = streakInfo();
  if (STREAK_MS.includes(S.n) && S.n > before.n) celebrate({ k: "Streak " + S.n + " hari", t: `${S.n} hari berturut-turut!`, p: "Kebiasaan kecil yang konsisten adalah rahasia keuangan sehat. Lanjutkan!", ic: "flame" });
  else affirm("Hari tanpa jajan! Hari hemat ke-" + ns + " bulan ini", ns >= 3 ? "Tiap hari tanpa jajan adalah uang yang tetap jadi milikmu." : "Streak " + S.n + " hari tetap terjaga.", "g");
  confetti(60); checkMilestones();
});
let afT = 0, afUndoFn = null;
function affirm(t, s, tone, undoFn) {
  $("afT").textContent = t; $("afS").textContent = s || ""; $("afIc").className = "afIc" + (tone ? " " + tone : "");
  $("afIc").className = "afIc cl"; $("afIc").innerHTML = celi(tone === "y" ? "cheer" : "happy");
  afUndoFn = undoFn || null; $("afUndo").hidden = !undoFn; $("toast").classList.remove("on");
  $("affirm").hidden = false; $("affirm").style.animation = "none"; void $("affirm").offsetWidth; $("affirm").style.animation = "";
  clearTimeout(afT); afT = setTimeout(() => { $("affirm").hidden = true; afUndoFn = null; }, s ? 4500 : 3000);
}
$("afUndo").onclick = () => { if (afUndoFn) afUndoFn(); $("affirm").hidden = true; afUndoFn = null; toast("Dibatalkan"); };
const GENERIC = ["Kamu tahu ke mana uangmu pergi. Banyak orang melewatkan langkah ini.", "Langkah kecil yang konsisten mengalahkan rencana besar yang ditunda.", "Sadar pengeluaran adalah setengah jalan menuju hemat.", "Setiap catatan membuat saranmu makin tepat.", "Kamu sedang membangun kebiasaan orang yang bebas finansial."];
function afterRecord(recs, before, undoFn, quiet) {
  const S = streakInfo(), r = recs[0], tot = recs.reduce((a, x) => a + (x.type === "out" ? x.amount : 0), 0);
  checkMilestones(); if (quiet) return;
  if (tx.size === recs.length) { celebrate({ k: "Pencapaian baru", t: "Catatan pertamamu!", p: "Perjalanan keuangan sehat dimulai dari sini. Besok catat lagi untuk memulai streak.", ic: "medal" }); return; }
  if (S.n > before.n && STREAK_MS.includes(S.n)) { celebrate({ k: "Streak " + S.n + " hari", t: `${S.n} hari berturut-turut!`, p: "Konsistensimu luar biasa. Kebiasaan inilah yang membedakan orang yang mengendalikan uangnya.", ic: "flame" }); return; }
  const head = (recs.length > 1 ? recs.length + " catatan" : rp(r.amount)) + " tercatat";
  if (r.type === "in") { affirm(head, `Rezeki masuk! Sisihkan 20% (${rpS(r.amount * 0.2)}) dulu untuk masa depanmu, sebelum terpakai.`, "y", undoFn); return; }
  const t = todayStr(), ws = weekStart(t), lws = addDays(ws, -7), span = Math.round((new Date(t) - new Date(ws)) / 864e5);
  const now7 = sumOut(ws, t, x => x.cat === r.cat), last7 = sumOut(lws, addDays(lws, span), x => x.cat === r.cat);
  if (last7 > 0 && now7 <= last7 * 0.9) { affirm(head, `${(CMAP[r.cat] || {}).nm} minggu ini ${Math.round((1 - now7 / last7) * 100)}% lebih hemat dari minggu lalu. Mantap!`, "g", undoFn); return; }
  if (budget > 0) { const mo = t.slice(0, 7), spent = sumOut(mo + "-01", t), nd = new Date(+mo.slice(0, 4), +mo.slice(5), 0).getDate(), d = +t.slice(8); const left = budget - spent;
    if (left > 0) { affirm(head, `Masih aman: sisa anggaran ${rpS(left)}, ±${rpS(left / Math.max(1, nd - d + 1))}/hari sampai akhir bulan.`, "g", undoFn); return; } }
  affirm(head, "", "", undoFn);
}

/* ---- perayaan & confetti ---- */
let celQ = [], celCur = null;
function celebrate(c) {
  // maksimal satu layar perayaan per hari; sisanya cukup notifikasi kecil
  const t = todayStr(); let d = null; try { d = localStorage.getItem("kCelDay"); } catch (e) {}
  if (d === t || !$("cel").hidden) { affirm("🏅 " + c.t, "", "y"); return; }
  try { localStorage.setItem("kCelDay", t); } catch (e) {} celQ = [c]; nextCel();
}
function nextCel() {
  const c = celQ.shift(); if (!c) { $("cel").hidden = true; celCur = null; return; } celCur = c;
  $("celK").textContent = c.k || "Pencapaian baru"; $("celT").textContent = c.t; $("celP").textContent = c.p;
  $("celIc").innerHTML = celi("cheer"); $("cel").hidden = false; confetti(90);
}
$("celOk").onclick = nextCel;
$("celShare").onclick = () => { if (celCur) shareCard("ms", celCur); };
function confetti(n) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const cv = $("confetti"), g = cv.getContext("2d"), W = cv.width = innerWidth * devicePixelRatio, H = cv.height = innerHeight * devicePixelRatio; cv.style.display = "block";
  const C = ["#ffd84d", "#43d6c9", "#ff7ab8", "#8fa2ff", "#ff8f7a", "#7be0a8", "#fff"], P = [];
  for (let i = 0; i < n; i++) P.push({ x: W / 2 + (Math.random() - .5) * W * .3, y: H * .45, vx: (Math.random() - .5) * W * .022, vy: -(Math.random() * H * .022 + H * .008), s: (6 + Math.random() * 8) * devicePixelRatio, r: Math.random() * 6, vr: (Math.random() - .5) * .3, c: C[i % C.length] });
  const t0 = performance.now();
  (function f(t) { const k = (t - t0) / 2600; g.clearRect(0, 0, W, H);
    for (const p of P) { p.vy += H * .0007; p.x += p.vx; p.y += p.vy; p.vx *= .99; p.r += p.vr; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.globalAlpha = Math.max(0, 1 - k * k); g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); g.restore(); }
    if (k < 1) requestAnimationFrame(f); else { g.clearRect(0, 0, W, H); cv.style.display = "none"; } })(t0);
}

/* ---- pencapaian ---- */
const MS = [
  ["first", "Catatan pertama", "medal", ["#ffb020", "#e8452c"], () => tx.size >= 1],
  ["s3", "Streak 3 hari", "flame", ["#ff8a3d", "#b8236b"], () => streakInfo().n >= 3],
  ["s7", "Streak 7 hari", "flame", ["#ff8a3d", "#b8236b"], () => streakInfo().n >= 7],
  ["s30", "Streak 30 hari", "flame", ["#ff8a3d", "#6a2bb2"], () => streakInfo().n >= 30],
  ["s100", "Streak 100 hari", "flame", ["#ffd84d", "#6a2bb2"], () => streakInfo().n >= 100],
  ["tx50", "50 catatan", "clip", ["#4a5cff", "#2a1f9e"], () => tx.size >= 50],
  ["ns3", "3 hari tanpa jajan", "shield", ["#1fbfae", "#0e6b72"], () => { const m = todayStr().slice(0, 7); return checkins.filter(d => d.startsWith(m)).length >= 3; }],
  ["sav20", "Menabung ≥20%", "spark", ["#ffc23d", "#b36b00"], () => { const i = avgMonthly("i"); return i > 0 && (i - avgMonthly("o")) / i >= 0.2; }],
  ["ef3", "Dana darurat 3×", "shield", ["#43d6c9", "#1b4fd8"], () => { const e = avgMonthly("o"); return e > 0 && totals().liquid / e >= 3; }],
  ["nw10", "Aset bersih 10 jt", "chart", ["#1fbfae", "#0b5d66"], () => totals().net >= 1e7],
  ["nw50", "Aset bersih 50 jt", "chart", ["#1fbfae", "#0b5d66"], () => totals().net >= 5e7],
  ["nw100", "Aset bersih 100 jt", "chart", ["#1fbfae", "#1b4fd8"], () => totals().net >= 1e8],
  ["nw500", "Aset bersih 500 jt", "chart", ["#4a5cff", "#6a2bb2"], () => totals().net >= 5e8],
  ["nw1m", "Aset bersih 1 M", "trophy", ["#ffd84d", "#e8452c"], () => totals().net >= 1e9],
  ["debt1", "Utang lunas!", "shield", ["#6ff0e3", "#2bb5a8"], () => debtsPaid >= 1],
  ["goal50", "Rencana 50%", "target", ["#ff7ab8", "#6a2bb2"], () => goals.some(g => goalCalc(g).prog >= 0.5)],
  ["goal100", "Rencana tercapai", "target", ["#ff7ab8", "#e8452c"], () => goals.some(g => goalCalc(g).prog >= 1)],
  ["age50", "Di atas 50% seusiamu", "user", ["#0e8a7e", "#1b4fd8"], () => { const G = ageCompare(); return !!G && G.net > 0 && G.w.p >= 50; }],
  ["age90", "Top 10% seusiamu", "trophy", ["#0e8a7e", "#6a2bb2"], () => { const G = ageCompare(); return !!G && G.net > 0 && G.w.p >= 90; }],
  ["ch1", "Tantangan pertama", "medal", ["#ffd84d", "#4a5cff"], () => Object.values(chState).some(c => c.status === "done")]
];
const MS_TXT = { s3: "3 hari berturut-turut mencatat. Awal kebiasaan yang hebat!", s7: "Seminggu penuh! Kamu resmi punya kebiasaan mencatat.", s30: "Sebulan tanpa putus. Luar biasa konsisten!", s100: "100 hari! Kamu sudah jauh di depan kebanyakan orang.", tx50: "50 catatan: datamu makin kaya, saranmu makin tajam.", ns3: "Tiga hari tanpa jajan bulan ini. Hemat itu keren!", sav20: "Kamu menabung di atas patokan sehat 20% dari pemasukan.", ef3: "Dana daruratmu sudah 3× pengeluaran. Lebih tenang menghadapi kejutan.", debt1: "Satu utang lunas. Rasakan leganya, dan teruskan!", goal50: "Setengah jalan menuju rencana besarmu!", goal100: "Rencana besarmu siap dibiayai. Selamat!", age50: "Asetmu di atas separuh orang seusiamu.", age90: "Asetmu masuk 10% teratas orang seusiamu!", ch1: "Tantangan pertamamu selesai. Siap yang berikutnya?" };
let msTimer = 0;
function checkMilestones() { clearTimeout(msTimer); msTimer = setTimeout(runMilestones, 500); }
function runMilestones() {
  if (!ready || msGot === undefined) return;
  const hit = MS.filter(m => { try { return m[4](); } catch (e) { return false; } }).map(m => m[0]);
  if (msGot === null) { msGot = hit; DB.setMeta("ms", msGot).catch(() => {}); return; }
  const fresh = hit.filter(k => !msGot.includes(k)); if (!fresh.length) return;
  msGot = msGot.concat(fresh); DB.setMeta("ms", msGot).catch(() => {});
  for (const k of fresh) { if (k === "first" || /^s\d/.test(k) && $("cel").hidden === false) continue; const m = MS.find(x => x[0] === k); celebrate({ k: "Pencapaian baru", t: m[1], p: MS_TXT[k] || (k.startsWith("nw") ? "Aset bersihmu menembus angka baru. Kerja kerasmu terlihat!" : "Terus pertahankan!"), ic: m[2] }); }
  render();
}

/* ---- level ---- */
function levelInfo() {
  const S = streakInfo(), inc = avgMonthly("i"), exp = avgMonthly("o"), T = totals(), sr = inc > 0 ? (inc - exp) / inc : 0, ef = exp > 0 ? T.liquid / exp : 0;
  const A = activeDays(), pricey = debts().some(d => d.r >= HIGH_RATE);
  let ff = null; try { const I = ffInputs(); if (I.exp > 0) ff = ffSim({ cap: I.cap, exp: I.exp, save: I.save, infl: I.infl, ret: ffRet, goals }).hit; } catch (e) {}
  const L = [
    { nm: "Pemula", req: [] },
    { nm: "Pencatat", req: [["Streak 7 hari atau 14 hari tercatat", S.n >= 7 || A.size >= 14]] },
    { nm: "Penabung", req: [["Menabung ≥10% dari pemasukan", sr >= 0.1], ["Dana darurat ≥1× pengeluaran", ef >= 1]] },
    { nm: "Perencana", req: [["Punya rencana jangka panjang", goals.length > 0], ["Dana darurat ≥3×", ef >= 3], ["Tanpa utang berbunga tinggi", !pricey]] },
    { nm: "Investor", req: [["Investasi ≥20% dari aset", T.A > 0 && T.inv / T.A >= 0.2], ["Menabung ≥20%", sr >= 0.2]] },
    { nm: "Bebas Finansial", req: [["Aset investasi ≥25× pengeluaran setahun", ff === 0]] }];
  let lv = 0; for (let i = 1; i < L.length; i++) { if (L[i].req.every(r => r[1])) lv = i; else break; }
  return { lv, L };
}
function renderJourney() {
  const { lv, L } = levelInfo(), nx = L[lv + 1];
  $("jXp").textContent = "Level " + (lv + 1) + " dari " + L.length;
  $("lvl").innerHTML = `<div class="top"><div class="badge2">${lv + 1}</div><div><small>Level kamu</small><h3>${esc(L[lv].nm)}</h3></div></div><div class="steps">${L.map((_, i) => `<i class="${i <= lv ? "on" : ""}"></i>`).join("")}</div>` +
    (nx ? `<small>Menuju ${esc(nx.nm)}:</small><ul style="margin-top:6px">${nx.req.map(([t, ok]) => `<li class="${ok ? "ok" : ""}"><i>${ok ? "✓" : ""}</i>${esc(t)}</li>`).join("")}</ul>` : `<small>Level tertinggi. Kamu sudah bebas finansial!</small>`);
  // tantangan
  const items = CH.map(c => ({ c, st: chState[c.id], ev: chState[c.id] && chState[c.id].status === "on" ? c.ev(chState[c.id].start) : null }));
  $("chal").innerHTML = items.map(({ c, st, ev }) => {
    const on = st && st.status === "on", done = st && st.status === "done";
    const sub = on ? (ev.fail ? "Belum berhasil kali ini. Tidak apa-apa, coba lagi!" : ev.txt) : done ? "Selesai! " + c.win : c.desc;
    return `<div class="ch${done ? " done" : ""}"><div class="dot" style="background:${c.c}">${ico(c.ic)}</div><b>${esc(c.nm)}</b><button type="button" class="${on && !ev.fail ? "gh" : ""}" data-ch="${c.id}">${on ? (ev.fail ? "Ulangi" : "Berhenti") : done ? "Lagi" : "Ikut"}</button><span>${esc(sub)}</span>${on && !ev.fail ? `<div class="pg"><i style="width:${Math.max(4, ev.p * 100)}%"></i></div>` : ""}</div>`;
  }).join("");
  // pencapaian
  const got = msGot || [];
  $("msCnt").textContent = got.length + " / " + MS.length;
  $("msGrid").innerHTML = MS.map(m => { const ok = got.includes(m[0]); return `<div class="ms${ok ? "" : " off"}" style="--c1:${m[3][0]};--c2:${m[3][1]}" title="${esc(MS_TXT[m[0]] || m[1])}"><svg><use href="#i-${ok ? m[2] : "lock"}"/></svg>${esc(m[1])}</div>`; }).join("");
  $("wrapT").textContent = "Wrapped " + MON[new Date().getMonth()] + " · bagikan ke Story";
}
/* ---- tantangan ---- */
const daysSince = s => Math.floor((new Date(todayStr()) - new Date(s)) / 864e5);
const CH = [
  { id: "kopi7", nm: "7 hari tanpa beli kopi", desc: "Bikin kopi sendiri seminggu.", win: "Seminggu tanpa beli kopi.", ic: "coffee", c: "#c6a4ff",
    ev: s => { const bad = [...tx.values()].some(r => r.type === "out" && r.date >= s && (r.ts || 0) >= (chState.kopi7 && chState.kopi7.t || 0) && COFFEE.test(r.note || "")); const d = Math.min(7, daysSince(s)); return { fail: bad, p: d / 7, done: !bad && d >= 7, txt: `Hari ${Math.min(7, d + 1)} dari 7 · belum ada kopi tercatat` }; } },
  { id: "catat7", nm: "Catat 7 hari berturut-turut", desc: "Catat atau tekan “Tidak ada” tiap hari.", win: "7 hari penuh tercatat.", ic: "clip", c: "#ffd84d",
    ev: s => { const A = activeDays(); let n = 0; for (let d = s; d <= todayStr() && n < 7; d = addDays(d, 1)) { if (A.has(d)) n++; else if (d < todayStr()) return { fail: true, p: 0, txt: "" }; } return { fail: false, p: n / 7, done: n >= 7, txt: `${n} dari 7 hari tercatat` }; } },
  { id: "antar7", nm: "7 hari tanpa pesan antar", desc: "Tanpa GoFood/GrabFood/ShopeeFood seminggu.", win: "Seminggu tanpa ongkir.", ic: "transport", c: "#4fc1c6",
    ev: s => { const bad = [...tx.values()].some(r => r.type === "out" && r.date >= s && (r.ts || 0) >= (chState.antar7 && chState.antar7.t || 0) && DELIV.test(r.note || "")); const d = Math.min(7, daysSince(s)); return { fail: bad, p: d / 7, done: !bad && d >= 7, txt: `Hari ${Math.min(7, d + 1)} dari 7` }; } },
  { id: "weekend", nm: "Akhir pekan tanpa belanja", desc: "Sabtu & Minggu tanpa belanja/hiburan.", win: "Akhir pekan hemat!", ic: "belanja", c: "#ff9f7a",
    ev: s => { let sat = s; while (new Date(sat).getDay() !== 6) sat = addDays(sat, 1); const sun = addDays(sat, 1);
      const bad = [...tx.values()].some(r => r.type === "out" && r.date >= sat && r.date <= sun && ["belanja", "hiburan"].includes(r.cat)); const t = todayStr();
      return { fail: bad, p: t < sat ? 0.1 : t === sat ? 0.5 : 1, done: !bad && t > sun, txt: t < sat ? `Mulai Sabtu ${fmtDate(sat)}` : "Sedang berjalan, semangat!" }; } },
  { id: "makan15", nm: "Hemat makan 15% minggu ini", desc: "Bandingkan dengan 7 hari sebelumnya.", win: "Pengeluaran makan turun 15%.", ic: "makan", c: "#f7e463",
    ev: s => { const e = addDays(s, 6), d = daysSince(s), cur = sumOut(s, e, r => r.cat === "makan"), prev = sumOut(addDays(s, -7), addDays(s, -1), r => r.cat === "makan");
      if (!prev) return { fail: false, p: Math.min(1, d / 7), done: d >= 7, txt: "Belum ada data minggu lalu; catat makanmu" };
      const lim = prev * 0.85; return { fail: cur > lim, p: Math.min(1, d / 7), done: d >= 7 && cur <= lim, txt: `Terpakai ${rpS(cur)} dari batas ${rpS(lim)}` }; } },
  { id: "hemat3", nm: "3 hari tanpa jajan (2 minggu)", desc: "Tekan “Tidak ada” di kartu harian 3 kali.", win: "3 hari tanpa jajan.", ic: "shield", c: "#7be0a8",
    ev: s => { const n = checkins.filter(d => d >= s && d <= addDays(s, 13)).length, d = daysSince(s); return { fail: d > 13 && n < 3, p: n / 3, done: n >= 3, txt: `${n} dari 3 hari · sisa ${Math.max(0, 14 - d)} hari` }; } }];
$("chal").addEventListener("click", e => {
  const b = e.target.closest("button[data-ch]"); if (!b) return; const id = b.dataset.ch, st = chState[id];
  if (st && st.status === "on" && !CH.find(c => c.id === id).ev(st.start).fail) delete chState[id];
  else { chState[id] = { start: todayStr(), t: Date.now(), status: "on" }; affirm("Tantangan dimulai!", CH.find(c => c.id === id).nm + ". Kamu pasti bisa.", "y"); }
  DB.setMeta("ch", chState).catch(() => {}); render();
});
function evalChallenges() {
  let ch = false;
  for (const c of CH) { const st = chState[c.id]; if (!st || st.status !== "on") continue; const ev = c.ev(st.start);
    if (ev.done) { st.status = "done"; st.end = todayStr(); ch = true; celebrate({ k: "Tantangan selesai", t: c.nm, p: c.win + " Kamu membuktikan bisa!", ic: "medal" }); } }
  if (ch) { DB.setMeta("ch", chState).catch(() => {}); checkMilestones(); }
}

/* ---- rapor mingguan ---- */
function weekData() {
  const t = todayStr(), ws = weekStart(t), span = Math.round((new Date(t) - new Date(ws)) / 864e5), lws = addDays(ws, -7), lwe = addDays(lws, span);
  const cur = sumOut(ws, t), prev = sumOut(lws, lwe), A = activeDays(); let act = 0; for (let d = ws; d <= t; d = addDays(d, 1)) if (A.has(d)) act++;
  const ns = checkins.filter(d => d >= ws && d <= t).length, cats = {};
  for (const r of tx.values()) if (r.type === "out" && r.date >= ws && r.date <= t) cats[r.cat] = (cats[r.cat] || 0) + r.amount;
  const top = Object.entries(cats).sort((a, b) => b[1] - a[1])[0];
  return { ws, t, span: span + 1, cur, prev, chg: prev ? (cur - prev) / prev * 100 : null, act, ns, top: top ? { k: top[0], p: top[1] / (cur || 1) * 100 } : null };
}
function renderWeek() {
  const W = weekData(), S = streakInfo();
  $("weekRange").textContent = fmtDate(W.ws).replace(/ \d{4}$/, "") + " – " + fmtDate(W.t).replace(/ \d{4}$/, "");
  let msg;
  if (W.chg == null) msg = W.cur ? "Minggu pertama tercatat. Minggu depan kamu bisa membandingkan hasilnya." : "Belum ada pengeluaran minggu ini. Catat untuk melihat rapormu.";
  else if (W.chg <= -5) msg = `Lebih hemat ${Math.round(-W.chg)}% dari periode yang sama minggu lalu. Mantap, pertahankan!`;
  else if (W.chg < 5) msg = "Stabil dibanding minggu lalu. Konsistensi itu bagus!";
  else msg = `Naik ${Math.round(W.chg)}% dari minggu lalu${W.top ? `, terbanyak di ${(CMAP[W.top.k] || {}).nm}` : ""}. Langkah kecil: tetapkan batas harian untuk pos itu.`;
  $("week").innerHTML = `<div class="wl"><div><small>Hari tercatat</small><b>${W.act}/${W.span}</b></div><div><small>Streak</small><b>${S.n} hari</b></div><div><small>vs minggu lalu</small><b>${W.chg == null ? "–" : (W.chg <= 0 ? "▼" : "▲") + Math.abs(Math.round(W.chg)) + "%"}</b></div></div><p>${esc(msg)}</p><button type="button" id="weekShare"><svg><use href="#i-share"/></svg>Bagikan rapor ke Story</button>`;
  $("weekShare").onclick = () => shareCard("week");
}

/* ---- kartu untuk dibagikan (tanpa nominal rupiah) ---- */
async function shareCard(kind, extra) {
  const W = 1080, H = 1920, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const g = cv.getContext("2d");
  const grad = g.createLinearGradient(0, 0, W, H); grad.addColorStop(0, "#3a2bb8"); grad.addColorStop(.55, "#1b4fd8"); grad.addColorStop(1, "#0e8a7e"); g.fillStyle = grad; g.fillRect(0, 0, W, H);
  g.fillStyle = "#ffffff14"; g.beginPath(); g.arc(W - 80, 260, 360, 0, 7); g.fill(); g.beginPath(); g.arc(120, H - 220, 300, 0, 7); g.fill();
  const F = (w, s) => `${w} ${s}px -apple-system, "SF Pro Display", "Segoe UI", Roboto, sans-serif`;
  const S = streakInfo(), { lv, L } = levelInfo(), G = ageCompare(), inc = avgMonthly("i"), exp = avgMonthly("o");
  g.fillStyle = "#fff"; g.textAlign = "left";
  g.font = F(800, 46); g.fillText("Keuanganku", 90, 150);
  let title, sub, stats = [];
  if (kind === "week") { const Wd = weekData(); title = "Rapor Mingguan"; sub = fmtDate(Wd.ws) + " – " + fmtDate(Wd.t);
    stats = [["Hari tercatat", Wd.act + "/" + Wd.span], ["Streak", S.n + " hari"], ["vs minggu lalu", Wd.chg == null ? "–" : (Wd.chg <= 0 ? "Hemat " : "Naik ") + Math.abs(Math.round(Wd.chg)) + "%"], ["Hari tanpa jajan", Wd.ns + " hari"]]; }
  else if (kind === "month") { const mo = MON[new Date().getMonth()]; title = "Wrapped " + mo; sub = "Perjalanan keuanganku bulan ini";
    const sr = inc > 0 ? Math.round((inc - exp) / inc * 100) : null; stats = [["Level", L[lv].nm], ["Streak", S.n + " hari"], ["Rasio menabung", sr == null ? "–" : sr + "%"], ["Pencapaian", (msGot || []).length + " lencana"]];
    if (G && G.net > 0 && G.w.p >= 50) stats.splice(1, 0, ["Aset vs seusiaku", topTxt(G.w.p)]); stats = stats.slice(0, 4); }
  else { title = extra.t; sub = extra.k || "Pencapaian baru"; stats = [["Level", L[lv].nm], ["Streak", S.n + " hari"]]; }
  g.font = F(700, 38); g.globalAlpha = .85; g.fillText(sub, 90, 330); g.globalAlpha = 1;
  g.font = F(800, title.length > 16 ? 96 : 120); const words = title.split(" "); let line = "", y = 470;
  for (const w of words) { if (g.measureText(line + w).width > W - 180) { g.fillText(line.trim(), 90, y); y += 120; line = ""; } line += w + " "; } g.fillText(line.trim(), 90, y);
  y += 120;
  for (const [k, v] of stats) { const bh = 190; if (y + bh > H - 250) break; g.fillStyle = "#ffffff1f"; g.beginPath(); g.roundRect ? g.roundRect(90, y, W - 180, bh, 40) : g.rect(90, y, W - 180, bh); g.fill(); g.fillStyle = "#fff";
    g.font = F(600, 36); g.globalAlpha = .85; g.fillText(k, 140, y + 70); g.globalAlpha = 1; g.font = F(800, 70); g.fillText(v, 140, y + 150); y += bh + 30; }
  const ci = await celiImg(kind === "week" ? "happy" : "cheer"); if (ci) g.drawImage(ci, W - 70 - 230, H - 90 - 214, 230, 214);
  g.font = F(700, 40); g.fillStyle = "#ffe27a"; g.fillText(kind === "ms" ? "Langkah kecil, konsisten." : "Sadar uang, tenang masa depan.", 90, H - 170);
  g.font = F(500, 32); g.fillStyle = "#ffffffb0"; g.fillText("Dicatat dengan Keuanganku", 90, H - 110);
  const blob = await new Promise(r => cv.toBlob(r, "image/png"));
  if (blob) { const ok = await shareFile("keuanganku-" + kind + ".png", blob); if (ok) toast("Kartu siap dibagikan. Tidak ada nominal rupiah di dalamnya."); }
}
$("wrapGo").onclick = () => shareCard("month");

/* ---- zakat & sedekah ---- */
function renderZakat() {
  const el = $("zk");
  if (!islami) { el.innerHTML = `<b>Kalkulator zakat maal & catatan sedekah</b><p>Hitung otomatis dari aset yang sudah kamu catat, dengan nisab mengikuti harga emas terbaru.</p><button type="button" data-z="on">Aktifkan</button>`; return; }
  const gold = (MK && MK.gold) || MK_DEFAULT.gold, nisab = 85 * gold.value;
  let harta = Math.max(0, totals().kas), utang = 0;
  for (const a of assets.values()) { if (a.kind === "utang") { if (a.type !== "cicilan") utang += a.value; else utang += a.monthly || 0; } else if (["bank", "ewallet", "emas", "invest", "piutang"].includes(a.type)) harta += a.value; }
  const bersih = harta - utang, wajib = bersih >= nisab, zakat = wajib ? bersih * 0.025 : 0;
  const y = String(new Date().getFullYear()); let sed = 0, sedM = 0; const mo = todayStr().slice(0, 7);
  for (const r of tx.values()) if (r.type === "out" && r.cat === "sedekah" && r.date) { if (r.date.startsWith(y)) sed += r.amount; if (r.date.startsWith(mo)) sedM += r.amount; }
  el.innerHTML = `<div class="row"><span>Harta kena zakat</span><b>${esc(rp(harta))}</b></div><div class="row"><span>Utang jatuh tempo</span><b>−${esc(rp(utang))}</b></div><div class="row"><span>Nisab (85 g emas)</span><b>${esc(rp(nisab))}</b></div>
    <div class="big">${wajib ? "Zakat maal ±" + esc(rp(zakat)) : "Belum mencapai nisab"}</div>
    <p>${wajib ? "2,5% dari harta bersih, bila sudah mencapai nisab selama 1 tahun hijriah (haul)." : `Kurang ${esc(rpS(nisab - bersih))} lagi. Tetap semangat bersedekah.`} Harga emas ${esc(rp(gold.value))}/g per ${esc(fmtDate(gold.date))}. Untuk kepastian, konsultasikan dengan amil atau ustadz.</p>
    <div class="row" style="margin-top:8px;border-top:1px solid #ffffff12;padding-top:10px"><span>Sedekah bulan ini</span><b style="color:var(--in)">${esc(rp(sedM))}</b></div><div class="row"><span>Sedekah tahun ${y}</span><b style="color:var(--in)">${esc(rp(sed))}</b></div>
    ${sed ? `<p>Semoga menjadi berkah dan melapangkan rezekimu.</p>` : ""}
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="on" data-z="add">Catat zakat / sedekah</button><button type="button" data-z="off">Sembunyikan</button></div>`;
}
$("zk").addEventListener("click", e => {
  const b = e.target.closest("button[data-z]"); if (!b) return; const z = b.dataset.z;
  if (z === "on" || z === "off") { islami = z === "on"; DB.setMeta("islami", islami).catch(() => {}); renderZakat(); return; }
  openSheet(); setTimeout(() => { tcat = "sedekah"; setType("out"); }, 0);
});
/* ================= galeri bukti & penyimpanan foto ================= */
let photoKeep = "12", galF = "all", galUrls = new Map(), galObs = null, viewRec = null;
const EST = 200 * 1024; // perkiraan ukuran foto lama (sebelum ukuran dicatat)
function photoRecs() {
  const seen = new Set(), out = [];
  for (const r of [...tx.values()].filter(r => r.photo).sort((a, b) => (b.date || "").localeCompare(a.date || "") || (b.ts || 0) - (a.ts || 0))) {
    const key = r.photoId || r.id; if (seen.has(key)) continue; seen.add(key); out.push(r);
  }
  return out;
}
const sharedCount = r => r.photoId ? [...tx.values()].filter(x => x.photoId === r.photoId).length : 1;
function usageTxt() { const P = photoRecs(); const b = P.reduce((a, r) => a + (r.psz || EST), 0); return { n: P.length, b, txt: P.length + " foto · ±" + (b >= 1048576 ? (b / 1048576).toFixed(1).replace(".", ",") + " MB" : Math.round(b / 1024) + " KB") }; }
function renderGalBtn() { const U = usageTxt(); $("galT").textContent = U.n ? "Galeri bukti · " + U.n : "Galeri bukti"; }
function openGal() { $("affirm").hidden = true; galF = "all"; $("pQ").value = ""; $("pFrom").value = ""; $("pTo").value = ""; renderGal(); $("ovP").classList.add("on"); }
function closeGal() { $("ovP").classList.remove("on"); if (galObs) galObs.disconnect(); for (const u of galUrls.values()) URL.revokeObjectURL(u); galUrls.clear(); }
function renderGal() {
  const U = usageTxt(), oldN = photoRecs().filter(r => r.date < addDays(todayStr(), -365) && !r.keep).length;
  $("pUse").textContent = `${U.txt} tersimpan` + (photoKeep === "none" ? " · foto baru tidak disimpan" : photoKeep === "12" ? " · foto >12 bulan dibersihkan (kecuali ☆)" : "");
  for (const b of $("pKeep").children) b.classList.toggle("on", b.dataset.k === photoKeep);
  $("pClean").hidden = !oldN; $("pClean").textContent = `Bersihkan ${oldN} foto lebih dari 12 bulan`;
  const all = photoRecs(), pf = $("pFrom").value, pt = $("pTo").value;
  $("pChips").innerHTML = [["all", "Semua"], ["star", "☆ Penting"], ["7", "7 hari"], ["30", "30 hari"]].map(([k, l]) => `<button type="button" data-f="${k}" class="${galF === k ? "on" : ""}">${esc(l)}</button>`).join("");
  const q = $("pQ").value.trim().toLowerCase(), qd = q.replace(/\D/g, "");
  const list = all.filter(r => (galF !== "star" || r.keep) && (!pf || r.date >= pf) && (!pt || r.date <= pt) &&
    (!q || (r.note || "").toLowerCase().includes(q) || ((CMAP[r.cat] || {}).nm || "").toLowerCase().includes(q) || (qd.length >= 3 && String(r.amount).includes(qd)) || fmtDate(r.date).toLowerCase().includes(q)));
  if (galObs) galObs.disconnect();
  galObs = "IntersectionObserver" in window ? new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { galObs.unobserve(e.target); loadThumb(e.target); } }, { root: $("ovP").querySelector(".sheet"), rootMargin: "200px" }) : null;
  let html = "", lastM = ""; 
  for (const r of list) { const m = (r.date || "").slice(0, 7); if (m !== lastM) { html += `<div class="pMon">${esc(MON[+m.slice(5) - 1] + " " + m.slice(0, 4))}</div>`; lastM = m; }
    const n = sharedCount(r);
    html += `<button type="button" class="pTile" data-id="${esc(r.id)}"><img alt="${esc(r.note || "Bukti")}">${r.keep ? '<span class="st">★</span>' : ""}${n > 1 ? `<span class="mt">${n} transaksi</span>` : ""}<span class="cap"><b>${r.type === "in" ? "+" : "−"}${esc(rpS(r.amount))}</b>${esc((r.note || (CMAP[r.cat] || {}).nm || "").slice(0, 22))} · ${esc(fmtDate(r.date).replace(/ \d{4}$/, ""))}</span></button>`; }
  $("pGrid").innerHTML = html || `<div class="empty" style="grid-column:1/-1">${all.length ? "Tidak ada yang cocok." : "Belum ada foto bukti. Pindai struk atau screenshot transfer saat mencatat."}</div>`;
  for (const t of $("pGrid").querySelectorAll(".pTile")) galObs ? galObs.observe(t) : loadThumb(t);
}
async function loadThumb(el) {
  const r = tx.get(el.dataset.id); if (!r) return; let u = galUrls.get(r.id);
  if (!u) { try { const b = await DB.getPhoto(r); if (!b) { el.style.animation = "none"; return; } u = URL.createObjectURL(b); galUrls.set(r.id, u); } catch (e) { return; } }
  const img = el.querySelector("img"); img.onload = () => { img.classList.add("ok"); el.style.animation = "none"; }; img.src = u;
}
function showViewer(r) {
  $("affirm").hidden = true; viewRec = r; $("viewImg").src = galUrls.get(r.id) || ""; $("vBar").hidden = false;
  $("vCap").textContent = `${r.note || (CMAP[r.cat] || {}).nm} · ${r.type === "in" ? "+" : "−"}${rp(r.amount)} · ${fmtDate(r.date)}`;
  $("vStar").classList.toggle("on", !!r.keep); $("vStar").textContent = r.keep ? "★ Penting" : "☆ Tandai penting";
  $("viewer").classList.add("on");
}
async function setKeep(r, v) { const n = Object.assign({}, r, { keep: v || undefined }); if (!v) delete n.keep; await put(n); for (const x of tx.values()) if (r.photoId && x.photoId === r.photoId && x.id !== r.id) { const y = Object.assign({}, x); if (v) y.keep = true; else delete y.keep; await put(y); } return n; }
$("galBtn").onclick = () => { $("ovSec").classList.remove("on"); openGal(); };
$("pX").onclick = closeGal;
$("ovP").addEventListener("click", e => { if (e.target === $("ovP")) closeGal(); });
$("pQ").addEventListener("input", () => renderGal());
$("pChips").addEventListener("click", e => { const b = e.target.closest("button[data-f]"); if (!b) return; galF = b.dataset.f;
  if (galF === "7" || galF === "30") { $("pFrom").value = addDays(todayStr(), -(+galF - 1)); $("pTo").value = todayStr(); } else { $("pFrom").value = ""; $("pTo").value = ""; } renderGal(); });
$("pFrom").addEventListener("change", () => { galF = "all"; renderGal(); }); $("pTo").addEventListener("change", () => { galF = "all"; renderGal(); });
$("pGrid").addEventListener("click", e => { const b = e.target.closest(".pTile"); if (!b) return; const r = tx.get(b.dataset.id); if (r && galUrls.get(r.id)) showViewer(r); });
$("vStar").onclick = async () => { if (!viewRec) return; viewRec = await setKeep(viewRec, !viewRec.keep); $("vStar").classList.toggle("on", !!viewRec.keep); $("vStar").textContent = viewRec.keep ? "★ Penting" : "☆ Tandai penting"; renderGal(); toast(viewRec.keep ? "Ditandai penting: tidak ikut dibersihkan" : "Tanda penting dilepas"); };
$("vOpen").onclick = () => { if (!viewRec) return; const id = viewRec.id; $("viewer").classList.remove("on"); $("vBar").hidden = true; closeGal(); openSheet(id); };
$("pKeep").addEventListener("click", e => { const b = e.target.closest("button[data-k]"); if (!b) return; photoKeep = b.dataset.k; DB.setMeta("photoKeep", photoKeep).catch(() => {}); renderGal();
  toast(photoKeep === "none" ? "Foto baru hanya dipakai untuk membaca, tidak disimpan" : photoKeep === "12" ? "Foto lebih dari 12 bulan akan ditawarkan untuk dibersihkan" : "Semua foto disimpan selamanya"); });
async function cleanOld(silentAsk) {
  const cut = addDays(todayStr(), -365), old = [...tx.values()].filter(r => r.photo && r.date < cut && !r.keep);
  if (!old.length) return 0;
  const ok = await ask(silentAsk ? "Bersihkan foto bukti lama?" : "Hapus foto lebih dari 12 bulan?", `${old.length} foto bukti berusia lebih dari 12 bulan (±${(b => b >= 1048576 ? (b / 1048576).toFixed(1).replace(".", ",") + " MB" : Math.max(1, Math.round(b / 1024)) + " KB")(old.reduce((a, r) => a + (r.psz || EST), 0))}). Catatan transaksinya tetap ada; hanya fotonya yang dihapus permanen. Foto bertanda ☆ Penting tidak ikut.`, old.slice(0, 3), "Hapus fotonya sekarang?");
  DB.setMeta("cleanAsk", todayStr().slice(0, 7)).catch(() => {});
  if (!ok) return 0;
  const ids = new Set(old.map(r => r.id)), delPid = new Set();
  for (const r of old) { if (r.photoId && [...tx.values()].some(x => x.photoId === r.photoId && !ids.has(x.id))) continue; if (r.photoId) { if (delPid.has(r.photoId)) continue; delPid.add(r.photoId); } try { await DB.delPhoto(r); } catch (e) {} }
  for (const r of old) { const n = Object.assign({}, r, { photo: false }); delete n.photoId; delete n.psz; tx.set(n.id, n); try { await DB.put(n); } catch (e) {} }
  render(); toast(old.length + " foto lama dibersihkan"); return old.length;
}
$("pClean").onclick = async () => { await cleanOld(false); renderGal(); };
async function maybeAutoClean() {
  if (photoKeep !== "12") return; let last = null; try { last = await DB.getMeta("cleanAsk"); } catch (e) {}
  if (last === todayStr().slice(0, 7)) return; setTimeout(() => cleanOld(true), 2500);
}
// tombol penting di formulir
$("attStar").onclick = () => { const on = $("attStar").getAttribute("aria-pressed") !== "true"; $("attStar").setAttribute("aria-pressed", on); $("attStar").textContent = on ? "★" : "☆"; };
/* ================= privasi & keamanan ================= */
const enc8 = new TextEncoder(), dec8 = new TextDecoder();
function b64(u8) { let s = ""; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
function unb64(s) { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
async function pbkdf(pass, salt, iter, usage) {
  const base = await crypto.subtle.importKey("raw", enc8.encode(pass), "PBKDF2", false, usage ? ["deriveKey"] : ["deriveBits"]);
  if (usage) return crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: iter, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, usage);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: iter, hash: "SHA-256" }, base, 256));
}
const redact = s => String(s || "").replace(/(\+?\d[\d\s.\-]{6,}\d)/g, "•••").replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "•••");

/* ---- mode privasi ---- */
function setPriv(on) { PRIV = !!on; try { localStorage.setItem("kPriv", PRIV ? "1" : "0"); } catch (e) {} $("privBtn").setAttribute("aria-pressed", PRIV);
  $("privIc").innerHTML = PRIV ? '<path d="M3 3l18 18"/><path d="M10.6 5.1A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6C3.9 8.4 2 12 2 12s3.6 7 10 7a9.8 9.8 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>' : '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>';
  render(); }
$("privBtn").onclick = () => { setPriv(!PRIV); toast(PRIV ? "Mode privasi aktif: nominal disembunyikan" : "Nominal ditampilkan lagi"); };

/* ---- PIN ---- */
let pinRec = null, autoLock = 5, pinBuf = "", hiddenAt = 0, lastAct = Date.now();
try { autoLock = +(localStorage.getItem("kLockMin") || 5); } catch (e) {}
function pinDraw() { $("pinDots").innerHTML = Array.from({ length: 6 }, (_, i) => `<i class="${i < pinBuf.length ? "on" : ""}"></i>`).join(""); }
const padKeys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"];
$("pad").innerHTML = padKeys.map(k => `<button type="button" class="${k === "" || k === "⌫" ? "e" : ""}" data-k="${k}" aria-label="${k === "⌫" ? "Hapus" : k}">${k}</button>`).join("");
function shake() { pinDraw(); $("pinDots").classList.remove("shake"); void $("pinDots").offsetWidth; $("pinDots").classList.add("shake"); }
$("pad").addEventListener("click", e => { const b = e.target.closest("button[data-k]"); if (!b) return; const k = b.dataset.k; if (!k) return;
  if (k === "⌫") pinBuf = pinBuf.slice(0, -1); else if (pinBuf.length < 6) pinBuf += k; pinDraw(); if (pinBuf.length === 6) pinGo(); });
function pinGo() { const v = pinBuf; pinBuf = ""; setTimeout(() => { pinDraw(); if (vpin.mode) vaultPinEntered(v); }, 140); }
document.addEventListener("keydown", e => { if ($("lock").hidden || $("pad").hidden) return; if (/^\d$/.test(e.key) && pinBuf.length < 6) { pinBuf += e.key; pinDraw(); if (pinBuf.length === 6) pinGo(); } else if (e.key === "Backspace") { pinBuf = pinBuf.slice(0, -1); pinDraw(); } });
for (const ev of ["pointerdown", "keydown", "scroll"]) addEventListener(ev, () => { lastAct = Date.now(); }, { passive: true });
document.addEventListener("visibilitychange", () => { if (document.hidden) hiddenAt = Date.now(); });

/* ---- lembar privasi ---- */
function renderSec() {}
$("secBtn").onclick = () => { $("ovSec").classList.add("on"); renderSec(); renderAbout(); };
$("secX").onclick = () => $("ovSec").classList.remove("on");
$("ovSec").addEventListener("click", e => {
  if (e.target === $("ovSec")) { $("ovSec").classList.remove("on"); return; }
  const b = e.target.closest("button[data-s]"); if (!b) return; const s = b.dataset.s;
  if (s === "priv") { setPriv(!PRIV); renderSec(); }
  else if (s === "bak") { $("ovSec").classList.remove("on"); $("bak").click(); }
});
/* ---- backup terenkripsi ---- */
async function encBackup(obj, pass) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), key = await pbkdf(pass, salt, 250000, ["encrypt"]);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, enc8.encode(JSON.stringify(obj))));
  return { app: "keuanganku", enc: "AES-256-GCM", kdf: "PBKDF2-SHA256", iter: 250000, salt: b64(salt), iv: b64(iv), data: b64(ct) };
}
async function decBackup(w, pass) { const key = await pbkdf(pass, unb64(w.salt), w.iter || 250000, ["decrypt"]); const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(w.iv) }, key, unb64(w.data)); return JSON.parse(dec8.decode(pt)); }
let pwRes = null;
function askPw(o) { o = o || {}; $("pwT").textContent = o.t || "Backup terenkripsi"; $("pwP").textContent = o.p || "Masukkan kata sandi yang dipakai saat membuat backup ini."; $("pwIn").type = o.type || "password"; $("pwIn").inputMode = o.mode || ""; $("pwOk").textContent = o.ok || "Buka"; $("pwIn").value = ""; $("pwErr").textContent = ""; $("ovPw").classList.add("on"); setTimeout(() => $("pwIn").focus(), 60); return new Promise(r => { pwRes = r; }); }
$("pwF").addEventListener("submit", e => { e.preventDefault(); const v = $("pwIn").value; if (!v) return; $("ovPw").classList.remove("on"); if (pwRes) { const r = pwRes; pwRes = null; r(v); } });
$("pwNo").onclick = () => { $("ovPw").classList.remove("on"); if (pwRes) { const r = pwRes; pwRes = null; r(null); } };
$("bakEnc").onchange = () => { $("bakPw").hidden = !$("bakEnc").checked; };
/* ================= Brankas v2: semua data terenkripsi di perangkat ================= */
const VAULT_DB = "keuanganku-brankas", VAULT_ITER = 600000, PIN_ITER = 500000, REC_ITER = 100000;
const B32 = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const genRecCode = () => { const r = crypto.getRandomValues(new Uint8Array(20)); let s = ""; for (const x of r) s += B32[x & 31]; return s.match(/.{4}/g).join("-"); };
const normRec = s => String(s || "").toUpperCase().replace(/[^0-9A-Z]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1");
const SYNCK = ["budget", "kasAwal", "profile", "goals", "ffRet", "checkins", "ms", "ch", "recur", "islami", "debtsPaid", "photoKeep", "theme"];
const VAULT = (() => {
  let dbp = null, aesK = null, macK = null, hdr = null;
  const open = () => dbp || (dbp = new Promise((res, rej) => {
    const r = indexedDB.open(VAULT_DB, 2);
    r.onupgradeneeded = () => { const d = r.result; for (const n of ["tx", "photos", "meta", "assets", "hdr", "inbox"]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  }));
  const run = async (store, mode, fn) => { const d = await open(); return new Promise((res, rej) => { const t = d.transaction(store, mode), s = t.objectStore(store); const q = fn(s); let out; if (q && "onsuccess" in q) q.onsuccess = () => { out = q.result; }; t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); }); };
  const kek = async (secret, salt, iter) => { const base = await crypto.subtle.importKey("raw", enc8.encode(secret), "PBKDF2", false, ["deriveKey"]); return crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: iter, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]); };
  const wrap = async (raw, secret, iter) => { const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)); return { salt, iter, iv, c: new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await kek(secret, salt, iter), raw)) }; };
  const unwrap = async (w, secret) => new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: w.iv }, await kek(secret, w.salt, w.iter), w.c));
  const useRaw = async raw => { aesK = await crypto.subtle.importKey("raw", raw.slice(0, 32), "AES-GCM", false, ["encrypt", "decrypt"]); macK = await crypto.subtle.importKey("raw", raw.slice(32, 64), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]); };
  const seal = async (bytes, k = aesK) => { const iv = crypto.getRandomValues(new Uint8Array(12)); return { iv, c: new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, k, bytes)) }; };
  const open1 = async (o, k = aesK) => new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: o.iv }, k, o.c));
  const sealJ = async (v, k) => seal(enc8.encode(JSON.stringify(v)), k), openJ = async (o, k) => JSON.parse(dec8.decode(await open1(o, k)));
  const skey = async (kind, id, m = macK) => { const h = new Uint8Array(await crypto.subtle.sign("HMAC", m, enc8.encode(kind + ":" + id))); return b64(h.slice(0, 18)).replace(/[+/=]/g, c => ({ "+": "-", "/": "_", "=": "" }[c])); };
  const allOf = store => run(store, "readonly", s => s.getAll());
  const saveHdr = h => { hdr = h; return run("hdr", "readwrite", s => s.put(h, "v")); };
  const verify = async () => { try { return (await openJ(hdr.check)).ok === "keuanganku"; } catch (e) { return false; } };
  // kunci lama (v1, langsung dari kata sandi) -> hanya untuk migrasi
  async function v1keys(pass, h) { const base = await crypto.subtle.importKey("raw", enc8.encode(pass), "PBKDF2", false, ["deriveBits"]); const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", salt: h.salt, iterations: h.iter, hash: "SHA-256" }, base, 512));
    return [await crypto.subtle.importKey("raw", bits.slice(0, 32), "AES-GCM", false, ["encrypt", "decrypt"]), await crypto.subtle.importKey("raw", bits.slice(32), { name: "HMAC", hash: "SHA-256" }, false, ["sign"])]; }
  const api = {
    cloud: false, vault: true,
    header: async () => hdr || (hdr = await run("hdr", "readonly", s => s.get("v"))),
    unlocked: () => !!aesK,
    hasPin: () => !!(hdr && hdr.pin),
    // buat brankas baru; mengembalikan kode pemulihan (ditampilkan sekali)
    async create(pass) {
      const raw = crypto.getRandomValues(new Uint8Array(64)); await useRaw(raw);
      const code = genRecCode();
      const h = { v: 2, wPass: await wrap(raw, pass, VAULT_ITER), wRec: await wrap(raw, normRec(code), REC_ITER), check: await sealJ({ ok: "keuanganku" }), at: Date.now(), hat: Date.now() };
      await saveHdr(h); api._setup = raw; return code;
    },
    async unlock(pass) {
      const h = await api.header(); if (!h) throw new Error("novault");
      if (h.v === 1) return api._migrateV1(pass, h);
      let raw; try { raw = await unwrap(h.wPass, pass); } catch (e) { return false; }
      await useRaw(raw); raw.fill(0); return await verify();
    },
    async unlockPin(pin) {
      const h = await api.header(); if (!h || !h.pin) return "nopin";
      let raw; try { raw = await unwrap(h.pin, pin); } catch (e) {
        h.pinFails = (h.pinFails || 0) + 1; if (h.pinFails >= 5) { delete h.pin; delete h.pinFails; } await saveHdr(h); return h.pin ? "wrong" : "disabled"; }
      await useRaw(raw); raw.fill(0); if (h.pinFails) { h.pinFails = 0; await saveHdr(h); } return (await verify()) ? "ok" : "wrong";
    },
    async unlockRec(code) {
      const h = await api.header(); if (!h || !h.wRec) return false;
      let raw; try { raw = await unwrap(h.wRec, normRec(code)); } catch (e) { return false; }
      await useRaw(raw); api._setup = raw; return await verify();
    },
    // set kata sandi baru dengan kunci yang sedang dipegang (setelah pemulihan atau saat onboarding)
    async setPassFromSetup(pass) { const h = await api.header(); h.wPass = await wrap(api._setup, pass, VAULT_ITER); h.hat = Date.now(); delete h.pin; await saveHdr(h); api.onChange && api.onChange(); },
    async setPinFromSetup(pin) { const h = await api.header(); h.pin = await wrap(api._setup, pin, PIN_ITER); h.pinFails = 0; await saveHdr(h); },
    endSetup() { if (api._setup) { api._setup.fill(0); api._setup = null; } },
    async withPass(pass, fn) { const h = await api.header(); let raw; try { raw = await unwrap(h.wPass, pass); } catch (e) { return false; } try { return await fn(raw, h); } finally { raw.fill(0); } },
    changePass: (oldP, newP) => api.withPass(oldP, async (raw, h) => { h.wPass = await wrap(raw, newP, VAULT_ITER); h.hat = Date.now(); await saveHdr(h); api.onChange && api.onChange(); return true; }),
    setPin: (pass, pin) => api.withPass(pass, async (raw, h) => { h.pin = await wrap(raw, pin, PIN_ITER); h.pinFails = 0; await saveHdr(h); return true; }),
    removePin: async () => { const h = await api.header(); delete h.pin; delete h.pinFails; await saveHdr(h); },
    newRecovery: pass => api.withPass(pass, async (raw, h) => { const code = genRecCode(); h.wRec = await wrap(raw, normRec(code), REC_ITER); h.hat = Date.now(); await saveHdr(h); api.onChange && api.onChange(); return code; }),
    async _migrateV1(pass, h) {
      const [oa, om] = await v1keys(pass, h); try { const ok = await openJ(h.check, oa); if (ok.ok !== "keuanganku") return false; } catch (e) { return false; }
      const dump = {}; for (const st of ["tx", "assets", "meta", "photos"]) dump[st] = await allOf(st);
      const raw = crypto.getRandomValues(new Uint8Array(64)); await useRaw(raw);
      const re = {};
      for (const st of ["tx", "assets", "meta"]) { re[st] = []; for (const o of dump[st]) { const v = await openJ(o, oa); const id = st === "meta" ? (v && v.k) : v.id; if (id == null) continue; re[st].push([await skey(st, id), await sealJ(v)]); } }
      re.photos = []; for (const o of dump.photos) { const pt = await open1(o, oa); const id = o.kc ? await openJ(o.kc, oa) : o.k; re.photos.push([await skey("photos", id), Object.assign(await seal(pt), { kc: await sealJ(id) })]); }
      const code = genRecCode();
      const nh = { v: 2, wPass: await wrap(raw, pass, VAULT_ITER), wRec: await wrap(raw, normRec(code), REC_ITER), check: await sealJ({ ok: "keuanganku" }), at: Date.now() };
      const d = await open();
      await new Promise((res, rej) => { const t = d.transaction(["tx", "assets", "meta", "photos", "hdr"], "readwrite"); for (const st of ["tx", "assets", "meta", "photos"]) { const s = t.objectStore(st); s.clear(); for (const [k, v] of re[st]) s.put(v, k); } t.objectStore("hdr").put(nh, "v"); t.oncomplete = res; t.onerror = () => rej(t.error); });
      hdr = nh; raw.fill(0); api._newCode = code; return true;
    },
    async ensureInbox() {
      const h = await api.header(); if (h.inboxPub && (await api.getMeta("inboxPriv"))) return;
      const kp = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveKey"]);
      await api.setMeta("inboxPriv", await crypto.subtle.exportKey("jwk", kp.privateKey));
      h.inboxPub = b64(new Uint8Array(await crypto.subtle.exportKey("raw", kp.publicKey))); await saveHdr(h);
    },
    inboxPut: o => run("inbox", "readwrite", s => s.put(o, b64(crypto.getRandomValues(new Uint8Array(12))))),
    async inboxDrain() {
      const jwk = await api.getMeta("inboxPriv"); if (!jwk) return [];
      const priv = await crypto.subtle.importKey("jwk", jwk, { name: "ECDH", namedCurve: "P-256" }, false, ["deriveKey"]);
      const d = await open(); const items = await new Promise((res, rej) => { const t = d.transaction("inbox", "readonly"), s = t.objectStore("inbox"); const k = s.getAllKeys(), v = s.getAll(); t.oncomplete = () => res(k.result.map((key, i) => [key, v.result[i]])); t.onerror = () => rej(t.error); });
      const out = [], done = [];
      for (const [key, o] of items) { try { const pub = await crypto.subtle.importKey("raw", o.e, { name: "ECDH", namedCurve: "P-256" }, false, []); const k = await crypto.subtle.deriveKey({ name: "ECDH", public: pub }, priv, { name: "AES-GCM", length: 256 }, false, ["decrypt"]); out.push(JSON.parse(dec8.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: o.iv }, k, o.c)))); done.push(key); } catch (e) {} }
      if (done.length) await run("inbox", "readwrite", s => { for (const k of done) s.delete(k); });
      return out;
    },
    sealBackup: v => sealJ(v),
    /* ---- sinkron: cap waktu perubahan & penanda hapus ---- */
    onChange: null, _stp: null,
    async _st() { if (!api._stp) { const mt = await api.getMeta("_mt"), del = await api.getMeta("_del"); api._stp = { mt: mt || {}, del: Object.assign({ tx: {}, assets: {} }, del || {}) }; } return api._stp; },
    async _tomb(kind, id) { const st = await api._st(); st.del[kind][id] = Date.now(); await api.setMeta("_del", st.del, true); },
    sealBox: v => sealJ(v), openBox: o => openJ(o),
    // brankas baru dari file (Drive/backup) dengan kunci yang sama
    async createFrom(f, secret) {
      let raw = null, rec = false; try { raw = await unwrap(f.wPass, secret); } catch (e) { try { raw = await unwrap(f.wRec, normRec(secret)); rec = true; } catch (e2) { return null; } }
      await useRaw(raw); const h = { v: 2, wPass: f.wPass, wRec: f.wRec, check: await sealJ({ ok: "keuanganku" }), at: Date.now(), hat: f.hat || Date.now() };
      await saveHdr(h); api._setup = raw; api._stp = null; return { rec };
    },
    // pakai kunci brankas di Drive untuk data di HP ini (enkripsi ulang semuanya)
    async adopt(f, secret) {
      let raw = null, rec = false; try { raw = await unwrap(f.wPass, secret); } catch (e) { try { raw = await unwrap(f.wRec, normRec(secret)); rec = true; } catch (e2) { return null; } }
      const plain = {}; for (const st of ["tx", "assets", "meta"]) { plain[st] = []; for (const o of await allOf(st)) { try { plain[st].push(await openJ(o)); } catch (e) {} } }
      const ph = []; for (const o of await allOf("photos")) { try { ph.push([await openJ(o.kc), await open1(o)]); } catch (e) {} }
      await useRaw(raw); const re = {};
      for (const st of ["tx", "assets", "meta"]) { re[st] = []; for (const v of plain[st]) { const id = st === "meta" ? v.k : v.id; if (id == null) continue; re[st].push([await skey(st, id), await sealJ(v)]); } }
      re.photos = []; for (const [id, pt] of ph) re.photos.push([await skey("photos", id), Object.assign(await seal(pt), { kc: await sealJ(id) })]);
      const h = await api.header(), nh = Object.assign({}, h, { wPass: f.wPass, wRec: f.wRec, check: await sealJ({ ok: "keuanganku" }), hat: f.hat || Date.now() }); delete nh.pin; delete nh.pinFails;
      const d = await open();
      await new Promise((res, rej) => { const t = d.transaction(["tx", "assets", "meta", "photos", "hdr"], "readwrite"); for (const st of ["tx", "assets", "meta", "photos"]) { const s = t.objectStore(st); s.clear(); for (const [k, v] of re[st]) s.put(v, k); } t.objectStore("hdr").put(nh, "v"); t.oncomplete = res; t.onerror = () => rej(t.error); });
      hdr = nh; api._setup = raw; api._stp = null; return { rec };
    },
    async syncHdr(wPass, wRec, hat) { const h = await api.header(); h.wPass = wPass; h.wRec = wRec; h.hat = hat; await saveHdr(h); },
    async openBackup(f, secret) {
      let raw = null; try { raw = await unwrap(f.wPass, secret); } catch (e) { try { raw = await unwrap(f.wRec, normRec(secret)); } catch (e2) { return null; } }
      const k = await crypto.subtle.importKey("raw", raw.slice(0, 32), "AES-GCM", false, ["decrypt"]); raw.fill(0);
      return openJ({ iv: f.iv, c: f.c }, k);
    },
    async wipe() { aesK = macK = null; hdr = null; api._stp = null; if (dbp) { (await dbp).close(); dbp = null; } await new Promise(r => { const q = indexedDB.deleteDatabase(VAULT_DB); q.onsuccess = q.onerror = q.onblocked = () => r(); }); },
    all: async () => { const out = []; for (const o of await allOf("tx")) { try { out.push(await openJ(o)); } catch (e) {} } return out; },
    put: async (rec, keep) => { const r = keep ? rec : Object.assign({}, rec, { u: Date.now() }); const k = await skey("tx", r.id), o = await sealJ(r); await run("tx", "readwrite", s => s.put(o, k)); if (!keep && api.onChange) api.onChange(); },
    del: async (id, keep) => { const k = await skey("tx", id); await run("tx", "readwrite", s => s.delete(k)); if (!keep) { await api._tomb("tx", id); if (api.onChange) api.onChange(); } },
    getMeta: async k => { const sk = await skey("meta", k); const o = await run("meta", "readonly", s => s.get(sk)); if (!o) return undefined; try { const w = await openJ(o); return w && typeof w === "object" && "k" in w ? w.v : undefined; } catch (e) { return undefined; } },
    setMeta: async (k, v, keep) => { const sk = await skey("meta", k); if (v === null || v === undefined) await run("meta", "readwrite", s => s.delete(sk)); else { const o = await sealJ({ k, v }); await run("meta", "readwrite", s => s.put(o, sk)); }
      if (!keep && SYNCK.includes(k)) { const st = await api._st(); st.mt[k] = Date.now(); await api.setMeta("_mt", st.mt, true); if (api.onChange) api.onChange(); } },
    getPhoto: async rec => { const sk = await skey("photos", rec.id); const o = await run("photos", "readonly", s => s.get(sk)); if (!o) return null; try { return new Blob([await open1(o)], { type: "image/jpeg" }); } catch (e) { return null; } },
    setPhoto: async (id, blob) => { const sk = await skey("photos", id), o = Object.assign(await seal(new Uint8Array(await blob.arrayBuffer())), { kc: await sealJ(id) }); await run("photos", "readwrite", s => s.put(o, sk)); return undefined; },
    delPhoto: async rec => { const sk = await skey("photos", rec.id); return run("photos", "readwrite", s => s.delete(sk)); },
    dropAsset: async () => {},
    photoKeys: async () => { const out = []; for (const o of await allOf("photos")) { try { out.push(await openJ(o.kc)); } catch (e) {} } return out; },
    assets: async () => { const out = []; for (const o of await allOf("assets")) { try { out.push(await openJ(o)); } catch (e) {} } return out; },
    putAsset: async (a, keep) => { const r = keep ? a : Object.assign({}, a, { u: Date.now() }); const k = await skey("assets", r.id), o = await sealJ(r); await run("assets", "readwrite", s => s.put(o, k)); if (!keep && api.onChange) api.onChange(); },
    delAsset: async (id, keep) => { const k = await skey("assets", id); await run("assets", "readwrite", s => s.delete(k)); if (!keep) { await api._tomb("assets", id); if (api.onChange) api.onChange(); } }
  };
  return api;
})();

/* ---- tampilkan kode pemulihan ---- */
let recRes = null;
function showRecCode(code, first) {
  $("recCode").textContent = code; $("recAck").checked = false; $("recOk").disabled = true;
  $("recT").textContent = first ? "Simpan kode pemulihanmu" : "Kode pemulihan baru"; $("recCeli").innerHTML = celi("cheerup");
  $("ovRec").classList.add("on"); return new Promise(r => { recRes = r; });
}
$("recAck").onchange = () => { $("recOk").disabled = !$("recAck").checked; };
$("recOk").onclick = () => { $("ovRec").classList.remove("on"); if (recRes) { const r = recRes; recRes = null; r(true); } };
$("recCopy").onclick = async () => { try { await navigator.clipboard.writeText($("recCode").textContent); toast("Kode disalin. Tempel di catatan rahasia atau pengelola sandi."); } catch (e) { toast("Salin manual: tekan lama pada kode."); } };
$("recSave").onclick = () => { const t = "KODE PEMULIHAN KEUANGANKU\n\n" + $("recCode").textContent + "\n\nDibuat: " + new Date().toLocaleString("id-ID") + "\nSimpan di tempat aman dan rahasia. Siapa pun yang punya kode ini DAN perangkatmu bisa membuka datamu.\n"; shareFile("kode-pemulihan-keuanganku.txt", new Blob([t], { type: "text/plain" })); };

/* ---- gerbang: buat brankas (pengguna baru) atau buka ---- */
let gateRes = null, vpin = { mode: null, first: "" };
function vaultGate() {
  return new Promise(async res => { gateRes = res; const h = await VAULT.header(); if (!h) { showOnb("new"); return; } lockVault(); flashFromURL(); });
}
function gateDone() { $("lock").hidden = true; lastAct = Date.now(); if (gateRes) { const r = gateRes; gateRes = null; r(VAULT); } }
function lockVault(msg, forcePw) {
  $("lock").hidden = false; VAULT.header().then(h => { $("lockFlash").hidden = !(h && h.inboxPub); }); $("lockCeli").innerHTML = celi("smile"); $("lockErr").textContent = msg || "";
  const pin = VAULT.hasPin() && !forcePw;
  $("pad").hidden = !pin; $("pinDots").hidden = !pin; $("lockPwF").hidden = pin; $("lockCancel").hidden = true;
  $("lockUsePw").hidden = !pin; $("lockForgot").hidden = false; $("lockForgot").textContent = pin ? "Lupa PIN?" : "Lupa kata sandi?";
  $("lockT").textContent = pin ? "Masukkan PIN" : "Masukkan kata sandi"; $("lockS").textContent = "Data keuanganmu terenkripsi. Hanya kamu yang bisa membukanya.";
  if (pin) { vpin.mode = "unlock"; pinBuf = ""; pinDraw(); } else { vpin.mode = null; $("lockPw").value = ""; setTimeout(() => $("lockPw").focus(), 80); }
}
$("lockUsePw").onclick = () => lockVault("", true);
$("lockPwF").addEventListener("submit", async e => {
  e.preventDefault(); const p = $("lockPw").value; if (!p) return;
  const wait = +(localStorage.getItem("kVWait") || 0); if (Date.now() < wait) { $("lockErr").textContent = "Terlalu banyak percobaan. Tunggu " + Math.ceil((wait - Date.now()) / 1000) + " detik."; return; }
  $("lockGo").disabled = true; $("lockGo").textContent = "Membuka…";
  let ok = false; try { ok = await VAULT.unlock(p); } catch (er) {}
  $("lockGo").disabled = false; $("lockGo").textContent = "Buka";
  if (!ok) { const f = +(localStorage.getItem("kVFail") || 0) + 1; localStorage.setItem("kVFail", f); if (f >= 5) localStorage.setItem("kVWait", Date.now() + 30000 * Math.pow(2, Math.min(6, f - 5)));
    $("lockErr").textContent = "Kata sandi salah." + (f >= 5 ? " Tunggu sebentar sebelum mencoba lagi." : ""); shake(); return; }
  localStorage.setItem("kVFail", 0); $("lockPw").value = "";
  if (VAULT._newCode) { const c = VAULT._newCode; VAULT._newCode = null; $("lock").hidden = true; await showRecCode(c, true); }
  gateDone();
});
$("lockEye").onclick = () => { const i = $("lockPw"); i.type = i.type === "password" ? "text" : "password"; };
// keypad PIN untuk brankas (buka & pasang)
async function vaultPinEntered(p) {
  if (vpin.mode === "unlock") {
    $("lockS").textContent = "Membuka…"; const r = await VAULT.unlockPin(p);
    if (r === "ok") { gateDone(); return; }
    if (r === "disabled") { lockVault("PIN salah 5 kali, jadi PIN dinonaktifkan demi keamanan. Masuk dengan kata sandi, lalu pasang PIN baru.", true); return; }
    $("lockS").textContent = "Data keuanganmu terenkripsi. Hanya kamu yang bisa membukanya."; $("lockErr").textContent = "PIN salah. Sisa " + (5 - ((await VAULT.header()).pinFails || 0)) + " percobaan sebelum PIN dinonaktifkan."; shake(); return;
  }
  if (vpin.mode === "set1") { vpin.first = p; vpin.mode = "set2"; $("lockT").textContent = "Ulangi PIN"; $("lockS").textContent = "Ketik sekali lagi."; pinDraw(); return; }
  if (vpin.mode === "set2") {
    if (p !== vpin.first) { vpin.mode = "set1"; $("lockT").textContent = "Buat PIN 6 angka"; $("lockErr").textContent = "PIN tidak sama. Ulangi."; shake(); return; }
    if (/^(\d)\1{5}$/.test(p) || "0123456789".includes(p) || "9876543210".includes(p)) { vpin.mode = "set1"; $("lockT").textContent = "Buat PIN 6 angka"; $("lockErr").textContent = "PIN terlalu mudah ditebak. Pilih yang lain."; shake(); return; }
    $("lockS").textContent = "Menyimpan…";
    try { if (vpin.pass) await VAULT.setPin(vpin.pass, p); else await VAULT.setPinFromSetup(p); } catch (e) {}
    vpin.pass = null; VAULT.endSetup(); $("lock").hidden = true; const r = vpin.done; vpin.done = null; renderSec(); affirm("PIN aktif!", "Lain kali cukup 6 angka untuk membuka. Kata sandi tetap kunci utamamu.", "g"); if (r) r(true);
  }
}
function vaultPinSetup(pass) {
  return new Promise(res => {
    vpin = { mode: "set1", first: "", pass: pass || null, done: res }; pinBuf = "";
    $("lock").hidden = false; $("lockCeli").innerHTML = celi("happy"); $("lockErr").textContent = "";
    $("pad").hidden = false; $("pinDots").hidden = false; $("lockPwF").hidden = true; $("lockUsePw").hidden = true; $("lockForgot").hidden = true;
    $("lockCancel").hidden = false; $("lockCancel").textContent = "Lewati";
    $("lockT").textContent = "Buat PIN 6 angka"; $("lockS").textContent = "Untuk buka cepat sehari-hari. Kata sandi tetap kunci utama dan cadangan."; pinDraw();
  });
}
$("lockCancel").onclick = () => { if (vpin.done) { const r = vpin.done; vpin.done = null; VAULT.endSetup(); $("lock").hidden = true; r(false); } else $("lock").hidden = true; };
async function forgotVault() {
  $("lock").hidden = true;
  const code = await askPw({ t: "Pulihkan dengan kode", p: "Masukkan kode pemulihan 20 karakter (mis. AB12-CD34-…) yang kamu simpan saat membuat akun.", type: "text", ok: "Pulihkan" });
  if (code) {
    const ok = await VAULT.unlockRec(code).catch(() => false);
    if (!ok) { lockVault("Kode pemulihan tidak cocok."); return; }
    let n1 = null;
    for (;;) { n1 = await askPw({ t: "Buat kata sandi baru", p: "Minimal 8 karakter, gabungan huruf dan angka.", ok: "Lanjut" }); if (!n1) continue; if (n1.length >= 8 && /[A-Za-z]/.test(n1) && /\d/.test(n1)) { const n2 = await askPw({ t: "Ulangi kata sandi baru", p: "Ketik sekali lagi.", ok: "Simpan" }); if (n1 === n2) break; toast("Kata sandi tidak sama."); } else toast("Kata sandi terlalu lemah."); }
    await VAULT.setPassFromSetup(n1); VAULT.endSetup(); localStorage.setItem("kVFail", 0); localStorage.removeItem("kVWait");
    toast("Berhasil dipulihkan! Kata sandi baru aktif."); gateDone(); return;
  }
  const ok = await ask("Tidak punya kode pemulihan?", "Tanpa kata sandi atau kode pemulihan, tidak ada yang bisa membuka datamu: tidak Celi, tidak juga pembuat aplikasi. Kamu bisa menghapus data di perangkat ini, mulai baru, lalu memulihkan dari file backup terenkripsi bila punya.", [], "Hapus data di perangkat ini dan mulai baru?");
  if (!ok) { lockVault(); return; }
  const t = await askPw({ t: "Konfirmasi terakhir", p: "Ketik HAPUS (huruf besar). Semua data di perangkat ini akan hilang permanen.", type: "text", ok: "Hapus" });
  if (t !== "HAPUS") { lockVault("Dibatalkan."); return; }
  await VAULT.wipe(); try { for (const k of Object.keys(localStorage)) if (k.startsWith("k")) localStorage.removeItem(k); } catch (e) {}
  location.reload();
}
function vaultAutoLock() { if (VAULT.unlocked()) location.reload(); }
/* ---- penyesuaian versi publik ---- */
let lastBackupAt = 0;
$("lockForgot").onclick = forgotVault;
document.addEventListener("visibilitychange", () => { if (!document.hidden && VAULT.unlocked() && hiddenAt && Date.now() - hiddenAt > autoLock * 60000) vaultAutoLock(); });
setInterval(() => { if (VAULT.unlocked() && Date.now() - lastAct > autoLock * 60000) vaultAutoLock(); }, 15000);
renderSec = function () {
  if (!$("ovSec").classList.contains("on")) return;
  const days = lastBackupAt ? Math.floor((Date.now() - lastBackupAt) / 864e5) : null, bakOk = days !== null && days <= 7;
  const inst = isStandaloneMode() || inIframe;
  const items = [
    ["Kata sandi", "", `<button type="button" data-s="pass">Ubah</button>`],
    ["PIN", VAULT.hasPin() ? "Aktif" : "Belum", VAULT.hasPin() ? `<button type="button" data-s="vpin">Ganti</button><button type="button" data-s="vpinoff">Matikan</button>` : `<button type="button" class="pri" data-s="vpin">Pasang</button>`],
    ["Kode pemulihan", "", `<button type="button" data-s="vrec">Buat baru</button>`],
    ["Buka langsung Mode Kilat", "", `<button type="button" class="tog${localStorage.getItem("kQuick2") === "1" ? " on" : ""}" data-s="tq" aria-label="Buka langsung Mode Kilat setelah PIN"><i></i></button>`],
    ["Mode Kilat tanpa PIN", "", `<button type="button" class="tog${localStorage.getItem("kFlash") !== "0" ? " on" : ""}" data-s="tf" aria-label="Catat Kilat tanpa PIN saat aplikasi dibuka"><i></i></button>`],
    ["Kunci otomatis", "", `<select id="lockMin" aria-label="Kunci otomatis">${[1, 5, 15].map(m => `<option value="${m}"${m === autoLock ? " selected" : ""}>${m} mnt</option>`).join("")}</select><button type="button" data-s="lock">Kunci</button>`],
    ...(GSYNC.has() ? [["Google Drive", GSYNC.on() ? ({ ok: "Tersinkron", busy: "Menyinkron…", tap: "Perlu masuk lagi", err: "Gagal" }[GSYNC.state()] || "Aktif") : "Mati", GSYNC.on() ? `<button type="button" class="pri" data-s="gsync">Sinkron</button><button type="button" data-s="gsoff">Matikan</button>` : `<button type="button" class="pri" data-s="gson">Nyalakan</button>`]] : []),
    ["Backup", days === null ? "Belum pernah" : days === 0 ? "Hari ini" : days + " hari lalu", `<button type="button" class="${bakOk ? "" : "pri"}" data-s="bak">Backup</button>`]];
  if (!inst) items.push(["Pasang di layar utama", "Belum", `<button type="button" class="pri" data-s="inst">Cara pasang</button>`]);
  $("secList").innerHTML = items.map(([t, d, bts]) => `<div class="sec1 slim"><b>${esc(t)}${d ? ` <small>${esc(d)}</small>` : ""}</b><div class="bts">${bts}</div></div>`).join("");
  const lm = $("lockMin"); if (lm) lm.onchange = () => { autoLock = +lm.value; try { localStorage.setItem("kLockMin", autoLock); } catch (e) {} renderSec(); };
};
$("ovSec").addEventListener("click", async e => {
  const b = e.target.closest("button[data-s]"); if (!b) return; const s = b.dataset.s;
  if (s === "lock") { location.reload(); }
  if (s === "tq" || s === "tf") { try { if (s === "tq") localStorage.setItem("kQuick2", localStorage.getItem("kQuick2") === "1" ? "0" : "1"); else localStorage.setItem("kFlash", localStorage.getItem("kFlash") !== "0" ? "0" : "1"); } catch (er) {} renderSec(); }
  if (s === "gson") GSYNC.enable();
  if (s === "gsync") GSYNC.sync(true);
  if (s === "gsoff") GSYNC.disable();
  if (s === "inst") { $("ovSec").classList.remove("on"); showInstall(true); }
  if (s === "vpin") { const pw = await askPw({ t: "Konfirmasi kata sandi", p: "Masukkan kata sandimu untuk memasang PIN.", ok: "Lanjut" }); if (!pw) return; const ok = await VAULT.withPass(pw, async () => true); if (!ok) { toast("Kata sandi salah."); return; } $("ovSec").classList.remove("on"); await vaultPinSetup(pw); }
  if (s === "vpinoff") { await VAULT.removePin(); renderSec(); toast("PIN dimatikan. Buka dengan kata sandi."); }
  if (s === "vrec") { const pw = await askPw({ t: "Konfirmasi kata sandi", p: "Kode lama tidak berlaku lagi setelah kode baru dibuat.", ok: "Buat kode" }); if (!pw) return; const code = await VAULT.newRecovery(pw); if (!code) { toast("Kata sandi salah."); return; } await showRecCode(code, false); toast("Kode pemulihan baru aktif."); }
  if (s === "pass") {
    const o = await askPw({ t: "Ubah kata sandi", p: "Masukkan kata sandi saat ini.", ok: "Lanjut" }); if (!o) return;
    const n1 = await askPw({ t: "Kata sandi baru", p: "Minimal 8 karakter, gabungan huruf dan angka.", ok: "Lanjut" }); if (!n1) return;
    if (n1.length < 8 || !/[A-Za-z]/.test(n1) || !/\d/.test(n1)) { toast("Kata sandi baru terlalu lemah."); return; }
    const n2 = await askPw({ t: "Ulangi kata sandi baru", p: "Ketik sekali lagi.", ok: "Simpan" }); if (n1 !== n2) { toast("Kata sandi tidak sama."); return; }
    toast("Menyimpan…"); let ok = false; try { ok = await VAULT.changePass(o, n1); } catch (er) {}
    toast(ok ? "Kata sandi diganti. PIN dan kode pemulihan tetap berlaku." : "Kata sandi saat ini salah.");
  }
});
$("wipeBtn").onclick = async () => {
  const ok = await ask("Hapus semua data?", `Semua catatan (${tx.size}), aset & utang (${assets.size}), rencana, foto dan pengaturan di perangkat ini akan dihapus permanen. Tidak bisa dibatalkan. Buat backup dulu bila perlu.`, [], "Yakin hapus semuanya?");
  if (!ok) return; const t = await askPw({ t: "Konfirmasi terakhir", p: "Ketik HAPUS (huruf besar).", type: "text", ok: "Hapus" }); if (t !== "HAPUS") { toast("Dibatalkan"); return; }
  await VAULT.wipe(); try { for (const k of Object.keys(localStorage)) if (k.startsWith("k")) localStorage.removeItem(k); } catch (e) {} location.reload();
};
function renderBakNudge() {
  const el = $("bakNudge"); if (!el) return; const days = lastBackupAt ? (Date.now() - lastBackupAt) / 864e5 : null;
  const show = tx.size >= 5 && (days === null || days > 7); el.hidden = !show;
  if (show) el.innerHTML = `<div class="bnIc">${celi("cheerup")}</div><div><b>${days === null ? "Belum ada backup" : "Backup terakhir " + Math.floor(days) + " hari lalu"} · cukup 1 ketuk</b><span>Datamu hanya ada di perangkat ini. Satu ketukan, terkunci dengan brankasmu, aman kalau HP hilang.</span></div><button type="button" id="bnGo">Backup</button>`;
  const g = $("bnGo"); if (g) g.onclick = async () => { g.disabled = true; g.textContent = "…"; await vaultBackup(true); g.disabled = false; g.textContent = "Backup"; };
}
/* ================= Catat cepat (bentuk sederhana, dipakai juga oleh Catat Kilat) ================= */
const QDEF = { out: "belanja", in: "gaji" };
const digitsOf = v => String(v || "").replace(/\D/g, "").replace(/^0+/, "").slice(0, 12);
function qkAmt(inp, w, type) { const d = digitsOf(inp.value); const f = d ? (+d).toLocaleString("id-ID") : ""; if (inp.value !== f) inp.value = f; inp.style.width = ((f || "0").length * 0.62 + 0.5) + "em"; w.classList.toggle("in", type === "in"); return +d || 0; }
function qkCat(p, type, cur) {
  const list = CATS[type], c = CMAP[cur] && CMAP[cur].t === type ? cur : QDEF[type];
  $(p + "Cat").innerHTML = list.map(([id, nm]) => `<option value="${id}"${id === c ? " selected" : ""}>${esc(nm)}</option>`).join("");
  $(p + "CatI").style.background = CMAP[c].c; $(p + "CatI").innerHTML = ico(c); $(p + "CatN").textContent = CMAP[c].nm; return c;
}
function qkSeg(p, type) { for (const b of $(p + "Seg").children) b.classList.toggle("on", b.dataset.t === type); }
function qkPop(w) { w.classList.remove("pop"); void w.offsetWidth; w.classList.add("pop"); }
let qs = { type: "out", cat: "belanja", photo: null, phash: null, refh: null };
function renderQuick() {
  if ($("qmode").hidden) return;
  qkSeg("q", qs.type); qs.cat = qkCat("q", qs.type, qs.cat);
  $("qGo").disabled = !qkAmt($("qAmt"), $("qAmtW"), qs.type);
  $("qGo").textContent = qs.type === "in" ? "Simpan pemasukan" : "Simpan pengeluaran";
}
function qClearPhoto() { qs.photo = qs.phash = qs.refh = null; $("qPh").hidden = true; $("qImg").removeAttribute("src"); }
function showQuick(focus) { $("qmode").hidden = false; $("qAmt").value = ""; $("qNote").value = ""; $("qNet").textContent = ""; qs.type = "out"; qs.cat = QDEF.out; qs.manual = false; qClearPhoto(); renderQuick(); if (focus) $("qAmt").focus(); }
function hideQuick() { $("qmode").hidden = true; setView("cat"); }
$("qAmt").addEventListener("input", renderQuick);
$("qSeg").addEventListener("click", e => { const b = e.target.closest("button[data-t]"); if (b) { qs.type = b.dataset.t; qs.manual = false; qs.cat = noteCat($("qNote").value, qs.type) || QDEF[qs.type]; renderQuick(); } });
$("qCat").addEventListener("change", e => { qs.cat = e.target.value; qs.manual = true; renderQuick(); });
// tebak kategori dari catatan (mis. "kopi" → Makan & minum), selama kategori belum dipilih sendiri
function noteCat(t, type) { const M = type === "in" ? QIN : QK; for (const k in M) if (M[k].test(t)) return k; return null; }
$("qNote").addEventListener("input", () => { if (qs.manual) return; const k = noteCat($("qNote").value, qs.type); qs.cat = k || QDEF[qs.type]; renderQuick(); });
$("qNote").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); $("qGo").click(); } });
$("qGo").onclick = async () => {
  const amount = +digitsOf($("qAmt").value); if (!amount) return; const netB = totals().net; const note = $("qNote").value.trim().slice(0, 80);
  const rec = { id: newId(), type: qs.type, amount, cat: qs.cat, date: todayStr(), note, ts: Date.now(), photo: false };
  if (qs.refh) rec.refh = qs.refh; if (qs.phash) rec.phash = qs.phash;
  if (qs.photo) { const d = findDup(rec, qs.phash, null); if (d && !(await ask("Bukti ini sepertinya sudah pernah dicatat", "Ada catatan yang mirip. Harap cek kembali agar tidak dobel catat.", [d], "Tetap simpan?"))) return;
    try { await DB.setPhoto(rec.id, qs.photo); rec.photo = true; rec.psz = qs.photo.size; } catch (e) {} }
  const before = streakInfo(); put(rec); $("qAmt").value = ""; $("qNote").value = ""; qClearPhoto(); qkPop($("qAmtW"));
  afterRecord([rec], before, null, true); renderQuick(); qs.manual = false; qs.cat = QDEF[qs.type]; renderQuick();
  const netA = totals().net, d = netA - netB; $("qNet").className = "qkMsg d";
  $("qNet").innerHTML = `✓ ${esc(rp(amount))} tersimpan · Total aset ${esc(rp(netA))} (${d >= 0 ? "+" : "−"}${esc(rpS(Math.abs(d)))}) <button type="button" class="qkUndo" id="qUndo">Batalkan</button>`;
  $("qUndo").onclick = () => { drop(rec.id); $("qNet").textContent = "Dibatalkan"; renderQuick(); };
};
$("qFull").onclick = hideQuick;
$("qHist").onclick = () => openHist();
// foto struk: langsung pemilih foto; hasil dibaca ke bentuk sederhana ini
async function qReadImage(file) {
  $("qPh").hidden = false; $("qPhT").textContent = "Membaca struk di HP…"; qs.photo = null;
  try {
    const src = await prepImage(file, 2000); qs.phash = dhash(src); qs.photo = await smallPhoto(src); $("qImg").src = URL.createObjectURL(qs.photo);
    let r = null; try { r = await readImage(src, (c, t) => { $("qPhT").textContent = t; }, () => true); } catch (e) { r = null; }
    if (r && r.ok && r.items[0]) { const it = r.items[0]; qs.type = it.type === "in" ? "in" : "out"; qs.cat = it.cat; $("qAmt").value = String(it.amount); if (it.note) $("qNote").value = it.note; qs.refh = it.refh || null;
      $("qPhT").textContent = it.confidence === "tinggi" ? "Terbaca ✓ Cek lalu Simpan" : "Terbaca, mohon dicek"; }
    else $("qPhT").textContent = "Belum terbaca. Ketik nominalnya, foto tetap disimpan.";
  } catch (e) { $("qPhT").textContent = "Gambar tidak bisa dibuka. Ketik nominalnya."; }
  renderQuick();
}
function photoPicked(files) {
  if (!files || !files.length) return;
  if (files.length === 1) { if ($("qmode").hidden) showQuick(false); qReadImage(files[0]); return; }
  // banyak foto sekaligus: pakai pembaca massal
  hideQuick(); openSheet(null, false).then(() => { try { const dt = new DataTransfer(); for (const f of files) dt.items.add(f); $("photo").files = dt.files; $("photo").dispatchEvent(new Event("change", { bubbles: true })); } catch (e) { toast("Pilih fotonya lagi di sini."); $("photo").click(); } });
}
$("qFile").addEventListener("change", e => { const f = [...(e.target.files || [])]; e.target.value = ""; photoPicked(f); });
$("homeFile").addEventListener("change", e => { const f = [...(e.target.files || [])]; e.target.value = ""; photoPicked(f); });
$("qPhX").onclick = () => { qClearPhoto(); };
$("quickBtn").onclick = () => { $("ovSec").classList.remove("on"); showQuick(true); };
/* ---- pilihan rentang tanggal (Riwayat & Grafik) ---- */
function preRange(p) {
  const t = todayStr(), mo = t.slice(0, 7);
  if (p === "today") return [t, t]; if (p === "yest") { const y = addDays(t, -1); return [y, y]; } if (p === "7") return [addDays(t, -6), t];
  if (p === "month") return [mo + "-01", t];
  const d = new Date(+mo.slice(0, 4), +mo.slice(5) - 2, 1), lm = d.getFullYear() + "-" + pad(d.getMonth() + 1); return [lm + "-01", addDays(mo + "-01", -1)];
}
function rangeCtl(p, st, onCh) {
  const sync = () => { $(p + "From").value = st.from; $(p + "To").value = st.to; for (const b of $(p + "Pre").children) b.classList.toggle("on", b.dataset.p === st.pre); };
  $(p + "Pre").addEventListener("click", e => { const b = e.target.closest("button[data-p]"); if (!b) return; st.pre = b.dataset.p; [st.from, st.to] = preRange(st.pre); sync(); onCh(); });
  for (const k of ["From", "To"]) $(p + k).addEventListener("change", () => { const v = $(p + k).value; if (!v) return; st[k === "From" ? "from" : "to"] = v; if (st.from > st.to) { if (k === "From") st.to = st.from; else st.from = st.to; } st.pre = ""; sync(); onCh(); });
  return sync;
}
const hist = { pre: "today", from: null, to: null };
const histSync = rangeCtl("h", hist, () => renderHist());
function openHist(from, to, pre, q) { hist.pre = pre || (from ? "" : "today"); [hist.from, hist.to] = from ? [from, to || from] : preRange("today"); $("q").value = q || ""; histSync(); renderHist(); $("ovHist").classList.add("on"); }
function renderHist() {
  if (!hist.from) return;
  const q = $("q").value.trim().toLowerCase(), ft = $("ft").value;
  const base = [...tx.values()].filter(r => r.date >= hist.from && r.date <= hist.to && (!q || (r.note || "").toLowerCase().includes(q) || (CMAP[r.cat]?.nm || "").toLowerCase().includes(q)));
  const vis = base.filter(r => ft === "all" || r.type === ft).sort((a, b) => b.date.localeCompare(a.date) || (b.ts || 0) - (a.ts || 0));
  const o = vis.reduce((s2, r) => s2 + (r.type === "out" ? r.amount : 0), 0), i2 = vis.reduce((s2, r) => s2 + (r.type === "in" ? r.amount : 0), 0);
  $("hSum").innerHTML = vis.length ? `<span>${vis.length} catatan</span><span>Keluar <b class="o">${esc(rp(o))}</b></span><span>Masuk <b class="i">${esc(rp(i2))}</b></span>` : "";
  $("list").innerHTML = vis.length ? txGroupsHTML(vis) : `<div class="empty">${q ? "Tidak ada yang cocok di rentang ini." : "Belum ada catatan di rentang ini."}</div>`;
}
$("hX").onclick = () => $("ovHist").classList.remove("on");
$("ovHist").addEventListener("click", e => { if (e.target === $("ovHist")) $("ovHist").classList.remove("on"); });
$("histBtn").onclick = () => openHist();
$("q").setAttribute("placeholder", "Cari catatan atau kategori");
/* ---- grafik per rentang (harian; bulanan bila lebih dari 2 bulan) ---- */
const gr = { pre: "month", from: null, to: null };
const grSync = rangeCtl("gr", gr, () => renderGraph());
function renderGraph() {
  const rows = [...tx.values()].filter(r => r.date >= gr.from && r.date <= gr.to);
  let tin = 0, tout = 0; const byCat = {}; for (const r of rows) { if (r.type === "in") tin += r.amount; else { tout += r.amount; byCat[r.cat] = (byCat[r.cat] || 0) + r.amount; } }
  const nDays = Math.round((new Date(gr.to) - new Date(gr.from)) / 864e5) + 1, monthly = nDays > 62, keys = [];
  if (monthly) { let d = new Date(+gr.from.slice(0, 4), +gr.from.slice(5, 7) - 1, 1); while (d <= new Date(gr.to)) { keys.push(d.getFullYear() + "-" + pad(d.getMonth() + 1)); d = new Date(d.getFullYear(), d.getMonth() + 1, 1); } }
  else for (let k = 0; k < nDays; k++) keys.push(addDays(gr.from, k));
  const val = {}; for (const r of rows) if (r.type === "out") { const k = monthly ? r.date.slice(0, 7) : r.date; val[k] = (val[k] || 0) + r.amount; }
  const mx = Math.max(1, ...keys.map(k => val[k] || 0));
  $("grBars").innerHTML = keys.map(k => { const v = val[k] || 0; return `<i class="${v ? "" : "z"}" style="height:${v ? Math.max(4, v / mx * 100) : 2}%" title="${esc((monthly ? MON[+k.slice(5) - 1] : fmtDate(k)) + ": " + rp(v))}"></i>`; }).join("");
  const lab = k => monthly ? MON[+k.slice(5) - 1].slice(0, 3) : +k.slice(8) + " " + MON[+k.slice(5, 7) - 1].slice(0, 3);
  $("grAx").innerHTML = keys.length === 1 ? `<span>${esc(lab(keys[0]))}</span>` : `<span>${esc(lab(keys[0]))}</span><span>${esc(lab(keys[keys.length - 1]))}</span>`;
  $("grSum").innerHTML = `<span>Keluar <b class="o">${esc(rp(tout))}</b></span><span>Masuk <b class="i">${esc(rp(tin))}</b></span>` + (tout && !monthly && nDays > 1 ? `<span>±${esc(rpS(tout / nDays))}/hari</span>` : "");
  const ent = Object.entries(byCat).sort((a, b) => b[1] - a[1]); $("grCnt").textContent = ent.length ? ent.length + " kategori" : "";
  $("grCats").innerHTML = ent.length ? ent.map(([k, v]) => { const c = CMAP[k] || CMAP.lain, p = v / tout * 100; return `<button type="button" class="gCat" data-k="${esc(k)}"><div class="dot" style="background:${c.c}">${ico(k)}</div><b>${esc(c.nm)} <small style="color:var(--mute);font-weight:500">${Math.round(p)}%</small></b><em>${esc(rp(v))}</em><div class="br"><i style="width:${Math.max(2, p)}%;background:${c.c}"></i></div></button>`; }).join("") : `<div class="empty">Belum ada pengeluaran di rentang ini.</div>`;
}
$("grCats").addEventListener("click", e => { const b = e.target.closest(".gCat"); if (!b) return; openHist(gr.from, gr.to, gr.pre, (CMAP[b.dataset.k] || {}).nm || ""); });
$("graphBtn").onclick = () => { if (!gr.from) [gr.from, gr.to] = preRange(gr.pre); grSync(); renderGraph(); $("ovGraph").classList.add("on"); };
$("grX").onclick = () => $("ovGraph").classList.remove("on");
$("ovGraph").addEventListener("click", e => { if (e.target === $("ovGraph")) $("ovGraph").classList.remove("on"); });
$("grMore").onclick = () => { $("ovGraph").classList.remove("on"); setView("dia"); };
/* ================= Catat Kilat: catat tanpa membuka kunci =================
   Kotak masuk terenkripsi satu arah: catatan dikunci dengan kunci publik (ECDH P-256),
   hanya bisa dibuka dengan kunci privat yang tersimpan di dalam brankas. */
async function inboxAdd(entry) {
  const h = await VAULT.header(); if (!h || !h.inboxPub) throw new Error("noinbox");
  const pub = await crypto.subtle.importKey("raw", unb64(h.inboxPub), { name: "ECDH", namedCurve: "P-256" }, false, []);
  const eph = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveKey"]);
  const k = await crypto.subtle.deriveKey({ name: "ECDH", public: pub }, eph.privateKey, { name: "AES-GCM", length: 256 }, false, ["encrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const c = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, k, enc8.encode(JSON.stringify(entry))));
  const e = new Uint8Array(await crypto.subtle.exportKey("raw", eph.publicKey));
  await VAULT.inboxPut({ e, iv, c });
}
let flash = { type: "out", cat: "belanja" };
function renderFlash() { qkSeg("fl", flash.type); flash.cat = qkCat("fl", flash.type, flash.cat); $("flGo").disabled = !qkAmt($("flAmt"), $("flAmtW"), flash.type); $("flGo").textContent = flash.type === "in" ? "Simpan pemasukan" : "Simpan pengeluaran"; }
function showFlash(pre) {
  flash = { type: pre && pre.t === "in" ? "in" : "out", cat: pre && pre.k && CMAP[pre.k] ? pre.k : null, queue: [] }; $("flPh").hidden = true;
  $("flAmt").value = pre && pre.a ? String(pre.a) : ""; $("flNote").value = pre && pre.n ? pre.n : ""; $("flDone").textContent = pre && pre.a ? "Periksa lalu ketuk Simpan" : "";
  $("flash").hidden = false; renderFlash();
}
$("flAmt").addEventListener("input", renderFlash);
$("flSeg").addEventListener("click", e => { const b = e.target.closest("button[data-t]"); if (b) { flash.type = b.dataset.t; flash.cat = QDEF[flash.type]; renderFlash(); } });
$("flCat").addEventListener("change", e => { flash.cat = e.target.value; flash.manual = true; renderFlash(); });
$("flNote").addEventListener("input", () => { if (flash.manual) return; flash.cat = noteCat($("flNote").value, flash.type) || QDEF[flash.type]; renderFlash(); });
$("flNote").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); $("flGo").click(); } });
let flashN = 0;
$("flGo").onclick = async () => {
  const amount = +digitsOf($("flAmt").value); if (!amount) return; $("flGo").disabled = true;
  const entry = { type: flash.type, amount, cat: flash.cat, note: $("flNote").value.trim().slice(0, 80), date: todayStr(), ts: Date.now() };
  if (flash.photo) { try { entry.photo = await blobToDataURL(flash.photo); } catch (e) {} entry.phash = flash.phash || null; entry.refh = flash.refh || null; }
  try { await inboxAdd(entry); } catch (e) { $("flDone").textContent = "Gagal menyimpan. Buka aplikasi dulu sekali."; return; }
  flashN++; $("flAmt").value = ""; $("flNote").value = ""; flashClearPhoto(); qkPop($("flAmtW"));
  $("flDone").textContent = `✓ ${flashN} catatan tersimpan aman`; renderFlash();
  if (flash.queue && flash.queue.length) { const nx = flash.queue.shift(); await flashReadImage(nx); $("flDone").textContent = `✓ ${flashN} tersimpan · resi berikutnya (${flash.queue.length} lagi)`; }
  if (VAULT.unlocked()) await drainInbox();
};
$("flOpen").onclick = () => { $("flash").hidden = true; flashN = 0; if (VAULT.unlocked()) { $("lock").hidden = true; } };
$("lockFlash").onclick = () => showFlash();
$("flHelpBtn").onclick = () => { $("ovSec").classList.remove("on"); $("ovFH").classList.add("on"); };
$("fhX").onclick = () => $("ovFH").classList.remove("on");
$("ovFH").addEventListener("click", e => { if (e.target === $("ovFH")) $("ovFH").classList.remove("on"); const b = e.target.closest("#fhTabs button"); if (b) { for (const x of $("fhTabs").children) x.classList.toggle("on", x === b); for (const d of document.querySelectorAll(".fhBody")) d.hidden = d.dataset.p !== b.dataset.p; } });
async function drainInbox() {
  if (!VAULT.unlocked()) return 0; let got = [];
  try { got = await VAULT.inboxDrain(); } catch (e) { return 0; }
  if (!got.length) return 0;
  const before = totals().net;
  const dups = [], added = new Set();
  for (const en of got) { if (!(en.amount > 0)) continue; const rec = { id: newId(), type: en.type === "in" ? "in" : "out", amount: Math.round(en.amount), cat: CMAP[en.cat] ? en.cat : (en.type === "in" ? "lainin" : "lain"), date: /^\d{4}-\d{2}-\d{2}$/.test(en.date) ? en.date : todayStr(), note: String(en.note || "").slice(0, 80), ts: en.ts || Date.now(), photo: false };
    if (en.refh) rec.refh = en.refh; if (en.phash) rec.phash = en.phash;
    const d = findDup(rec, en.phash || null, null); if (d) dups.push([rec, d]);
    if (en.photo) { try { const pb = dataURLToBlob(en.photo); await DB.setPhoto(rec.id, pb); rec.photo = true; rec.psz = pb.size; } catch (e) {} }
    tx.set(rec.id, rec); added.add(rec.id); try { await DB.put(rec); } catch (e) {} }
  if (dups.length) { const keep = await ask("Bukti ini sepertinya sudah pernah dicatat", `${dups.length} catatan dari Catat Kilat mirip dengan catatan yang sudah ada. Harap cek kembali agar tidak dobel catat.`, dups.map(x => x[1]), "Tetap simpan semuanya?");
    if (!keep) for (const [rec] of dups) { if (rec.photo) DB.delPhoto(rec).catch(() => {}); tx.delete(rec.id); try { await DB.del(rec.id); } catch (e) {} } }
  render(); const after = totals().net, d = after - before;
  affirm(got.length + " catatan dari Catat Kilat masuk", `Total aset kini ${rp(after)} (${d >= 0 ? "+" : "−"}${rpS(Math.abs(d))}). Kebiasaanmu tetap jalan!`, "y");
  checkMilestones(); return got.length;
}
// buka langsung dari pintasan: ?catat  atau  ?catat=25000&k=makan&n=Kopi&t=out
async function flashFromURL() {
  const q = new URLSearchParams(location.search);
  if (q.has("shared")) { history.replaceState(null, "", location.pathname); const h0 = await VAULT.header(); if (h0 && h0.inboxPub) await flashFromShare(); return; }
  if (!q.has("catat")) { const h = await VAULT.header(); if (h && h.inboxPub && localStorage.getItem("kFlash") !== "0") showFlash(); return; }
  history.replaceState(null, "", location.pathname);
  const h = await VAULT.header(); if (!h || !h.inboxPub) return;
  const a = parseInt(String(q.get("catat") || "").replace(/\D/g, ""), 10) || 0;
  let k = (q.get("k") || "").toLowerCase(); if (k && !CMAP[k]) { const hit = CATS[q.get("t") === "in" ? "in" : "out"].find(([id, nm]) => nm.toLowerCase().startsWith(k)); k = hit ? hit[0] : ""; }
  showFlash({ a: a > 0 && a < 1e12 ? a : 0, k, n: (q.get("n") || "").slice(0, 80), t: q.get("t") });
}
/* ================= Peluncuran: pasang aplikasi, penyimpanan permanen, backup 1 ketuk, tentang ================= */
const BUILD = "__BUILD__";
const KEU = Object.assign({ nama: "Pengembang Keuanganku", email: "", versi: "1.0.0" }, window.KEU || {});
const devOk = v => v && !/^\[/.test(v);
const isStandaloneMode = () => { try { return matchMedia("(display-mode: standalone)").matches || navigator.standalone === true; } catch (e) { return false; } };
const inIframe = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();
const plat = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) ? "ios" : /android/i.test(navigator.userAgent) ? "and" : "desk";
let bipEvt = null;
addEventListener("beforeinstallprompt", e => { e.preventDefault(); bipEvt = e; if (!$("instG").hidden) $("igGo").hidden = false; });
addEventListener("appinstalled", () => { $("igT").textContent = "Terpasang! 🎉"; $("igP").textContent = "Tutup halaman ini lalu buka Keuanganku dari layar utama / menu aplikasi."; $("igSteps").innerHTML = ""; $("igGo").hidden = true; });
const SHARE_IC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v13M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>';
function installSteps() {
  return plat === "ios" ? [["1", `Ketuk <b>alamat web</b> di bawah layar, lalu tombol <b>•••</b> atau <b>Bagikan</b> ${SHARE_IC}`], ["2", "Pilih <b>Bagikan</b>, gulir ke bawah, lalu <b>Tambah ke Layar Utama</b>"], ["3", "Ketuk <b>Tambah</b>, lalu buka <b>Keuanganku</b> dari ikon di layar utama"]]
    : plat === "and" ? [["1", "Ketuk menu <b>⋮</b> di Chrome"], ["2", "Pilih <b>Instal aplikasi</b> / <b>Tambahkan ke layar utama</b>"], ["3", "Buka <b>Keuanganku</b> dari layar utama"]]
    : [["1", "Klik ikon <b>Instal</b> di ujung kanan bilah alamat (Chrome/Edge)"], ["2", "Atau menu <b>⋯ → Aplikasi → Instal</b>"], ["3", "Buka <b>Keuanganku</b> dari menu Start / Taskbar"]];
}
function showInstall(force) {
  if (!force && (isStandaloneMode() || inIframe)) return Promise.resolve();
  try { if (!force && localStorage.getItem("kInstSkip") === "1") return Promise.resolve(); } catch (e) {}
  $("igCeli").innerHTML = celi("wave"); $("igSteps").innerHTML = installSteps().map(([n, t]) => `<div><i>${n}</i><span>${t}</span></div>`).join("");
  $("igGo").hidden = !bipEvt; $("instG").hidden = false; $("igSkip").hidden = false;
  if (plat === "ios" && !/safari/i.test(navigator.userAgent) || /crios|fxios|instagram|fban|line/i.test(navigator.userAgent)) $("igP").textContent = "Buka halaman ini di Safari dulu (bukan dari aplikasi lain), lalu pasang ke layar utama supaya datamu aman.";
  return new Promise(res => { $("igSkip").onclick = () => { try { localStorage.setItem("kInstSkip", "1"); } catch (e) {} $("instG").hidden = true; res(); }; });
}
$("igGo").onclick = async () => { if (!bipEvt) return; bipEvt.prompt(); try { await bipEvt.userChoice; } catch (e) {} bipEvt = null; $("igGo").hidden = true; };
$("brWarnGo").onclick = () => showInstall(true).then(() => {});
let persisted = null;
async function askPersist() { try { if (navigator.storage && navigator.storage.persist) persisted = (await navigator.storage.persisted()) || (await navigator.storage.persist()); } catch (e) {} }
function renderBrWarn() { $("brWarn").hidden = isStandaloneMode() || inIframe; }

/* ---- backup 1 ketuk: dikunci dengan kunci brankas ---- */
const b64o = w => w ? { salt: b64(w.salt), iter: w.iter, iv: b64(w.iv), c: b64(w.c) } : null;
const unb64o = w => w ? { salt: unb64(w.salt), iter: w.iter, iv: unb64(w.iv), c: unb64(w.c) } : null;
async function vaultBackup(withPh) {
  const photos = {};
  if (withPh) for (const r of tx.values()) if (r.photo) { try { const b = await DB.getPhoto(r); if (b) photos[r.id] = await blobToDataURL(b); } catch (e) {} }
  const data = { app: "keuanganku", version: 3, exported: new Date().toISOString(), budget, kasAwal, profile, goals, recur, checkins, assets: [...assets.values()], tx: [...tx.values()], photos };
  const h = await VAULT.header(), box = await VAULT.sealBackup(data);
  const file = { app: "keuanganku", kind: "brankas", v: 3, made: todayStr(), wPass: b64o(h.wPass), wRec: b64o(h.wRec), iv: b64(box.iv), c: b64(box.c) };
  const ok = await shareFile("keuanganku-backup-" + todayStr() + ".json", new Blob([JSON.stringify(file)], { type: "application/json" }));
  if (ok) { lastBackupAt = Date.now(); await DB.setMeta("lastBackup", lastBackupAt); render(); renderSec(); affirm("Backup tersimpan! 🛡️", "Simpan file itu di iCloud Drive / Google Drive. Pulihkan cukup dengan kata sandi atau kode pemulihan.", "g"); }
  return ok;
}
async function openVaultBackup(d) {
  const sec = await askPw({ t: "Buka backup", p: `Masukkan kata sandi atau kode pemulihan yang berlaku saat backup dibuat (${d.made || "-"}).`, type: "password", ok: "Buka" }); if (!sec) return null;
  try { return await VAULT.openBackup({ wPass: unb64o(d.wPass), wRec: unb64o(d.wRec), iv: unb64(d.iv), c: unb64(d.c) }, sec); } catch (e) { return null; }
}

/* ---- tentang & laporkan masalah ---- */
function renderAbout() {
  const mail = devOk(KEU.email) ? KEU.email : "";
  const info = `Versi ${KEU.versi} (${BUILD}) · ${plat === "ios" ? "iPhone/iPad" : plat === "and" ? "Android" : "Desktop"} · ${isStandaloneMode() ? "terpasang" : "browser"}`;
  const body = encodeURIComponent(`Halo, saya ingin melaporkan masalah di Keuanganku.\n\nApa yang terjadi:\n\nLangkah sebelum masalah muncul:\n\n---\n${info}\nPerangkat: ${navigator.userAgent}\n(Tidak ada data keuangan yang ikut terkirim.)`);
  $("about").innerHTML = `<b>Keuanganku v${esc(KEU.versi)}</b><br>Dibuat oleh ${esc(devOk(KEU.nama) ? KEU.nama : "pengembang Keuanganku")}. ${esc(info)}.<div class="bts">${mail ? `<a href="mailto:${esc(mail)}?subject=${encodeURIComponent("Laporan masalah Keuanganku v" + KEU.versi)}&body=${body}">Laporkan masalah</a><a href="mailto:${esc(mail)}?subject=${encodeURIComponent("Saran untuk Keuanganku")}">Kirim saran</a>` : ""}<a href="privacy.html" target="_blank" rel="noopener">Kebijakan privasi</a><a href="terms.html" target="_blank" rel="noopener">Syarat</a></div>`;
}
/* ---- resi dari screenshot / dibagikan dari aplikasi lain ---- */
async function flashReadImage(file) {
  $("flPh").hidden = false; $("flPhT").textContent = "Membaca resi di HP…"; flash.photo = null;
  try {
    const src = await prepImage(file, 2000); flash.phash = dhash(src); flash.photo = await smallPhoto(src);
    $("flImg").src = URL.createObjectURL(flash.photo);
    let r = null; try { r = await readImage(src, (c, t) => { $("flPhT").textContent = t; }, () => true); } catch (e) { r = null; }
    if (r && r.ok && r.items[0]) { const it = r.items[0]; flash.type = it.type === "in" ? "in" : "out"; $("flAmt").value = String(it.amount); flash.cat = it.cat; if (it.note) $("flNote").value = it.note; flash.refh = it.refh || null;
      $("flPhT").textContent = (it.confidence === "tinggi" ? "Terbaca ✓" : "Terbaca, mohon dicek") + " · " + (flash.type === "in" ? "pemasukan" : "pengeluaran"); }
    else $("flPhT").textContent = "Belum terbaca otomatis. Ketik nominalnya; foto tetap disimpan.";
  } catch (e) { $("flPhT").textContent = "Gambar tidak bisa dibuka. Ketik nominalnya manual."; }
  renderFlash();
}
function flashClearPhoto() { flash.photo = null; flash.phash = null; flash.refh = null; $("flPh").hidden = true; $("flImg").removeAttribute("src"); }
$("flFile").addEventListener("change", e => { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (f) flashReadImage(f); });
$("flPhX").onclick = flashClearPhoto;
async function flashFromShare() {
  let items = [];
  try { const c = await caches.open("keuanganku-share"); for (const k of await c.keys()) { const r = await c.match(k); items.push({ k, type: r.headers.get("Content-Type") || "", blob: await r.blob() }); await c.delete(k); } } catch (e) {}
  showFlash();
  const imgs = items.filter(x => /^image\//.test(x.type)), txt = items.find(x => /^text\//.test(x.type));
  flash.queue = imgs.slice(1).map(x => x.blob);
  if (imgs[0]) await flashReadImage(imgs[0].blob);
  else if (txt) { const t = await txt.blob.text(), r = parseReceipt(t, todayStr());
    if (r.ok) { flash.type = r.type === "in" ? "in" : "out"; $("flAmt").value = String(r.amount); flash.cat = r.cat; if (r.note) $("flNote").value = r.note; $("flDone").textContent = "Dibaca dari teks resi · periksa lalu Simpan"; }
    else $("flDone").textContent = "Teks resi belum terbaca. Ketik nominalnya."; renderFlash(); }
  if (flash.queue.length) $("flDone").textContent = `Resi 1 dari ${flash.queue.length + 1}`;
}
/* ================= peringkat, review & saran ================= */
let MK = null;
const MK_DEFAULT = { gold: { value: 2485000, date: "2026-12-11" }, asOf: "2026-12-22", biRate: { value: 6.25, prev: 6.0, date: "2026-12-16", hikesThisYear: 5, startOfYear: 4.75 }, inflation: { value: 3.01, period: "November 2026" }, sbn10y: { value: 8.03, date: "2026-12-14", note: "" }, usdidr: { value: 18423, date: "2026-12-18" }, wage: { mean: 3420000, period: "Agustus 2026" }, expenditure: { mean: 1657281, gini: 0.368, period: "Maret 2026" }, wealth: { medianUSD: 4819, meanUSD: 17457, source: "UBS Global Wealth Databook" }, sources: [] };
async function loadMarket() {
  try { const c = await DB.getMeta("market"); if (c && c.asOf) MK = c; } catch (e) {}
  if (!MK) MK = MK_DEFAULT; if (!MK.gold) MK.gold = MK_DEFAULT.gold;
  try { const r = await fetch("market.json", { cache: "no-cache" }); if (r.ok) { const j = await r.json(); if (j && j.asOf && (!MK.asOf || j.asOf >= MK.asOf)) { MK = j; DB.setMeta("market", j).catch(() => {}); } } } catch (e) {}
  render();
}
// distribusi lognormal: persentil dari nilai x
const erf = x => { const t = 1 / (1 + 0.3275911 * Math.abs(x)); const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y; };
const ncdf = z => 0.5 * (1 + erf(z / Math.SQRT2));
const sigmaFromGini = g => { let lo = 0, hi = 3; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; (2 * ncdf(m / Math.SQRT2) - 1 < g) ? lo = m : hi = m; } return (lo + hi) / 2; };
const pctLogn = (x, median, sigma) => x <= 0 ? 0 : 100 * ncdf(Math.log(x / median) / sigma);
const topTxt = p => { const t = 100 - p; return t < 1 ? "Top 1%" : t <= 50 ? "Top " + Math.max(1, Math.round(t)) + "%" : "Di atas " + Math.round(p) + "%"; };
function monthsData(n) {
  const out = []; for (let k = n - 1; k >= 0; k--) { const d = new Date(now.getFullYear(), now.getMonth() - k, 1); out.push({ key: d.getFullYear() + "-" + pad(d.getMonth() + 1), i: 0, o: 0, cats: {}, rows: [] }); }
  for (const r of tx.values()) { const m = out.find(x => r.date && r.date.startsWith(x.key)); if (!m) continue; m.rows.push(r); if (r.type === "in") m.i += r.amount; else { m.o += r.amount; m.cats[r.cat] = (m.cats[r.cat] || 0) + r.amount; } }
  return out;
}
function avgMonthly(field) { const ms = monthsData(3).filter(m => m.rows.length); if (!ms.length) return 0; return ms.reduce((a, m) => a + m[field], 0) / ms.length; }
function totals() {
  const { kas } = kasNow(); let A = Math.max(0, kas), L = kas < 0 ? -kas : 0, inv = 0, liquid = Math.max(0, kas), hiDebt = 0;
  for (const a of assets.values()) { if (a.kind === "utang") { L += a.value; if (["kartu", "paylater", "pinjaman"].includes(a.type)) hiDebt += a.value; } else { A += a.value; if (["invest", "emas"].includes(a.type)) inv += a.value; if (["bank", "ewallet"].includes(a.type)) liquid += a.value; } }
  return { A, L, net: A - L, inv, liquid, hiDebt, kas };
}
function badges() {
  if (!MK) return [];
  const T = totals(), inc = avgMonthly("i"), exp = avgMonthly("o"), out = [];
  const usd = MK.usdidr.value, med = MK.wealth.medianUSD * usd, sW = Math.sqrt(2 * Math.log(MK.wealth.meanUSD / MK.wealth.medianUSD));
  const sI = sigmaFromGini(MK.expenditure.gini || 0.368);
  if (T.net > 0) { const p = pctLogn(T.net, med, sW); out.push({ k: "aset", t: "Total aset bersih", v: topTxt(p), p, d: `Lebih besar dari ±${Math.round(p)}% orang dewasa Indonesia (perkiraan).`, c: ["#1fbfae", "#0e6b72"] }); }
  if (inc > 0) { const medW = MK.wage.mean / Math.exp(sI * sI / 2), p = pctLogn(inc, medW, sI); out.push({ k: "inc", t: "Pemasukan / bulan", v: topTxt(p), p, d: `Dibanding upah pekerja, rata-rata ${rpS(MK.wage.mean)} (perkiraan, data BPS).`, c: ["#4a5cff", "#2a1f9e"] }); }
  if (exp > 0) { const medE = MK.expenditure.mean / Math.exp(sI * sI / 2), p = pctLogn(exp, medE, sI); out.push({ k: "exp", t: "Pengeluaran / bulan", v: "Di atas " + Math.round(p) + "%", p, d: `Pengeluaran per orang rata-rata nasional ${rpS(MK.expenditure.mean)}.`, c: ["#ff7a5c", "#a22a1c"] }); }
  if (inc > 0) { const sr = (inc - exp) / inc * 100; const lvl = sr >= 30 ? "Sangat baik" : sr >= 20 ? "Baik" : sr >= 10 ? "Cukup" : sr >= 0 ? "Rendah" : "Defisit"; out.push({ k: "sav", t: "Rasio menabung (3 bln)", v: Math.round(sr) + "%", p: Math.max(0, Math.min(100, sr / 30 * 100)), d: `${lvl}. Patokan umum minimal 20% dari pemasukan.`, c: sr >= 20 ? ["#ffc23d", "#b36b00"] : ["#8a7cff", "#4a3cb8"] }); }
  { const G = ageCompare(); if (G && G.net > 0) out.splice(1, 0, { k: "agew", t: "Aset vs usia " + G.grp, v: topTxt(G.w.p), p: G.w.p, d: `Di atas ±${Math.round(G.w.p)}% orang seusiamu (perkiraan).`, c: ["#0e8a7e", "#1b4fd8"] });
    if (G && G.n) out.splice(G.net > 0 ? 3 : 2, 0, { k: "agei", t: "Pemasukan vs usia " + G.grp, v: topTxt(G.n.p), p: G.n.p, d: `Rata-rata pekerja seusiamu ±${rpS(G.n.mean)}/bln.`, c: ["#2a1f9e", "#6a2bb2"] }); }
  if (T.A > 0) { const ir = T.inv / T.A * 100; out.push({ k: "inv", t: "Porsi investasi", v: Math.round(ir) + "%", p: Math.min(100, ir), d: T.inv ? `${rpS(T.inv)} di investasi & emas dari total aset.` : "Belum ada aset investasi tercatat.", c: ["#c06bff", "#6a2bb2"] }); }
  return out;
}
function renderBadges() {
  const b = badges(), B = k => b.find(x => x.k === k), G = ageCompare(), grp = G ? G.grp : null;
  const T = totals(), inc = avgMonthly("i"), exp = avgMonthly("o");
  const pill = (lbl, x) => x ? `<div class="posP"><span>${esc(lbl)}</span><b>${esc(x.v)}</b><div class="posB"><i style="width:${Math.max(3, Math.min(100, x.p))}%"></i></div></div>` : `<div class="posP off"><span>${esc(lbl)}</span><b>–</b><div class="posB"></div></div>`;
  const rows = [];
  if (T.net > 0 || B("aset")) rows.push({ ic: "invest", c: "#43d6c9", t: "Total aset", v: rpS(Math.max(0, T.net)), a: B("aset"), s: B("agew") });
  if (inc > 0) rows.push({ ic: "down", c: "#8fa2ff", t: "Pemasukan / bulan", v: rpS(inc), a: B("inc"), s: B("agei") });
  if (inc > 0) { const sr = Math.round((inc - exp) / inc * 100), ir = T.A > 0 ? Math.round(T.inv / T.A * 100) : 0;
    rows.push({ ic: "target", c: "#ffc23d", t: "Menabung & investasi", v: "3 bulan terakhir", sav: { sr, ir, inv: T.inv } }); }
  $("achSec").hidden = !rows.length;
  $("ach").innerHTML = rows.map(r => `<div class="posR"><div class="posH"><i style="background:${r.c}26;color:${r.c}"><svg><use href="#i-${r.ic}"/></svg></i><b>${esc(r.t)}</b><span>${esc(r.v)}</span></div>` +
    (r.sav ? `<div class="posG">${pill("Disisihkan", { v: r.sav.sr + "%", p: Math.max(0, r.sav.sr) / 30 * 100 })}${pill("Di investasi", { v: r.sav.ir + "%", p: r.sav.ir })}</div><p class="posN">${r.sav.sr >= 20 ? "Di atas patokan umum 20% dari pemasukan." : "Patokan umum: sisihkan minimal 20% dari pemasukan."}</p>`
      : `<div class="posG">${pill("Indonesia", r.a)}${pill(grp ? "Seusia " + grp : "Seusia", r.s)}</div>`) + `</div>`).join("");
}
let notifShown = false;
async function maybeNotify() {
  if (notifShown || !ready || !MK) return; notifShown = true;
  const b = badges().filter(x => ["agew", "aset", "inc", "agei"].includes(x.k) && x.p >= 50);
  const sav = badges().find(x => x.k === "sav"); if (sav && parseInt(sav.v) >= 20) b.push(sav);
  if (!b.length) return;
  const rank = { agew: 5, aset: 3, agei: 2.5, inc: 2, sav: 1 };
  const best = b.sort((a, c) => rank[c.k] - rank[a.k] || c.p - a.p)[0];
  const key = best.k + ":" + best.v; let last = null; try { last = await DB.getMeta("lastNotif"); } catch (e) {}
  if (last === key) return;
  const ag = ageNow();
  const msg = best.k === "agew" ? [`Selamat! Di usia ${ag}, aset bersihmu ${best.v.replace("Top", "masuk top").replace("Di atas", "di atas")} orang seusiamu`, (() => { const G = ageCompare(); return G && G.net > G.w.mean ? `Banyak orang seusiamu masih di bawahmu. Kamu di atas rata-rata mereka semua (${String((G.net / G.w.mean).toFixed(1)).replace(".", ",")}× rata-rata, perkiraan)!` : `Banyak orang seusiamu masih di bawahmu (±${Math.round(best.p)}% dari mereka, perkiraan). Pertahankan!`; })()]
    : best.k === "agei" ? [`Pemasukanmu ${best.v.replace("Top", "masuk top")} di antara pekerja seusiamu`, `Di atas ±${Math.round(best.p)}% pekerja usia ${ag} (perkiraan dari data BPS).`]
    : best.k === "aset" ? ["Selamat! Total aset bersihmu " + best.v.replace("Top", "masuk top"), "Lebih besar dari ±" + Math.round(best.p) + "% orang dewasa Indonesia (perkiraan)."]
    : best.k === "inc" ? ["Pemasukanmu " + best.v.replace("Top", "masuk top"), "Di atas ±" + Math.round(best.p) + "% pekerja Indonesia (perkiraan)."]
    : ["Mantap! Kamu menabung " + best.v + " dari pemasukan", "Di atas patokan umum 20%. Pertahankan!"];
  document.querySelector("#notif .nIc").innerHTML = celi("cheer"); $("notifT").textContent = msg[0]; $("notifS").textContent = msg[1]; $("notif").hidden = false;
  DB.setMeta("lastNotif", key).catch(() => {});
}
const COFFEE = /\b(kopi|coffee|starbucks|janji jiwa|kenangan|fore|point coffee|tomoro|kopken|chatime|mixue|boba|latte|americano)\b/i;
const DELIV = /\b(gofood|go-food|grabfood|shopeefood)\b/i;
const ADV_IC = { good: "shield", warn: "bulb", bad: "alert", info: "chart" };
// perkiraan bunga tahunan bila tidak diisi (untuk mengurutkan saja)
const RATE_GUESS = { paylater: 36, pinjaman: 30, kartu: 24, cicilan: 11, utanglain: 15 };
const HIGH_RATE = 12; // %/tahun: di atas ini dianggap utang mahal
function debts() {
  return [...assets.values()].filter(a => a.kind === "utang").map(a => ({ ...a, r: a.rate || RATE_GUESS[a.type] || 15, guessed: !a.rate }));
}
const pctTxt = v => Math.round(v) + "%";
const nm = a => a.name || (KMAP[a.type] || {}).nm || "Utang";
function advice() {
  const ms = monthsData(4), cur = ms[3], prev = ms[2], T = totals(), A = [];
  const day = now.getDate(), nd = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const inc = avgMonthly("i") || cur.i, exp = avgMonthly("o") || cur.o, surplus = inc - exp;
  if (!tx.size && !assets.size) return [{ lv: "info", t: "Mulai catat dulu", d: "Saran muncul otomatis setelah ada catatan pemasukan, pengeluaran, aset atau utang." }];
  const D = debts(), installments = D.reduce((a, d) => a + (d.monthly || 0), 0), dti = inc ? installments / inc * 100 : 0;
  const pricey = D.filter(d => d.r >= HIGH_RATE);
  // 1. arus kas
  if (inc && cur.o > (cur.i || inc)) A.push({ lv: "bad", t: "Bulan ini pengeluaran lebih besar", d: `Selisih dengan pemasukan <strong>${esc(rp(cur.o - (cur.i || inc)))}</strong>. Tahan belanja non-pokok sampai gajian.` });
  // 2. cicilan terlalu besar
  if (installments && inc) {
    if (dti > 30) {
      const target = inc * 0.3, cut = installments - target;
      const quick = [...D].filter(d => d.monthly).sort((a, b) => (b.monthly / b.value) - (a.monthly / a.value))[0];
      A.push({ lv: dti > 45 ? "bad" : "warn", t: `Cicilan ${pctTxt(dti)} dari pemasukan`, d: `Batas sehat ≤30%. Turunkan ±<strong>${esc(rpS(cut))}/bln</strong>${quick ? `: lunasi ${esc(nm(quick))} untuk membebaskan ${esc(rpS(quick.monthly))}/bln` : ""}, stop cicilan baru, atau minta perpanjangan tenor.` });
    } else A.push({ lv: "good", t: `Cicilan ${pctTxt(dti)} dari pemasukan`, d: "Masih di bawah batas sehat 30%." });
  }
  // 3. urutan pelunasan
  if (D.length >= 2) {
    const ord = [...D].sort((a, b) => b.r - a.r || a.value - b.value);
    const top = ord[0], months = surplus > 0 ? Math.ceil(top.value / surplus) : 0;
    A.push({ lv: "warn", ic: "alert", t: "Urutan pelunasan utang", d: `Bayar minimum semua, lalu kerahkan sisa dana ke nomor 1 (bunga tertinggi).${months ? ` Dengan sisa ±${esc(rpS(surplus))}/bln, nomor 1 lunas ±${months} bln.` : ""}`,
      list: ord.slice(0, 5).map(d => `${esc(nm(d))}: ${esc(rpS(d.value))}${d.guessed ? "" : ` · ${esc(String(d.r).replace(".", ","))}%/th`}`), foot: ord.some(d => d.guessed) ? "Urutan memakai perkiraan bunga untuk utang yang bunganya belum diisi." : "" });
  } else if (D.length === 1 && pricey.length) {
    const d = D[0], months = surplus > 0 ? Math.ceil(d.value / surplus) : 0;
    A.push({ lv: "warn", ic: "alert", t: `Lunasi ${esc(nm(d))} lebih cepat`, d: `Bunganya ${d.guessed ? "umumnya" : ""} ±${esc(String(d.r).replace(".", ","))}%/th, lebih mahal dari imbal hasil tabungan atau obligasi.${months ? ` Dengan sisa dana ±${esc(rpS(surplus))}/bln bisa lunas ±${months} bln.` : ""}` });
  }
  // 4. utang mahal vs investasi
  const priceySum = pricey.reduce((a, d) => a + d.value, 0);
  if (priceySum && T.inv > 0) A.push({ lv: "bad", t: "Ada investasi, tapi utang mahal belum lunas", d: `Investasi ${esc(rpS(T.inv))} vs utang berbunga tinggi ${esc(rpS(priceySum))}. Pertimbangkan mencairkan sebagian investasi untuk melunasinya: bunga utang hampir pasti lebih besar dari imbal hasil investasi.` });
  // 5. dana darurat
  if (exp > 0) { const cover = T.liquid / exp; if (cover < 3) A.push({ lv: cover < 1 ? "bad" : "warn", ic: "shield", t: `Dana darurat ${cover.toFixed(1).replace(".", ",")}× pengeluaran`, d: `Targetkan 3–6× (${esc(rpS(exp * 3))}–${esc(rpS(exp * 6))}) di tabungan atau reksa dana pasar uang.` }); else A.push({ lv: "good", ic: "shield", t: `Dana darurat aman (${cover.toFixed(1).replace(".", ",")}×)`, d: "Sudah menutup lebih dari 3 bulan pengeluaran." }); }
  // 6. menabung
  if (inc > 0) { const sr = surplus / inc * 100; if (sr >= 20) A.push({ lv: "good", t: `Menabung ${pctTxt(sr)} dari pemasukan`, d: pricey.length ? "Bagus. Arahkan kelebihannya ke pelunasan utang mahal dulu." : "Bagus, di atas patokan 20%." }); else if (sr >= 0) A.push({ lv: "warn", t: `Menabung baru ${pctTxt(sr)}`, d: `Sisihkan minimal 20% (${esc(rpS(inc * 0.2))}) begitu gajian, sebelum belanja.` }); }
  // 7. anggaran
  if (budget > 0 && cur.o > 0) { const proj = cur.o / day * nd; if (proj > budget) A.push({ lv: "bad", t: "Diproyeksi lewat anggaran", d: `Laju sekarang menuju ${esc(rpS(proj))}. Batasi sisa bulan ini ±${esc(rpS(Math.max(0, budget - cur.o) / Math.max(1, nd - day + 1)))}/hari.` }); }
  // 8. kebiasaan
  const cof = cur.rows.filter(r => r.type === "out" && COFFEE.test(r.note || "")), cofSum = cof.reduce((a, r) => a + r.amount, 0);
  if (cof.length >= 3 || cofSum >= 150000) A.push({ lv: "warn", ic: "coffee", t: "Kurangi kopi", d: `${cof.length}× (${esc(rpS(cofSum))}) bulan ini. Separuhnya saja hemat ±${esc(rpS(cofSum / day * 365 / 2))} setahun.` });
  const del = cur.rows.filter(r => r.type === "out" && DELIV.test(r.note || "")), delSum = del.reduce((a, r) => a + r.amount, 0);
  if (del.length >= 4) A.push({ lv: "warn", t: "Kurangi pesan antar", d: `${del.length}× (${esc(rpS(delSum))}) bulan ini. Ongkir & biaya layanan bisa 20–30% dari harga.` });
  if (cur.o > 0) {
    const share = c => (cur.cats[c] || 0) / cur.o * 100;
    if (share("makan") > 40) A.push({ lv: "warn", t: `Makan ${pctTxt(share("makan"))} dari pengeluaran`, d: `Coba batas ${esc(rpS(Math.round(cur.cats.makan / day * 0.8 / 5000) * 5000))}/hari dan bawa bekal.` });
    if (share("belanja") > 30) A.push({ lv: "warn", t: `Belanja ${pctTxt(share("belanja"))} dari pengeluaran`, d: "Tunda checkout 48 jam untuk barang yang bukan kebutuhan." });
    if (share("hiburan") > 15) A.push({ lv: "warn", t: `Hiburan ${pctTxt(share("hiburan"))}`, d: "Hentikan langganan yang jarang dipakai." });
    for (const c in cur.cats) { const p0 = prev.cats[c] || 0, proj = cur.cats[c] / day * nd; if (p0 > 100000 && proj > p0 * 1.5 && c !== "lain") A.push({ lv: "warn", t: `${(CMAP[c] || {}).nm || c} naik ${Math.round((proj / p0 - 1) * 100)}%`, d: `Diperkirakan ${esc(rpS(proj))} bulan ini vs ${esc(rpS(p0))} bulan lalu.` }); }
    if (share("lain") > 25) A.push({ lv: "info", t: "Banyak pengeluaran “Lainnya”", d: "Beri kategori agar analisis lebih akurat." });
  }
  const order = { good: 0, bad: 1, warn: 2, info: 3 };
  { const ag = ageAdvice(); if (ag) A.push({ lv: ag.lv, t: ag.t, d: ag.x }); }
  return A.length ? A.sort((a, b) => order[a.lv] - order[b.lv]) : [{ lv: "good", t: "Keuanganmu sehat", d: "Tidak ada yang perlu dikhawatirkan bulan ini. Pertahankan!" }];
}
function investAdvice() {
  if (!MK) return [];
  const T = totals(), exp = avgMonthly("o"), inc = avgMonthly("i"), out = [], b = MK.biRate;
  const pricey = debts().filter(d => d.r >= HIGH_RATE), real = MK.sbn10y.value - MK.inflation.value, rising = b.value > b.prev;
  const f = v => String(v).replace(".", ",");
  let ready = true;
  if (pricey.length) { ready = false; out.push({ lv: "bad", t: "Tahan investasi baru dulu", d: `Selesaikan ${esc(pricey.map(nm).join(", "))} dulu. Bunganya (±${f(Math.round(Math.max(...pricey.map(d => d.r))))}%/th) jauh di atas yield SBN ${f(MK.sbn10y.value)}%.` }); }
  if (exp > 0 && T.liquid < exp * 3) { ready = false; out.push({ lv: "warn", ic: "shield", t: "Lengkapi dana darurat dulu", d: `Kurang ±${esc(rpS(exp * 3 - T.liquid))} menuju 3× pengeluaran.` }); }
  out.push({ lv: "info", ic: "chart", t: rising ? "Bunga naik: obligasi negara menarik" : "Kondisi bunga saat ini", d: `BI-Rate ${f(b.value)}%${rising ? ` (naik ${Math.round((b.value - b.prev) * 100)} bps${b.hikesThisYear ? ", " + b.hikesThisYear + "× tahun ini" : ""})` : ""}, yield SBN 10 th ±${f(MK.sbn10y.value)}%, inflasi ${f(MK.inflation.value)}%. Imbal hasil riil ±${real.toFixed(1).replace(".", ",")}%.` });
  if (ready) {
    if (rising) {
      out.push({ lv: "good", t: "SBR/ST: kupon ikut naik", d: "SBN ritel kupon mengambang dengan kupon minimal. Mulai Rp1 juta saat masa penawaran." });
      out.push({ lv: "good", t: "ORI/SR: kunci yield tinggi", d: "Kupon tetap; paling aman disimpan sampai jatuh tempo karena harganya bisa turun bila yield terus naik." });
    } else out.push({ lv: "good", t: "Obligasi kupon tetap", d: "Menguntungkan bila bunga cenderung turun karena harganya ikut naik." });
    if (T.A > 0) { const ir = T.inv / T.A * 100; out.push({ lv: ir < 10 ? "warn" : "good", t: `Porsi investasi ${pctTxt(ir)} dari aset`, d: ir < 10 ? `Mulai rutin ±${esc(rpS(Math.max(100000, Math.round(inc * 0.1 / 50000) * 50000)))}/bln (10% pemasukan).` : "Jaga sebaran antara obligasi, reksa dana/saham dan emas." }); }
  } else out.push({ lv: "info", t: "Sambil menunggu", d: "Simpan dana di tabungan atau reksa dana pasar uang: likuid, risiko rendah, imbal hasil ikut naik bersama BI-Rate." });
  return out;
}
function advHTML(list) { return list.map(a => `<div class="adv ${a.lv}"><div class="ai"><svg><use href="#i-${a.ic || ADV_IC[a.lv]}"/></svg></div><div><b>${a.t}</b><p>${a.d}</p>${a.list ? "<ol>" + a.list.map(x => "<li>" + x + "</li>").join("") + "</ol>" : ""}${a.foot ? '<p style="font-size:12.5px;margin-top:6px">' + esc(a.foot) + "</p>" : ""}</div></div>`).join(""); }
function renderReview() {
  const adv = advice(), inv = investAdvice();
  $("adv").innerHTML = advHTML(adv); $("advCnt").textContent = adv.length + " poin";
  $("inv").innerHTML = advHTML(inv);
  // skor sederhana
  const sc = healthScore(); renderAge();
  $("scoreN").textContent = sc; $("scoreArc").setAttribute("stroke-dasharray", sc + " " + (100 - sc));
  $("scoreArc").setAttribute("stroke", sc >= 65 ? "#8ff5ec" : sc >= 45 ? "#ffd84d" : "#ffb38a");
  $("scoreT").textContent = hLbl(sc); $("revCeli").innerHTML = celi(!tx.size ? "wave" : sc >= 65 ? "happy" : sc >= 45 ? "smile" : "cheerup");
  const HP = healthParts(); $("hParts").innerHTML = HP ? HP.map(([n, v, mx]) => `<div class="hpart"><span>${esc(n)}</span><div class="bar"><i style="width:${Math.max(3, v / mx * 100)}%"></i></div><b>${Math.round(v)}/${mx}</b></div>`).join("") : "";
  $("scoreS").textContent = !tx.size ? "Catat pemasukan & pengeluaran untuk melihat skor." : adv.filter(a => a.lv === "good").length + " hal sudah bagus, " + adv.filter(a => a.lv === "bad" || a.lv === "warn").length + " langkah berikutnya untuk naik level.";
  if (MK) {
    const b = MK.biRate;
    const mkAge = Math.floor((new Date(todayStr()) - new Date(MK.asOf)) / 864e5);
    $("mkAsOf").textContent = "data per " + MK.asOf.split("-").reverse().join("/") + (mkAge > 45 ? " · sudah " + mkAge + " hari, saran bersifat umum" : ""); $("mkAsOf").classList.toggle("mkOld", mkAge > 45);
    const cells = [["BI-Rate", String(b.value).replace(".", ",") + "%", b.value > b.prev ? ["up", "▲ " + Math.round((b.value - b.prev) * 100) + " bps"] : b.value < b.prev ? ["dn", "▼ " + Math.round((b.prev - b.value) * 100) + " bps"] : ["", "tetap"]],
      ["Yield SBN 10 th", String(MK.sbn10y.value).replace(".", ",") + "%", ["", "per " + MK.sbn10y.date.split("-").reverse().slice(0, 2).join("/")]],
      ["Inflasi", String(MK.inflation.value).replace(".", ",") + "%", ["", MK.inflation.period]],
      ["Rupiah / USD", "Rp" + MK.usdidr.value.toLocaleString("id-ID"), ["", "JISDOR " + MK.usdidr.date.split("-").reverse().slice(0, 2).join("/")]]];
    $("mk").innerHTML = cells.map(([n, v, [cl, s2]]) => `<div><small>${esc(n)}</small><b>${esc(v)}</b><span class="${cl}">${esc(s2)}</span></div>`).join("");
    $("srcList").innerHTML = (MK.sources || []).map(([t, u]) => /^https:\/\//.test(u) ? `<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a></li>` : `<li>${esc(t)}</li>`).join("");
  }
}

let SAMPLE = null, SLIM = null;
const ERRTXT = c => ({ not_granted: "Izin untuk Celi belum diberikan.", sampling_disabled: "Celi belum bisa dipakai di akun ini.", timeout: "Celi butuh waktu terlalu lama. Coba lagi sebentar lagi.", rate_limited: "Terlalu sering, coba lagi sebentar lagi.", session_expired: "Sesi habis, masuk lagi ke Claude.", invalid_json: "Jawaban Claude tidak terbaca, coba lagi.", refused: "Claude tidak bisa memproses ini." }[c] || "Celi gagal terhubung. Coba lagi.");

/* ================= lembar tambah / ubah ================= */
let edit = null, ttype = "out", tcat = "makan";
let photoBlob = null, photoChanged = false, photoUrl = null;

function pickHTML(list, cur, lbl) {
  const c = list.find(x => x[0] === cur) || list[0];
  return `<label class="pick"><i style="background:${c[2]}">${ico(c[0])}</i><select aria-label="${lbl}">${list.map(([id, nm]) => `<option value="${id}"${id === c[0] ? " selected" : ""}>${esc(nm)}</option>`).join("")}</select><svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></label>`;
}
function setType(t) {
  ttype = t;
  for (const b of document.querySelectorAll(".seg button")) b.classList.toggle("on", b.dataset.t === t);
  if (!CMAP[tcat] || CMAP[tcat].t !== t) tcat = CATS[t][0][0];
  $("chips").innerHTML = pickHTML(CATS[t], tcat, "Kategori");
}
$("quick").innerHTML = [10000, 50000, 100000, 500000].map(v => `<button type="button" data-q="${v}">+${rpS(v)}</button>`).join("");

function showAttach() {
  if (photoUrl) { URL.revokeObjectURL(photoUrl); photoUrl = null; }
  $("att").hidden = !photoBlob;
  if (photoBlob) { photoUrl = URL.createObjectURL(photoBlob); $("attImg").src = photoUrl; }
}
async function openSheet(id, focus = true) {
  edit = id || null; const r = id ? tx.get(id) : null;
  $("shT").textContent = r ? "Ubah transaksi" : "Tambah transaksi";
  $("del").hidden = !r; $("err").textContent = ""; resetScan(); $("paste").hidden = true;
  tcat = r ? r.cat : "belanja";
  setType(r ? r.type : "out");
  $("amount").value = r ? r.amount.toLocaleString("id-ID") : "";
  $("note").value = r ? r.note || "" : "";
  const isNow = ym[0] === now.getFullYear() && ym[1] === now.getMonth();
  $("date").value = r ? r.date : (isNow ? todayStr() : ym[0] + "-" + pad(ym[1] + 1) + "-01");
  photoBlob = null; photoChanged = false; showAttach();
  $("rep").checked = !!(r && r.rid && recur.some(x => x.id === r.rid));
  $("attStar").setAttribute("aria-pressed", !!(r && r.keep)); $("attStar").textContent = r && r.keep ? "★" : "☆";
  $("attTxt").textContent = photoKeep === "none" ? "Dipakai untuk membaca, tidak disimpan" : "Foto bukti terlampir"; $("attStar").hidden = photoKeep === "none";
  $("ov").classList.add("on");
  if (r && r.photo) { try { photoBlob = (await DB.getPhoto(r)) || null; } catch (e) {} showAttach(); }
  if (!r && focus) setTimeout(() => $("amount").focus(), 60);
}
function closeSheet() { $("ov").classList.remove("on"); edit = null; resetScan(); photoBlob = null; showAttach(); }

let undo = null, tt = 0;
function toast(msg, fn) {
  $("toastT").textContent = msg; undo = fn || null; $("toastB").hidden = !fn;
  $("toast").classList.add("on"); clearTimeout(tt); tt = setTimeout(() => { $("toast").classList.remove("on"); undo = null; }, 5000);
}
function openBudget() { $("bAmt").value = budget ? budget.toLocaleString("id-ID") : ""; $("ovB").classList.add("on"); setTimeout(() => $("bAmt").focus(), 60); }

/* ================= pindai bukti (OCR di perangkat) ================= */
let ocrWorker = null, ocrLoading = null, scanSeq = 0, scanUrl = null;
function scanState(cls, title, sub, pct) {
  $("scanRow").hidden = false; const st = $("scanSt"); st.className = "scanSt " + (cls || "");
  st.innerHTML = "<b></b><span></span>" + (pct != null ? '<div class="prog"><i></i></div>' : "");
  st.children[0].textContent = title; st.children[1].textContent = sub || "";
  if (pct != null) st.querySelector(".prog i").style.width = Math.round(pct * 100) + "%";
}
function resetScan() {
  scanSeq++;
  if (scanUrl) { URL.revokeObjectURL(scanUrl); scanUrl = null; }
  $("scanRow").hidden = true; $("scanImg").removeAttribute("src"); $("photo").value = "";
}
let progCb = null;
function loadOCR() {
  if (ocrWorker) return Promise.resolve(ocrWorker);
  if (ocrLoading) return ocrLoading;
  ocrLoading = (async () => {
    if (!window.Tesseract) await new Promise((res, rej) => { const s = document.createElement("script"); s.src = "vendor/tesseract.min.js"; s.onload = res; s.onerror = () => rej(new Error("nolib")); document.head.appendChild(s); });
    const w = await Tesseract.createWorker(["ind", "eng"], 1, {
      workerPath: "vendor/worker.min.js", corePath: "vendor/", langPath: "vendor/lang",
      workerBlobURL: false, gzip: true, cacheMethod: "none",
      logger: m => { if (progCb && typeof m.progress === "number") progCb(m); }
    });
    await w.setParameters({ preserve_interword_spaces: "1" });
    ocrWorker = w; return w;
  })();
  ocrLoading.catch(() => { ocrLoading = null; });
  return ocrLoading;
}
// Siapkan gambar: perkecil, abu-abu, balik warna bila latar gelap (screenshot mode gelap)
async function prepImage(file, maxSide) {
  const bm = await createImageBitmap(file);
  const k = Math.min(1, maxSide / Math.max(bm.width, bm.height));
  const c = document.createElement("canvas"); c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k);
  const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(bm, 0, 0, c.width, c.height); bm.close && bm.close();
  return c;
}
function ocrCanvas(src) {
  const c = document.createElement("canvas"); c.width = src.width; c.height = src.height;
  const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(src, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data; let sum = 0;
  for (let i = 0; i < p.length; i += 4) { const y = (p[i] * 299 + p[i + 1] * 587 + p[i + 2] * 114) / 1000; p[i] = p[i + 1] = p[i + 2] = y; sum += y; }
  if (sum / (p.length / 4) < 110) for (let i = 0; i < p.length; i += 4) p[i] = p[i + 1] = p[i + 2] = 255 - p[i];
  g.putImageData(d, 0, 0); return c;
}
const toBlob = (c, q) => new Promise(r => c.toBlob(r, "image/jpeg", q));

/* ---------- deteksi bukti ganda ---------- */
function dhash(canvas) {
  const c = document.createElement("canvas"); c.width = 9; c.height = 8; const g = c.getContext("2d", { willReadFrequently: true });
  g.drawImage(canvas, 0, 0, 9, 8); const d = g.getImageData(0, 0, 9, 8).data; let bits = "";
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const i = (y * 9 + x) * 4, j = i + 4; const a = d[i] + d[i + 1] + d[i + 2], b = d[j] + d[j + 1] + d[j + 2]; bits += a > b ? "1" : "0"; }
  let hex = ""; for (let k = 0; k < 64; k += 4) hex += parseInt(bits.slice(k, k + 4), 2).toString(16); return hex;
}
const hamming = (a, b) => { let n = 0; for (let i = 0; i < 16; i++) { let x = parseInt(a[i], 16) ^ parseInt(b[i], 16); while (x) { n += x & 1; x >>= 1; } } return n; };
const fnv = str => { let h = 0x811c9dc5; for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); };
const refKey = ref => { const t = String(ref || "").replace(/[^0-9a-z]/gi, "").toUpperCase(); return t.length >= 6 ? fnv(t) : null; };
const words = s => new Set(String(s || "").toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length >= 3 && !["transfer", "via", "dari", "untuk", "pembayaran", "qris"].includes(w)));
const noteSim = (a, b) => { const A = words(a), B = words(b); if (!A.size || !B.size) return !A.size && !B.size; for (const w of A) if (B.has(w)) return true; return false; };
function findDup(it, ph, skipIds) {
  for (const r of tx.values()) {
    if (skipIds && skipIds.has(r.id)) continue;
    if (it.refh && r.refh && it.refh === r.refh) return r;
    if (ph && r.phash && hamming(ph, r.phash) <= 5 && (!it.amount || r.amount === it.amount)) return r;
    if (it.amount && r.amount === it.amount && r.date === it.date && r.type === it.type && noteSim(r.note, it.note)) return r;
  }
  return null;
}
const fmtDate = d => { if (!d) return "-"; const [y, m, dd] = d.split("-").map(Number); return dd + " " + MON[m - 1].slice(0, 3) + " " + y; };
let askRes = null;
function ask(title, body, dups, q) {
  $("qT").textContent = title; $("qB").textContent = body; $("qQ").textContent = q || "Apakah Anda yakin untuk mengunggahnya kembali?";
  $("qD").hidden = !dups || !dups.length;
  $("qD").innerHTML = (dups || []).slice(0, 3).map(r => `<div><span>${esc(r.note || (CMAP[r.cat] || {}).nm || "Transaksi")} · ${esc(fmtDate(r.date))}</span><b>${esc(rp(r.amount))}</b></div>`).join("") + ((dups || []).length > 3 ? `<div><span>+${dups.length - 3} lainnya</span></div>` : "");
  $("ovQ").classList.add("on"); setTimeout(() => $("qNo").focus(), 50);
  return new Promise(res => { askRes = res; });
}
function answer(v) { $("ovQ").classList.remove("on"); if (askRes) { const r = askRes; askRes = null; r(v); } }
$("qYes").onclick = () => answer(true); $("qNo").onclick = () => answer(false);
$("ovQ").addEventListener("click", e => { if (e.target === $("ovQ")) answer(false); });

let scanMeta = null; // {phash, refh} untuk transaksi di lembar
function applyResult(r, fromPhoto) {
  if (!r.ok) { scanState("bad", "Nominal tidak terbaca", r.reason || "Isi manual saja, foto tetap terlampir."); return; }
  tcat = CMAP[r.cat] && CMAP[r.cat].t === r.type ? r.cat : CATS[r.type][CATS[r.type].length - 1][0];
  setType(r.type);
  $("amount").value = r.amount.toLocaleString("id-ID");
  if (r.date) $("date").value = r.date;
  if (r.note && (fromPhoto || !$("note").value.trim())) $("note").value = r.note;
  $("err").textContent = "";
  const low = r.confidence !== "tinggi";
  scanState(low ? "warn" : "", low ? "Terbaca, mohon dicek" : "Terbaca dari " + (fromPhoto ? "foto" : "teks"), "Periksa jumlah, kategori dan tanggal, lalu Simpan.");
}
function smallPhoto(src) { const sm = document.createElement("canvas"); const k = Math.min(1, 900 / src.width, 2000 / src.height, Math.sqrt(1.1e6 / (src.width * src.height))); sm.width = Math.round(src.width * k); sm.height = Math.round(src.height * k); const g = sm.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(src, 0, 0, sm.width, sm.height); return toBlob(sm, 0.62); }
// baca satu gambar -> {items:[...], error?}
async function readImage(src, onState, seqOk) {
  progCb = m => { if (!seqOk()) return; onState("", m.status === "recognizing text" ? "Membaca teks…" : !ocrWorker ? "Menyiapkan pembaca (sekali saja)…" : "Menyiapkan…", "Membaca langsung di HP", m.progress); };
  try {
    const w = await loadOCR(); const res = await w.recognize(ocrCanvas(src), {}, { blocks: true, text: true });
    const wd = []; for (const b of res.data.blocks || []) for (const pa of b.paragraphs || []) for (const ln of pa.lines || []) for (const x of ln.words || []) wd.push(x);
    const r = parseReceipt(wd.length ? rowsFromWords(wd) : (res.data.text || ""), todayStr());
    return r.ok ? { ok: true, items: [r] } : r;
  } finally { progCb = null; }
}
async function scanFiles(files) {
  files = [...files].filter(f => f && /^image\//.test(f.type || "image/"));
  if (!files.length) return;
  if (files.length === 1) return scan(files[0]);
  // banyak foto -> daftar hasil
  resetScan(); const seq = scanSeq; const all = [];
  for (let i = 0; i < files.length; i++) {
    if (seq !== scanSeq) return;
    scanState("", `Membaca bukti ${i + 1} dari ${files.length}…`, "", (i) / files.length);
    try {
      const src = await prepImage(files[i], 2000), ph = dhash(src), photo = await smallPhoto(src);
      const r = await readImage(src, () => {}, () => seq === scanSeq);
      if (r.ok) r.items.forEach(it => all.push({ ...it, phash: ph, photo, src: i + 1 }));
      else all.push({ fail: true, src: i + 1, reason: r.reason });
    } catch (e) { all.push({ fail: true, src: i + 1, reason: ERRTXT(e && e.code) }); }
  }
  if (seq !== scanSeq) return;
  $("scanRow").hidden = true; closeSheet(); openBatch(all);
}
let batch = [];
function openBatch(items) {
  batch = items.filter(x => !x.fail);
  const fails = items.filter(x => x.fail).length;
  const seen = new Map();
  for (const it of batch) {
    it.dup = findDup(it, it.phash) || null;
    const k = it.refh || (it.amount + "|" + it.date + "|" + it.type + "|" + [...words(it.note)].sort().join(" "));
    if (seen.has(k)) it.dupBatch = true; else seen.set(k, it);
    it.on = !it.dup && !it.dupBatch;
  }
  const nd = batch.filter(x => x.dup || x.dupBatch).length;
  $("sSub").textContent = `${batch.length} transaksi terbaca` + (nd ? `, ${nd} sepertinya sudah pernah dicatat (tidak dicentang)` : "") + (fails ? `, ${fails} foto gagal dibaca` : "") + ". Periksa lalu simpan.";
  $("sList").innerHTML = batch.length ? batch.map((it, i) => { const c = CMAP[it.cat] || CMAP.lain; return `<label class="srow"><input type="checkbox" data-i="${i}" ${it.on ? "checked" : ""}><div class="dot" style="background:${c.c};width:34px;height:34px;border-radius:11px">${ico(it.cat)}</div><div><div class="t">${esc(it.note || c.nm)}</div><div class="s">${esc(fmtDate(it.date))} · ${esc(c.nm)}${it.dup ? ' · <span class="dupt">sudah dicatat</span>' : it.dupBatch ? ' · <span class="dupt">ganda di pindaian ini</span>' : ""}</div></div><div class="a ${it.type}">${it.type === "in" ? "+" : "−"}${esc(rp(it.amount))}</div></label>`; }).join("") : `<div class="empty">Tidak ada transaksi yang terbaca.</div>`;
  updBatch(); $("ovS").classList.add("on");
}
function updBatch() { const n = batch.filter(x => x.on).length; $("sGo").textContent = n ? `Simpan ${n} transaksi` : "Simpan"; $("sGo").disabled = !n; }
$("sList").addEventListener("change", e => { const i = e.target.dataset && e.target.dataset.i; if (i != null) { batch[+i].on = e.target.checked; updBatch(); } });
$("sX").onclick = () => $("ovS").classList.remove("on");
$("ovS").addEventListener("click", e => { if (e.target === $("ovS")) $("ovS").classList.remove("on"); });
$("sGo").onclick = async () => {
  const pick = batch.filter(x => x.on); if (!pick.length) return;
  const dupPick = pick.filter(x => x.dup || x.dupBatch);
  if (dupPick.length && !(await ask("Bukti sudah pernah diunggah", `${dupPick.length} transaksi yang dicentang sepertinya sudah tercatat sebelumnya. Harap cek kembali agar tidak dobel catat.`, dupPick.map(x => x.dup).filter(Boolean)))) return;
  $("sGo").disabled = true; const uploaded = new Map(); let n = 0;
  for (const it of pick) {
    const id = newId(); const rec = { id, type: it.type, amount: it.amount, cat: it.cat, date: it.date || todayStr(), note: (it.note || "").slice(0, 80), ts: Date.now() + n, photo: false };
    if (it.phash) rec.phash = it.phash; if (it.refh) rec.refh = it.refh;
    if (it.photo && photoKeep !== "none") { rec.psz = it.photo.size; try { let pid = uploaded.get(it.photo); if (pid === undefined) { pid = await DB.setPhoto(id, it.photo); if (pid) uploaded.set(it.photo, pid); } else if (!DB.cloud) await DB.setPhoto(id, it.photo); if (pid) rec.photoId = pid; rec.photo = true; } catch (e) {} }
    await put(rec); n++;
  }
  $("ovS").classList.remove("on"); toast(n + " transaksi dicatat");
};

async function scan(file) {
  if (!file) return;
  resetScan(); const seq = scanSeq; scanMeta = null;
  scanUrl = URL.createObjectURL(file); $("scanImg").src = scanUrl;
  scanState("", "Menyiapkan…", "", 0);
  let src;
  try { src = await prepImage(file, 2000); } catch (e) { scanState("bad", "Foto tidak bisa dibuka", "Coba screenshot atau foto lain."); return; }
  const ph = dhash(src);
  try { photoBlob = await smallPhoto(src); photoChanged = true; showAttach(); } catch (e) {}
  try {
    const r = await readImage(src, (c, t, s2, p) => { if (seq === scanSeq) scanState(c, t, s2, p); }, () => seq === scanSeq);
    if (seq !== scanSeq) return;
    if (!r.ok) { applyResult(r, true); return; }
    r.items.forEach(it => { it.phash = ph; });
    if (r.items.length > 1) { const photo = photoBlob; r.items.forEach(it => { it.photo = photo; }); closeSheet(); openBatch(r.items); return; }
    const it = r.items[0];
    const d = findDup(it, ph);
    if (d) {
      const same = (d.phash && hamming(ph, d.phash) <= 5) || (it.refh && d.refh === it.refh);
      const ok = await ask(same ? "Bukti ini sudah pernah diunggah" : "Transaksi ini sepertinya sudah dicatat", same ? "Anda sudah mengunggah bukti ini sebelumnya. Harap cek kembali agar tidak dobel catat." : "Ada catatan dengan jumlah, tanggal dan keterangan yang sama. Harap cek kembali agar tidak dobel catat.", [d]);
      if (seq !== scanSeq) return; if (!ok) { closeSheet(); toast("Unggahan dibatalkan"); return; }
    }
    scanMeta = { phash: ph, refh: it.refh || null };
    applyResult(it, true);
  } catch (e) {
    if (seq !== scanSeq) return;
    if (e && e.message === "nolib") scanState("bad", "Pembaca foto belum terpasang", "Pakai “Tempel teks”, atau isi manual. Foto tetap terlampir.");
    else scanState("bad", ERRTXT(e && e.code), "Isi manual saja, foto tetap terlampir.");
  }
}

/* ================= backup, impor, ekspor ================= */
const blobToDataURL = b => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(b); });
const dataURLToBlob = u => { const [h, d] = u.split(","); const bin = atob(d); const a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return new Blob([a], { type: (h.match(/data:([^;]+)/) || [])[1] || "image/jpeg" }); };
async function shareFile(name, blob) {
  try { const dl = window.claude && window.claude.use ? await window.claude.use("downloads") : null; if (dl) { await dl.save({ filename: name, data: blob }); return true; } } catch (e) { if (e && e.code === "cancelled") return false; }
  const file = new File([blob], name, { type: blob.type });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: name }); return true; } catch (e) { if (e && e.name === "AbortError") return false; } }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); return true;
}
async function doBackup() {
  $("bakGo").disabled = true; $("bakGo").textContent = "Membuat backup…";
  try { await vaultBackup($("bakPh").checked); } finally { $("bakGo").disabled = false; $("bakGo").textContent = "Buat backup"; $("ovK").classList.remove("on"); }
}
function csvRows(text) {
  const out = []; let row = [], f = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true; else if (c === ",") { row.push(f); f = ""; } else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(f); out.push(row); row = []; f = ""; } else f += c;
  }
  if (f || row.length) { row.push(f); out.push(row); }
  return out;
}
async function doImport(file) {
  const text = (await file.text()).replace(/^\ufeff/, "");
  let added = 0;
  if (/^\s*\{/.test(text)) {
    let d; try { d = JSON.parse(text); } catch (e) { toast("File backup rusak."); return; }
    if (d && d.kind === "brankas") { const dd = await openVaultBackup(d); if (!dd) { toast("Kata sandi/kode pemulihan salah atau file rusak."); return; } d = dd; }
    else if (d && d.enc && d.data) { const pw = await askPw(); if (!pw) return; try { d = await decBackup(d, pw); } catch (e) { toast("Kata sandi salah atau file rusak."); return; } }
    if (!d || !Array.isArray(d.tx)) { toast("Bukan file backup Keuanganku."); return; }
    for (const r of d.tx) {
      if (!r || !r.id || !(r.amount > 0) || !/^\d{4}-\d{2}-\d{2}$/.test(r.date)) continue;
      const rec = { id: String(r.id), type: r.type === "in" ? "in" : "out", amount: Math.round(r.amount), cat: CMAP[r.cat] ? r.cat : (r.type === "in" ? "lainin" : "lain"), date: r.date, note: String(r.note || "").slice(0, 80), ts: +r.ts || Date.now(), photo: false };
      const ph = d.photos && d.photos[r.id];
      if (ph) { try { const pid = await DB.setPhoto(rec.id, dataURLToBlob(ph)); if (pid) rec.photoId = pid; rec.photo = true; } catch (e) {} }
      else if (r.photo && tx.get(rec.id)?.photo) rec.photo = true;
      tx.set(rec.id, rec); await DB.put(rec); added++;
    }
    if (d.budget > 0) { budget = d.budget; await DB.setMeta("budget", budget); }
    if (typeof d.kasAwal === "number") { kasAwal = Math.round(d.kasAwal); await DB.setMeta("kasAwal", kasAwal); }
    if (d.profile && d.profile.birthYear) { profile = d.profile; await DB.setMeta("profile", profile); }
    if (Array.isArray(d.goals)) { goals = d.goals.filter(g => g && g.when && g.cost); await DB.setMeta("goals", goals); }
    if (Array.isArray(d.assets)) for (const a of d.assets) {
      if (!a || !a.id || !(a.value > 0)) continue;
      const kind = a.kind === "utang" ? "utang" : "aset";
      const rec = { id: String(a.id), kind, type: KMAP[a.type] && KMAP[a.type].k === kind ? a.type : (kind === "utang" ? "utanglain" : "asetlain"), name: String(a.name || "").slice(0, 40), value: Math.round(a.value), updated: +a.updated || Date.now() };
      assets.set(rec.id, rec); await DB.putAsset(rec);
    }
  } else {
    const rows = csvRows(text); const head = (rows.shift() || []).map(h => h.trim().toLowerCase());
    const ix = n => head.indexOf(n);
    const byName = {}; for (const id in CMAP) byName[CMAP[id].nm.toLowerCase() + "|" + CMAP[id].t] = id;
    for (const c of rows) {
      const date = (c[ix("tanggal")] || "").trim(), amount = digits(c[ix("jumlah")]); if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !amount) continue;
      const type = /masuk/i.test(c[ix("jenis")] || "") ? "in" : "out";
      const cat = byName[(c[ix("kategori")] || "").trim().toLowerCase() + "|" + type] || (type === "in" ? "lainin" : "lain");
      const note = (c[ix("catatan")] || "").trim().slice(0, 80);
      if ([...tx.values()].some(r => r.date === date && r.amount === amount && r.type === type && (r.note || "") === note)) continue;
      const rec = { id: newId(), type, amount, cat, date, note, ts: Date.now() + added, photo: false };
      tx.set(rec.id, rec); await DB.put(rec); added++;
    }
  }
  render(); toast(added ? added + " catatan dipulihkan" : "Tidak ada catatan baru");
}

/* ================= kejadian ================= */
$("prev").onclick = () => { ym = ym[1] ? [ym[0], ym[1] - 1] : [ym[0] - 1, 11]; render(); };
$("next").onclick = () => { ym = ym[1] < 11 ? [ym[0], ym[1] + 1] : [ym[0] + 1, 0]; render(); };
$("add").onclick = () => openSheet();
$("add2").onclick = () => showQuick(true);
$("cam").onclick = () => { openSheet(null, false); $("photo").click(); };
$("cancel").onclick = closeSheet;
for (const id of ["ov", "ovB", "ovK"]) $(id).addEventListener("click", e => { if (e.target === $(id)) id === "ov" ? closeSheet() : $(id).classList.remove("on"); });
$("bCancel").onclick = () => $("ovB").classList.remove("on");
document.addEventListener("keydown", e => { if (e.key === "Escape") { closeSheet(); if ($("ovP").classList.contains("on") && !$("viewer").classList.contains("on")) closeGal(); $("ovB").classList.remove("on"); $("ovK").classList.remove("on"); $("viewer").classList.remove("on"); $("ovA").classList.remove("on"); $("ovKas").classList.remove("on"); } });
document.querySelector(".seg").addEventListener("click", e => { const b = e.target.closest("button"); if (b) setType(b.dataset.t); });
$("chips").addEventListener("change", e => { tcat = e.target.value; setType(ttype); });
$("quick").addEventListener("click", e => { const b = e.target.closest("button"); if (b) $("amount").value = (digits($("amount").value) + +b.dataset.q).toLocaleString("id-ID"); });
$("amount").addEventListener("input", e => fmtIn(e.target));
$("bAmt").addEventListener("input", e => fmtIn(e.target));
$("list").addEventListener("click", e => { const b = e.target.closest(".tx"); if (b) openSheet(b.dataset.id); });
$("budget").addEventListener("click", () => { if (budget > 0) openBudget(); });
$("q").addEventListener("input", renderHist); $("ft").addEventListener("change", renderHist);
$("photo").addEventListener("change", e => { const fs = e.target.files; if (fs && fs.length) scanFiles(fs); });
$("pasteOpen").onclick = () => { $("paste").hidden = !$("paste").hidden; if (!$("paste").hidden) $("pasteTxt").focus(); };
$("pasteX").onclick = () => { $("paste").hidden = true; };
$("pasteGo").onclick = async () => { const t = $("pasteTxt").value; if (!t.trim()) return; const r = parseReceipt(t, todayStr()); $("paste").hidden = true; $("pasteTxt").value = "";
  if (r.ok) { const d = findDup(r, null); if (d && !(await ask("Transaksi ini sepertinya sudah dicatat", "Ditemukan catatan dengan jumlah dan tanggal yang sama. Harap cek kembali agar tidak dobel catat.", [d], "Tetap catat lagi?"))) { toast("Dibatalkan"); return; } }
  applyResult(r, false); };
$("attView").onclick = () => { if (photoUrl) { $("viewImg").src = photoUrl; $("vBar").hidden = true; $("viewer").classList.add("on"); } };
$("attDel").onclick = () => { photoBlob = null; photoChanged = true; showAttach(); };
$("viewX").onclick = () => { $("viewer").classList.remove("on"); $("vBar").hidden = true; };
$("viewer").addEventListener("click", e => { if (e.target === $("viewer")) $("viewer").classList.remove("on"); });

$("form").addEventListener("submit", async e => {
  e.preventDefault();
  const amount = digits($("amount").value), date = $("date").value;
  if (!amount) { $("err").textContent = "Isi jumlahnya dulu."; $("amount").focus(); return; }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { $("err").textContent = "Pilih tanggal."; return; }
  const old = edit ? tx.get(edit) : null, preRid = !old && $("rep").checked ? newId().slice(1) : null, id = edit || (preRid ? "r_" + preRid + "_" + date.slice(0, 7) : newId());
  let photo = old ? !!old.photo : false, photoId = old ? old.photoId : undefined;
  if (photoChanged) {
    try {
      if (old && old.photo) await DB.delPhoto(old);
      if (photoBlob && photoKeep !== "none") { const pid = await DB.setPhoto(id, photoBlob); photoId = pid; photo = true; } else { photo = false; photoId = undefined; }
    } catch (er) { toast("Foto tidak tersimpan."); photo = false; photoId = undefined; }
  }
  const rec = { id, type: ttype, amount, cat: tcat, date, note: $("note").value.trim().slice(0, 80), ts: old?.ts || Date.now(), photo };
  if (photoId) rec.photoId = photoId;
  if (photo) { const sz = photoChanged && photoBlob ? photoBlob.size : old && old.psz; if (sz) rec.psz = sz; if ($("attStar").getAttribute("aria-pressed") === "true") rec.keep = true; }
  if (scanMeta && !old) { if (scanMeta.phash) rec.phash = scanMeta.phash; if (scanMeta.refh) rec.refh = scanMeta.refh; }
  else if (old) { if (old.phash) rec.phash = old.phash; if (old.refh) rec.refh = old.refh; }
  scanMeta = null;
  const repOn = $("rep").checked, ymK = date.slice(0, 7);
  if (repOn) {
    const rid = old && old.rid ? old.rid : null, rl = rid ? recur.find(x => x.id === rid) : null;
    if (rl) Object.assign(rl, { type: rec.type, amount, cat: rec.cat, note: rec.note });
    else { const nr = { id: preRid || newId().slice(1), type: rec.type, amount, cat: rec.cat, note: rec.note, day: +date.slice(8), from: ymK, skip: [] };
      if (old) nr.skip = [ymK]; rec.rid = nr.id; recur.push(nr); }
    if (old && old.rid) rec.rid = old.rid;
    saveRecur();
  } else if (old && old.rid) { recur = recur.filter(x => x.id !== old.rid); saveRecur(); }
  const before = streakInfo();
  put(rec); closeSheet();
  const [y, m] = date.split("-").map(Number); if (y !== ym[0] || m - 1 !== ym[1]) { ym = [y, m - 1]; render(); }
  if (old) toast("Perubahan disimpan"); else afterRecord([rec], before, () => drop(rec.id));
  if (repOn && !old) setTimeout(() => toast("Diulang otomatis tiap tanggal " + (+date.slice(8))), 6200);
});
$("del").onclick = async () => {
  const id = edit, r = tx.get(id); if (!r) return;
  let ph = null; if (r.photo) { try { ph = await DB.getPhoto(r); } catch (e) {} }
  closeSheet(); drop(id); if (r.photo) DB.delPhoto(r).catch(() => {});
  if (r.rid) { const rl = recur.find(x => x.id === r.rid); if (rl) { rl.skip = (rl.skip || []).concat(r.date.slice(0, 7)); saveRecur(); } }
  toast("Transaksi dihapus", async () => { const r2 = Object.assign({}, r); if (ph) { try { const pid = await DB.setPhoto(id, ph); if (pid) r2.photoId = pid; } catch (e) { r2.photo = false; delete r2.photoId; } } put(r2); });
};
$("toastB").onclick = () => { if (undo) undo(); undo = null; $("toast").classList.remove("on"); };
$("formB").addEventListener("submit", async e => { e.preventDefault(); budget = digits($("bAmt").value); render(); $("ovB").classList.remove("on"); try { await DB.setMeta("budget", budget); } catch (er) {} toast("Anggaran disimpan"); });
$("setB").onclick = () => { $("ovSec").classList.remove("on"); openBudget(); };
document.querySelector(".tabs").addEventListener("click", e => { const b = e.target.closest("button[data-v]"); if (b) setView(b.dataset.v); });
$("aAdd").onclick = () => openAsset();
$("aList").addEventListener("click", e => { const b = e.target.closest(".asset"); if (!b) return; if (b.dataset.kas) openKas(); else openAsset(b.dataset.aid); });
$("kSet").onclick = openKas;
$("notifX").onclick = () => { $("notif").hidden = true; };
$("mbars").addEventListener("click", e => { const b = e.target.closest(".m"); if (b) { selM = +b.dataset.m; renderMonths12(); } });
$("aSeg").addEventListener("click", e => { const b = e.target.closest("button"); if (b) setAKind(b.dataset.k); });
$("aChips").addEventListener("change", e => { aType = e.target.value; setAKind(aKind); });
$("aVal").addEventListener("input", e => fmtIn(e.target));
$("aCic").addEventListener("input", e => fmtIn(e.target));
$("kasVal").addEventListener("input", e => fmtIn(e.target));
$("aCancel").onclick = () => $("ovA").classList.remove("on");
$("kasX").onclick = () => $("ovKas").classList.remove("on");
for (const id of ["ovA", "ovKas"]) $(id).addEventListener("click", e => { if (e.target === $(id)) $(id).classList.remove("on"); });
$("kasNeg").onclick = $("kasSign").onclick = () => { kasNeg = !kasNeg; $("kasSign").textContent = kasNeg ? "−Rp" : "Rp"; };
$("formA").addEventListener("submit", async e => {
  e.preventDefault(); const value = digits($("aVal").value);
  if (!value) { $("aErr").textContent = "Isi nilainya dulu."; return; }
  const a = { id: aEdit || "a" + newId().slice(1), kind: aKind, type: aType, name: $("aName").value.trim().slice(0, 40), value, updated: Date.now() };
  { // riwayat nilai, untuk diagram per tanggal
    const prev = aEdit ? assets.get(aEdit) : null, t = todayStr();
    let h = prev && Array.isArray(prev.hist) ? prev.hist.slice() : prev ? [{ d: dstr(new Date(prev.updated || Date.now())), v: prev.value }] : [];
    h = h.filter(x => x.d !== t); h.push({ d: t, v: value }); h.sort((x, y) => x.d.localeCompare(y.d)); a.hist = h.slice(-60);
  }
  if (aKind === "utang") { const m = digits($("aCic").value), rt = parseFloat(String($("aRate").value).replace(",", ".")); if (m) a.monthly = m; if (rt > 0 && rt < 200) a.rate = Math.round(rt * 100) / 100; }
  assets.set(a.id, a); $("ovA").classList.remove("on"); render();
  try { await DB.putAsset(a); } catch (er) { toast("Gagal menyimpan."); } toast(aEdit ? "Diperbarui" : (aKind === "utang" ? "Utang" : "Aset") + " ditambahkan");
});
$("aPaid").onclick = () => { const id = aEdit, a = assets.get(id); if (!a) return; assets.delete(id); $("ovA").classList.remove("on"); DB.delAsset(id).catch(() => {}); debtsPaid++; DB.setMeta("debtsPaid", debtsPaid).catch(() => {}); render();
  celebrate({ k: "Utang lunas", t: (a.name || (KMAP[a.type] || {}).nm || "Utang") + " lunas!", p: `${rpS(a.value)} beban hilang dari pundakmu${a.monthly ? `, dan ${rpS(a.monthly)}/bln kini bebas untuk menabung` : ""}. Bangga sama kamu!`, ic: "shield" }); if (msGot && !msGot.includes("debt1")) { msGot.push("debt1"); DB.setMeta("ms", msGot).catch(() => {}); } };
$("aDel").onclick = async () => { const id = aEdit, a = assets.get(id); if (!a) return; assets.delete(id); $("ovA").classList.remove("on"); render(); DB.delAsset(id).catch(() => {}); toast("Dihapus", () => { assets.set(id, a); DB.putAsset(a).catch(() => {}); render(); }); };
$("formKas").addEventListener("submit", async e => { e.preventDefault(); const v = digits($("kasVal").value); kasAwal = kasNeg ? -v : v; $("ovKas").classList.remove("on"); render(); try { await DB.setMeta("kasAwal", kasAwal); } catch (er) {} toast("Saldo awal kas disimpan"); });
$("bak").onclick = () => { $("ovSec").classList.remove("on"); const n = [...tx.values()].filter(r => r.photo).length; $("bakSz").textContent = n ? "(" + n + " foto)" : ""; $("bakPh").disabled = !n; $("ovK").classList.add("on"); };
$("bakX").onclick = () => $("ovK").classList.remove("on");
$("bakGo").onclick = doBackup;
$("imp").addEventListener("change", async e => { const f = e.target.files && e.target.files[0]; e.target.value = ""; $("ovSec").classList.remove("on"); if (f) { try { await doImport(f); } catch (er) { toast("Gagal memulihkan file."); } } });
$("exp").onclick = () => {
  const rows = monthRows().sort((a, b) => a.date.localeCompare(b.date));
  if (!rows.length) { toast("Belum ada catatan bulan ini"); return; }
  const q = s => '"' + String(s).replace(/"/g, '""') + '"';
  const csv = "\ufeffTanggal,Jenis,Kategori,Jumlah,Catatan\n" + rows.map(r => [r.date, r.type === "in" ? "Pemasukan" : "Pengeluaran", q(CMAP[r.cat]?.nm || r.cat), r.amount, q(r.note || "")].join(",")).join("\n");
  shareFile("keuangan-" + ym[0] + "-" + pad(ym[1] + 1) + ".csv", new Blob([csv], { type: "text/csv" }));
};

/* ================= sinkron Google Drive (terenkripsi ujung ke ujung) =================
   File di folder tersembunyi aplikasi (appDataFolder) di Google Drive milik pengguna.
   Isinya dikunci dengan kunci brankas; Google maupun pembuat aplikasi tidak bisa membacanya. */
const GSYNC = (() => {
  const CID = (window.KEU && window.KEU.googleClientId) || "", SCOPE = "https://www.googleapis.com/auth/drive.appdata", FN = "keuanganku-sync.json", API = "https://www.googleapis.com";
  let tok = null, busy = false, timer = null, state = "off";
  try { const t = JSON.parse(sessionStorage.getItem("kGTok") || "null"); if (t && t.exp > Date.now() + 60000) tok = t; } catch (e) {}
  const on = () => { try { return localStorage.getItem("kSync") === "1"; } catch (e) { return false; } };
  const valid = () => !!(tok && tok.exp > Date.now() + 60000);
  const setOn = v => { try { v ? localStorage.setItem("kSync", "1") : localStorage.removeItem("kSync"); } catch (e) {} };
  function setState(s) { state = s; const b = $("syncBtn"); if (b) { b.hidden = !on(); b.dataset.s = s; b.setAttribute("aria-label", { ok: "Tersinkron", busy: "Menyinkronkan…", tap: "Ketuk untuk sinkron", err: "Sinkron gagal, ketuk untuk coba lagi" }[s] || "Sinkron"); } renderSec(); }
  // harus dipanggil langsung dari ketukan pengguna (pop-up)
  function login() {
    return new Promise(res => {
      if (!CID) { toast("Sinkron Google Drive belum diatur di versi ini."); res(false); return; }
      const st = Array.from(crypto.getRandomValues(new Uint8Array(12)), x => x.toString(16).padStart(2, "0")).join("");
      try { localStorage.removeItem("kGRes"); } catch (e) {}
      const redir = new URL("oauth.html", location.href); redir.search = ""; redir.hash = "";
      const u = "https://accounts.google.com/o/oauth2/v2/auth?" + new URLSearchParams({ client_id: CID, redirect_uri: redir.href, response_type: "token", scope: SCOPE, state: st, include_granted_scopes: "true" });
      const w = window.open(u, "kgauth", "popup,width=480,height=680");
      let done = false, closedAt = 0; const bc = "BroadcastChannel" in window ? new BroadcastChannel("kg") : null;
      const take = d => { if (done || !d || d.kg !== 1 || d.state !== st) return; fin(d.access_token ? { t: d.access_token, exp: Date.now() + (+d.expires_in || 3600) * 1000 } : null, d.error); };
      const onMsg = e => { if (e.origin === location.origin) take(e.data); };
      const poll = () => { try { const r = localStorage.getItem("kGRes"); if (r) take(JSON.parse(r)); } catch (e) {} try { if (w && w.closed) { if (!closedAt) closedAt = Date.now(); else if (Date.now() - closedAt > 1500) fin(null); } } catch (e) {} };
      const iv = setInterval(poll, 400), to = setTimeout(() => fin(null), 240000);
      function fin(t, err) { if (done) return; done = true; clearInterval(iv); clearTimeout(to); removeEventListener("message", onMsg); if (bc) bc.close(); try { localStorage.removeItem("kGRes"); } catch (e) {}
        if (t) { tok = t; try { sessionStorage.setItem("kGTok", JSON.stringify(t)); } catch (e) {} } else if (err && err !== "access_denied") toast("Gagal masuk Google (" + err + ")."); res(!!t); }
      addEventListener("message", onMsg); if (bc) bc.onmessage = e => take(e.data);
      if (!w) fin(null);
    });
  }
  async function g(path, opt) {
    opt = opt || {}; const r = await fetch(API + path, Object.assign({}, opt, { headers: Object.assign({ Authorization: "Bearer " + tok.t }, opt.headers || {}) }));
    if (r.status === 401) { tok = null; try { sessionStorage.removeItem("kGTok"); } catch (e) {} throw new Error("auth"); }
    if (!r.ok) throw new Error("http" + r.status); return r;
  }
  async function find() { const q = encodeURIComponent(`name='${FN}'`); const j = await (await g(`/drive/v3/files?spaces=appDataFolder&q=${q}&fields=files(id,modifiedTime)&orderBy=modifiedTime%20desc`)).json(); return (j.files && j.files[0]) || null; }
  const download = async id => (await g(`/drive/v3/files/${id}?alt=media`)).json();
  async function upload(obj, id) {
    const body = JSON.stringify(obj);
    if (id) { await g(`/upload/drive/v3/files/${id}?uploadType=media`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body }); return id; }
    const bd = "keu" + Date.now(), mp = `--${bd}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name: FN, parents: ["appDataFolder"] })}\r\n--${bd}\r\nContent-Type: application/json\r\n\r\n${body}\r\n--${bd}--`;
    return (await (await g(`/upload/drive/v3/files?uploadType=multipart&fields=id`, { method: "POST", headers: { "Content-Type": "multipart/related; boundary=" + bd }, body: mp })).json()).id;
  }
  async function snap() {
    const st = await VAULT._st(), meta = {};
    for (const k of SYNCK) { const v = await VAULT.getMeta(k); if (v !== undefined) meta[k] = { v, t: st.mt[k] || 0 }; }
    return { app: "keuanganku", sync: 1, tx: await VAULT.all(), assets: await VAULT.assets(), meta, del: st.del };
  }
  // ubah backup biasa jadi bentuk sinkron
  function toSnap(d) {
    if (d && d.sync) return d; const meta = {};
    for (const k of ["budget", "kasAwal", "profile", "goals", "recur", "checkins"]) if (d[k] !== undefined && d[k] !== null) meta[k] = { v: d[k], t: 0 };
    return { app: "keuanganku", sync: 1, tx: d.tx || [], assets: d.assets || [], meta, del: { tx: {}, assets: {} }, photos: d.photos };
  }
  const tm = r => +(r && (r.u || r.updated || r.ts)) || 0;
  function merge(L, R) {
    const del = { tx: {}, assets: {} }, ap = { tx: [], txd: [], assets: [], assetsd: [], meta: [] };
    for (const kd of ["tx", "assets"]) for (const src of [L.del, R.del]) for (const id in ((src || {})[kd] || {})) del[kd][id] = Math.max(del[kd][id] || 0, src[kd][id]);
    const out = { app: "keuanganku", sync: 1, tx: [], assets: [], meta: {}, del };
    for (const kd of ["tx", "assets"]) {
      const lm = new Map((L[kd] || []).map(r => [r.id, r])), rm = new Map((R[kd] || []).map(r => [r.id, r]));
      for (const id of new Set([...lm.keys(), ...rm.keys()])) {
        const a = lm.get(id), b = rm.get(id); let p = !b || (a && tm(a) >= tm(b)) ? a : b;
        if (del[kd][id] && del[kd][id] >= tm(p)) { if (a) ap[kd + "d"].push(id); continue; }
        if (p === b && a !== undefined && JSON.stringify(a) === JSON.stringify(b)) p = a;
        if (p === b) { p = Object.assign({}, b); if (kd === "tx") { if (a && a.photo) { p.photo = a.photo; p.photoId = a.photoId; p.psz = a.psz; } else if (p.photo && !(R.photos && R.photos[id])) { p.photo = false; delete p.photoId; delete p.psz; } } ap[kd].push(p); }
        out[kd].push(p);
      }
      out[kd].sort((x, y) => (x.id < y.id ? -1 : 1));
    }
    for (const k of new Set([...Object.keys(L.meta || {}), ...Object.keys(R.meta || {})])) {
      const a = (L.meta || {})[k], b = (R.meta || {})[k], p = !b || (a && a.t >= b.t) ? a : b; out.meta[k] = p;
      if (p === b && (!a || JSON.stringify(a.v) !== JSON.stringify(b.v))) ap.meta.push([k, b]);
    }
    const clean = o => JSON.stringify({ tx: o.tx.map(r => Object.assign({}, r, { photo: !!r.photo, photoId: undefined, psz: undefined })), assets: o.assets, meta: o.meta, del: o.del });
    const rs = { tx: [...(R.tx || [])].sort((x, y) => (x.id < y.id ? -1 : 1)), assets: [...(R.assets || [])].sort((x, y) => (x.id < y.id ? -1 : 1)), meta: R.meta || {}, del: R.del || {} };
    return { out, ap, ch: ap.tx.length + ap.txd.length + ap.assets.length + ap.assetsd.length + ap.meta.length, push: clean(out) !== clean(Object.assign({}, rs, { meta: Object.fromEntries(Object.keys(out.meta).map(k => [k, rs.meta[k]])) })) || JSON.stringify(rs.del) !== JSON.stringify(out.del) };
  }
  async function applyLocal(M, photos) {
    const ap = M.ap, st = await VAULT._st();
    for (const r of ap.tx) { if (photos && photos[r.id]) { try { await VAULT.setPhoto(r.id, dataURLToBlob(photos[r.id])); r.photo = true; } catch (e) {} } await VAULT.put(r, true); }
    for (const id of ap.txd) { const r = tx.get(id); if (r && r.photo) { try { await VAULT.delPhoto(r); } catch (e) {} } await VAULT.del(id, true); }
    for (const a of ap.assets) await VAULT.putAsset(a, true);
    for (const id of ap.assetsd) await VAULT.delAsset(id, true);
    for (const [k, m] of ap.meta) { await VAULT.setMeta(k, m.v, true); st.mt[k] = m.t; }
    st.del = M.out.del; await VAULT.setMeta("_mt", st.mt, true); await VAULT.setMeta("_del", st.del, true);
  }
  async function makeFile(data) {
    const h = await VAULT.header(), box = await VAULT.sealBox(data);
    return { app: "keuanganku", kind: "brankas", v: 3, sync: 1, made: todayStr(), at: Date.now(), hat: h.hat || 0, wPass: b64o(h.wPass), wRec: b64o(h.wRec), iv: b64(box.iv), c: b64(box.c) };
  }
  const fileWraps = f => ({ wPass: unb64o(f.wPass), wRec: unb64o(f.wRec), hat: f.hat || 0 });
  async function askSecret(made, t) { return askPw({ t: t || "Buka data di Google Drive", p: `Masukkan kata sandi atau kode pemulihan Keuanganku-mu${made ? " (data terakhir " + made + ")" : ""}.`, type: "password", ok: "Buka" }); }
  async function sync(interactive) {
    if (!on() || busy || !VAULT.unlocked()) return false;
    if (!valid()) { if (!interactive || !(await login())) { setState("tap"); return false; } }
    busy = true; setState("busy"); let ok = false;
    try {
      const f = await find(); let rf = null, R = null;
      if (f) { rf = await download(f.id); try { R = await VAULT.openBox({ iv: unb64(rf.iv), c: unb64(rf.c) }); } catch (e) { R = null; } }
      if (rf && !R) { busy = false; return await join(rf, f.id); }
      const L = await snap(), M = R ? merge(L, R) : { out: L, ap: null, ch: 0, push: true };
      if (M.ch) { await applyLocal(M); await loadState(); render(); }
      const h = await VAULT.header();
      if (rf && (rf.hat || 0) > (h.hat || 0)) { const w = fileWraps(rf); await VAULT.syncHdr(w.wPass, w.wRec, w.hat); }
      if (M.push || (rf && (rf.hat || 0) < (h.hat || 0))) await upload(await makeFile(M.out), f && f.id);
      try { localStorage.setItem("kSyncAt", Date.now()); } catch (e) {} setState("ok"); ok = true;
      if (M.ch && interactive) toast("Tersinkron dengan Google Drive");
    } catch (e) { setState(e.message === "auth" ? "tap" : "err"); if (interactive && e.message !== "auth") toast("Sinkron gagal. Periksa internet lalu coba lagi."); }
    finally { busy = false; }
    return ok;
  }
  // Drive berisi brankas lain (mis. akun lama): pakai kunci itu lalu gabungkan
  async function join(rf, id) {
    const yes = await ask("Sudah ada data di Google Drive", "Di Google Drive-mu sudah ada data Keuanganku dari perangkat lain. Gabungkan dengan data di HP ini? Setelah digabung, kata sandi dan kode pemulihan mengikuti data di Drive.", [], "Gabungkan");
    if (!yes) { setOn(false); setState("off"); return false; }
    const sec = await askSecret(rf.made, "Kata sandi data di Drive"); if (!sec) { setOn(false); setState("off"); return false; }
    toast("Menggabungkan…"); const r = await VAULT.adopt(fileWraps(rf), sec).catch(() => null);
    if (!r) { toast("Kata sandi/kode pemulihan salah."); setOn(false); setState("off"); return false; }
    if (r.rec) await newPassFlow();
    VAULT.endSetup(); const ok = await sync(false); toast(ok ? "Data digabung dan tersinkron. Pasang PIN lagi di Pengaturan bila perlu." : "Data digabung.");
    return ok;
  }
  async function newPassFlow() {
    for (;;) { const n1 = await askPw({ t: "Buat kata sandi baru", p: "Minimal 8 karakter, gabungan huruf dan angka.", ok: "Lanjut" }); if (!n1) continue;
      if (!(n1.length >= 8 && /[A-Za-z]/.test(n1) && /\d/.test(n1))) { toast("Kata sandi terlalu lemah."); continue; }
      const n2 = await askPw({ t: "Ulangi kata sandi baru", p: "Ketik sekali lagi.", ok: "Simpan" }); if (n1 !== n2) { toast("Kata sandi tidak sama."); continue; }
      await VAULT.setPassFromSetup(n1); return n1; }
  }
  // dari layar pertama: ambil data dari Drive atau file backup, buat brankas dengan kunci yang sama
  async function restoreStart(rf, data0) {
    const sec = await askSecret(rf.made); if (!sec) return false;
    toast("Membuka…"); const r = await VAULT.createFrom(fileWraps(rf), sec).catch(() => null);
    if (!r) { toast("Kata sandi/kode pemulihan salah."); return false; }
    DB = VAULT; let d = data0; try { d = d || await VAULT.openBox({ iv: unb64(rf.iv), c: unb64(rf.c) }); } catch (e) { toast("File rusak."); await VAULT.wipe(); return false; }
    const R = toSnap(d), M = merge({ tx: [], assets: [], meta: {}, del: { tx: {}, assets: {} } }, R); await applyLocal(M, R.photos);
    if (r.rec) await newPassFlow();
    $("onb").hidden = true; $("ovRst").classList.remove("on"); await vaultPinSetup(null);
    toast("Data berhasil dipulihkan 🎉"); if (gateRes) { const g0 = gateRes; gateRes = null; g0(VAULT); }
    return true;
  }
  async function restoreDrive() {
    if (!valid() && !(await login())) return;
    try { const f = await find(); if (!f) { toast("Belum ada data Keuanganku di Google Drive akun ini."); return; }
      const rf = await download(f.id); if (await restoreStart(rf)) { setOn(true); setState("ok"); } }
    catch (e) { toast("Tidak bisa mengambil data dari Google Drive."); }
  }
  async function enable() {
    if (!CID) { toast("Sinkron Google Drive belum diatur di versi ini."); return; }
    if (!valid() && !(await login())) return;
    setOn(true); const ok = await sync(true);
    if (ok) affirm("Sinkron Google Drive aktif ☁️", "Ganti HP? Cukup pasang aplikasi, pilih Pulihkan dari Google Drive, lalu ketik kata sandimu.", "g");
  }
  function disable() { setOn(false); tok = null; try { sessionStorage.removeItem("kGTok"); } catch (e) {} setState("off"); toast("Sinkron dimatikan. Data di HP ini tetap aman."); }
  VAULT.onChange = () => { if (!on()) return; clearTimeout(timer); timer = setTimeout(() => { if (valid()) sync(false); else setState("tap"); }, 4000); };
  addEventListener("visibilitychange", () => { if (document.hidden && timer && valid() && on()) { clearTimeout(timer); timer = null; sync(false); } });
  return { on, valid, sync, enable, disable, restoreDrive, restoreStart, toSnap, merge, state: () => state, setState, has: () => !!CID, _test: { set tok(t) { tok = t; } } };
})();
$("syncBtn").onclick = () => GSYNC.sync(true);
$("rstOpen").onclick = () => { $("rstDrive").hidden = !GSYNC.has(); $("ovRst").classList.add("on"); };
$("rstX").onclick = () => $("ovRst").classList.remove("on");
$("ovRst").addEventListener("click", e => { if (e.target === $("ovRst")) $("ovRst").classList.remove("on"); });
$("rstDrive").onclick = () => GSYNC.restoreDrive();
$("rstFile").addEventListener("change", async e => {
  const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return;
  let d = null; try { d = JSON.parse((await f.text()).replace(/^\ufeff/, "")); } catch (er) {}
  if (!d || d.kind !== "brankas") { toast("Ini bukan file backup terbaru. Buat akun dulu, lalu pulihkan lewat Pengaturan → Pulihkan."); return; }
  GSYNC.restoreStart(d);
});

/* ================= mulai ================= */
const standalone = window.navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
/* banner lama diganti layar pasang */
$("instX").onclick = () => { $("install").hidden = true; try { localStorage.setItem("instHide", "1"); } catch (e) {} };

render();
async function loadState() {
  try {
    const [list, b, al, ka, pf, gl, fr, ci, ms, chs, rc, isl, dp, pk, thm, aic, pinM, lmM] = await Promise.all([DB.all(), DB.getMeta("budget"), DB.assets(), DB.getMeta("kasAwal"), DB.getMeta("profile").catch(() => null), DB.getMeta("goals").catch(() => null), DB.getMeta("ffRet").catch(() => null), DB.getMeta("checkins").catch(() => null), DB.getMeta("ms").catch(() => null), DB.getMeta("ch").catch(() => null), DB.getMeta("recur").catch(() => null), DB.getMeta("islami").catch(() => null), DB.getMeta("debtsPaid").catch(() => null), DB.getMeta("photoKeep").catch(() => null), DB.getMeta("theme").catch(() => null), DB.getMeta("aiConsent").catch(() => null), DB.getMeta("pin").catch(() => null), DB.getMeta("lockMin").catch(() => null)]);
    tx = new Map(list.map(r => [r.id, r])); budget = b || 0; assets = new Map(al.map(a => [a.id, a])); kasAwal = ka || 0;
    profile = pf && pf.birthYear ? pf : null; goals = Array.isArray(gl) ? gl.filter(g => g && g.when && g.cost) : []; if ([5, 7, 10].includes(fr)) ffRet = fr;
    checkins = Array.isArray(ci) ? ci : []; msGot = Array.isArray(ms) ? ms : null; chState = chs && typeof chs === "object" ? chs : {}; recur = Array.isArray(rc) ? rc : []; islami = isl === true; debtsPaid = +dp || 0; if (["forever", "12", "none"].includes(pk)) photoKeep = pk; if (thm) applyTheme(thm); window.__thmSet = !!thm;
    if ([1, 5, 15].includes(lmM)) autoLock = lmM;
  } catch (e) { $("store").textContent = "Penyimpanan perangkat tidak bisa dibuka. Pastikan bukan mode Private Browsing."; }
}
async function connectCloud() { return null; }
(async () => {
  if (STANDALONE) { await showInstall(); DB = await vaultGate(); askPersist(); } else { const cl = await connectCloud(); if (cl) DB = cl; }
  await loadState();
  if (msGot === undefined) msGot = null;
  if (STANDALONE) { try { await VAULT.ensureInbox(); } catch (e) {} }
  ready = true; await genRecurring(); render(); if (STANDALONE && GSYNC.on()) { GSYNC.setState(GSYNC.valid() ? "busy" : "tap"); setTimeout(() => GSYNC.sync(false), 1200); } if (STANDALONE) setTimeout(drainInbox, 600); if (!profile || !window.__thmSet) showOnb(); else maybeAutoClean(); if (STANDALONE && localStorage.getItem("kQuick2") === "1" && $("onb").hidden) showQuick(); setPriv(PRIV); loadMarket().then(maybeNotify);
  if (DB.cloud) DB.watch(list => { tx = new Map(list.map(r => [r.id, r])); render(); }, al => { assets = new Map(al.map(a => [a.id, a])); render(); });
  let persisted = false; try { persisted = navigator.storage && navigator.storage.persist ? await navigator.storage.persist() : false; } catch (e) {}
  let last = null; try { last = await DB.getMeta("lastBackup"); } catch (e) {} lastBackupAt = +last || 0; render();
  const lastTxt = last ? " Backup terakhir " + new Date(last).toLocaleDateString("id-ID", { day: "numeric", month: "short" }) + "." : " Belum pernah backup.";
  $("store").innerHTML = '<b id="offSt"></b>';
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    try {
      await navigator.serviceWorker.register("sw.js");
      const reg = await navigator.serviceWorker.ready;
      const check = async () => { try { const ok = await caches.has("keuanganku-ready"); $("offSt").textContent = ok ? "Siap dipakai offline." : "Menyiapkan mode offline…"; if (!ok) setTimeout(check, 4000); } catch (e) {} };
      check();
      reg && reg.update && reg.update().catch(() => {});
      // versi baru: muat ulang otomatis saat aman (layar kunci tampil, atau saat aplikasi dibuka lagi)
      let pend = false; const hadCtl = !!navigator.serviceWorker.controller;
      const safe = () => !$("lock").hidden || !$("instG").hidden || document.hidden;
      navigator.serviceWorker.addEventListener("controllerchange", () => { if (!hadCtl) return; if (safe() && !document.hidden) location.reload(); else pend = true; });
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) return;
        if (pend) { location.reload(); return; }
        try { reg.update().catch(() => {}); } catch (e) {}
      });
    } catch (e) {}
  }
})();
}

/* ---- geser lembar ke bawah untuk menutup ---- */
(() => {
  let sh = null, y0 = 0, dy = 0, drag = false;
  document.addEventListener("touchstart", e => {
    const s = e.target.closest(".ov.on .sheet"); sh = null; if (!s || e.touches.length !== 1) return;
    if (s.scrollTop > 2 && !e.target.closest(".grab, h2, .pHead")) return;
    if (e.target.closest("input, textarea, select, .dchips, .mbars, canvas")) return;
    sh = s; y0 = e.touches[0].clientY; dy = 0; drag = false;
  }, { passive: true });
  document.addEventListener("touchmove", e => {
    if (!sh) return; const d = e.touches[0].clientY - y0;
    if (!drag) { if (d > 8 && sh.scrollTop <= 0) { drag = true; sh.classList.add("drag"); sh.classList.remove("back"); } else if (d < -4) { sh = null; return; } else return; }
    dy = Math.max(0, d); sh.style.transform = `translateY(${dy}px)`; e.preventDefault();
  }, { passive: false });
  const end = () => {
    if (!sh) return; const s = sh; sh = null; s.classList.remove("drag"); if (!drag) return;
    s.classList.add("back");
    if (dy > Math.min(140, s.offsetHeight * .25)) {
      s.style.transform = "translateY(100%)";
      setTimeout(() => { const ov = s.closest(".ov"); ov.dispatchEvent(new MouseEvent("click", { bubbles: true })); if (ov.classList.contains("on")) ov.classList.remove("on"); s.style.transform = ""; s.classList.remove("back"); }, 200);
    } else { s.style.transform = ""; setTimeout(() => s.classList.remove("back"), 240); }
  };
  document.addEventListener("touchend", end); document.addEventListener("touchcancel", end);
})();
