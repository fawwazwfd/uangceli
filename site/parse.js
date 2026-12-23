/* Membaca teks struk / bukti transfer Indonesia (hasil OCR atau teks yang ditempel)
   menjadi { type, amount, date, cat, note, confidence }. Semua berjalan di perangkat. */
(function (root) {
  const MONTHS = {
    jan: 1, januari: 1, january: 1, feb: 2, februari: 2, february: 2, peb: 2, mar: 3, maret: 3, march: 3,
    apr: 4, april: 4, mei: 5, may: 5, jun: 6, juni: 6, june: 6, jul: 7, juli: 7, july: 7,
    agu: 8, agt: 8, ags: 8, agus: 8, agustus: 8, aug: 8, august: 8, sep: 9, sept: 9, september: 9,
    okt: 10, oktober: 10, oct: 10, october: 10, nov: 11, nop: 11, november: 11, nopember: 11,
    des: 12, desember: 12, dec: 12, december: 12
  };

  // Kata kunci kategori (dicek pada seluruh teks, huruf kecil)
  const CAT_RULES = [
    ["sedekah", /\b(infaq|infak|sedekah|shodaqoh|zakat|donasi|wakaf|kitabisa|baznas|dompet dhuafa|masjid)\b/],
    ["kesehatan", /\b(apotek|apotik|kimia farma|k-24|guardian|klinik|rumah sakit|rs |dokter|halodoc|obat|bpjs kesehatan|lab )\b/],
    ["tagihan", /\b(pln|token listrik|listrik|pdam|air minum|telkom|indihome|biznet|first media|myrepublic|pulsa|paket data|kuota|telkomsel|indosat|xl axiata|smartfren|tri |by\.u|bpjs|cicilan|angsuran|kredivo|akulaku|adira|fif |paylater|pajak|pbb|samsat|iuran|tagihan)\b/],
    ["transport", /\b(gojek|go-ride|goride|gocar|go-car|grabbike|grabcar|grab bike|grab car|maxim|indrive|bluebird|taksi|taxi|spbu|pertamina|shell|vivo energy|bp akr|bensin|pertalite|pertamax|solar|tol|e-toll|parkir|krl|commuter|mrt|lrt|transjakarta|kai |tiket kereta|whoosh|damri)\b/],
    ["makan", /\b(gofood|go-food|grabfood|shopeefood|resto|restoran|restaurant|rumah makan|warung|warteg|kedai|cafe|kafe|coffee|kopi|bakso|mie|sate|ayam|nasi|soto|martabak|pizza|burger|mcdonald|kfc|hokben|richeese|janji jiwa|kenangan|starbucks|chatime|mixue|bakery|roti|sambal|seafood|geprek|pecel|padang|dimsum|food|makan|minum)\b/],
    ["pendidikan", /\b(sekolah|spp|kursus|les |universitas|kampus|ukt|buku|gramedia|udemy|ruangguru|zenius)\b/],
    ["hiburan", /\b(netflix|spotify|youtube premium|disney|vidio|bioskop|cgv|xxi|cinepolis|game|steam|playstation|top ?up|topup|voucher game|karaoke)\b/],
    ["rumah", /\b(ace hardware|informa|ikea|mr\.? ?diy|material|bangunan|sewa|kost|kos |kontrakan|laundry|gas elpiji|lpg|galon)\b/],
    ["belanja", /\b(shopee|tokopedia|lazada|blibli|bukalapak|tiktok shop|alfamart|alfamidi|indomaret|hypermart|transmart|superindo|lottemart|giant|hero|matahari|uniqlo|h&m|zara|toko|mart|minimarket|supermarket|belanja)\b/]
  ];
  const IN_RE = /\b(dana masuk|uang masuk|transfer masuk|terima(?:\s+dana|\s+uang|\s+transfer)?|diterima dari|penerimaan|kredit masuk|incoming|received from|refund|pengembalian dana|cashback masuk|gaji|payroll)\b/;
  const OUT_HINT = /\b(sumber dana|rekening sumber|dari rekening|pembayaran|bayar|transfer (?:online|berhasil|ke)|tujuan|merchant|qris|pembelian|total bayar|debit)\b/;

  // Kata kunci baris jumlah, dari yang paling kuat
  const AMT_KEYS = [
    [/\b(total\s*(bayar|pembayaran|dibayar|tagihan|transaksi|belanja)|grand\s*total|jumlah\s*(bayar|dibayar|pembayaran)|total\s*debet|total\s*debit|amount\s*paid|total\s*amount)\b/, 5],
    [/\btotal\b/, 4],
    [/\b(nominal(\s*transfer|\s*transaksi|\s*pembayaran)?|jumlah(\s*transfer|\s*transaksi)?|amount|nilai\s*transaksi|harga)\b/, 3]
  ];
  const FEE_RE = /\b(biaya\s*(admin|administrasi|layanan|transaksi|transfer)|admin\s*fee|fee|biaya)\b/;
  const SKIP_RE = /\b(saldo|sisa\s*saldo|balance|kembali|kembalian|tunai|cash|limit|poin|point|diskon|discount|potongan|hemat|ppn|pajak\s*\d|no\.?\s*(ref|referensi|rek|rekening)|nomor|kode|id\s|invoice|pan\b|npwp|telp|hp|nik)\b/;

  function num(s) {
    // "Rp170.500" "Rp 25.000,00" "IDR 170,500.00" "1.250.000" "35000"
    let t = String(s).replace(/(rp|idr)\.?/ig, "").replace(/\s+/g, "").replace(/[^\d.,]/g, "");
    if (!t || !/\d/.test(t)) return 0;
    t = t.replace(/[.,]$/, "");
    const m = t.match(/^(.*?)[.,](\d{2})$/);
    if (m && /[.,]/.test(m[1])) t = m[1];                   // buang sen: 170.500,00 / 170,500.00
    else if (m && m[1].length > 3 && !/[.,]/.test(m[1])) t = m[1]; // 170500,00
    t = t.replace(/[.,]/g, "");
    const v = parseInt(t, 10);
    return isFinite(v) ? v : 0;
  }

  // Semua angka uang dalam satu baris
  const MONEY_RE = /(?:rp\.?|idr)\s*[\d][\d.,\s]*\d|\b\d{1,3}(?:[.,]\d{3})+(?:[.,]\d{2})?\b|\b\d{4,9}(?:[.,]\d{2})?\b/ig;
  function moneyIn(line) {
    const out = [];
    for (const m of line.matchAll(MONEY_RE)) {
      const raw = m[0], hasRp = /rp|idr/i.test(raw), v = num(raw);
      if (!v) continue;
      if (!hasRp && !/[.,]\d{3}/.test(raw) && raw.replace(/\D/g, "").length > 7) continue; // nomor panjang
      if (!hasRp && /^\d{4}$/.test(raw.trim()) && +raw >= 1990 && +raw <= 2100) continue; // tahun
      out.push({ v, hasRp, sep: /[.,]\d{3}/.test(raw) });
    }
    return out;
  }

  function pickDate(text, today) {
    const ty = +today.slice(0, 4), tm = +today.slice(5, 7);
    const ok = (y, m, d) => y >= 2000 && y <= ty + 1 && m >= 1 && m <= 12 && d >= 1 && d <= 31;
    const fmt = (y, m, d) => y + "-" + String(m).padStart(2, "0") + "-" + String(d).padStart(2, "0");
    let m;
    if ((m = text.match(/\b(20\d{2})[-/.](\d{1,2})[-/.](\d{1,2})\b/)) && ok(+m[1], +m[2], +m[3])) return fmt(+m[1], +m[2], +m[3]);
    if ((m = text.match(/\b(\d{1,2})[-/.](\d{1,2})[-/.](20\d{2}|\d{2})\b/))) {
      let y = +m[3]; if (y < 100) y += 2000;
      if (ok(y, +m[2], +m[1])) return fmt(y, +m[2], +m[1]);
    }
    const re = /\b(\d{1,2})\s*[-/ ]?\s*([a-z]{3,9})\.?\s*[-/ ,]?\s*(20\d{2}|\d{2})?\b/ig;
    for (const x of text.matchAll(re)) {
      const mo = MONTHS[x[2].toLowerCase()]; if (!mo) continue;
      let y = x[3] ? +x[3] : (mo > tm ? ty - 1 : ty); if (y < 100) y += 2000;
      if (ok(y, mo, +x[1])) return fmt(y, mo, +x[1]);
    }
    const re2 = /\b([a-z]{3,9})\s+(\d{1,2}),?\s+(20\d{2})\b/ig; // Dec 22, 2026
    for (const x of text.matchAll(re2)) {
      const mo = MONTHS[x[1].toLowerCase()];
      if (mo && ok(+x[3], mo, +x[2])) return fmt(+x[3], mo, +x[2]);
    }
    return null;
  }

  const clean = s => s.replace(/[|_~*•·]+/g, " ").replace(/\s{2,}/g, " ").trim();
  const titleCase = s => s.toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase()).replace(/\b(Pt|Cv|Tbk|Qris|Bri|Bca|Bni|Btn|Rs|Kfc)\b/g, w => w.toUpperCase());

  function valueAfter(lines, i, key) {
    // nilai di baris yang sama setelah label, atau baris berikutnya
    const after = lines[i].replace(key, "").replace(/^[\s:=-]+/, "").trim();
    if (after.length >= 3 && !/^(:|-)$/.test(after)) return after;
    for (let j = i + 1; j < Math.min(lines.length, i + 3); j++) if (lines[j].trim().length >= 3) return lines[j].trim();
    return "";
  }

  function parseReceipt(text, today) {
    const raw = String(text || "");
    const lines = raw.split(/\r?\n/).map(clean).filter(Boolean);
    const low = lines.map(l => l.toLowerCase());
    const all = low.join("\n");
    if (!lines.length) return { ok: false, reason: "Tidak ada teks yang terbaca." };

    /* ---- jumlah ---- */
    let best = null, fee = 0, nominal = 0;
    low.forEach((l, i) => {
      if (SKIP_RE.test(l) && !/\btotal\b/.test(l)) return;
      let w = 0;
      for (const [re, wt] of AMT_KEYS) if (re.test(l)) { w = wt; break; }
      const isFee = FEE_RE.test(l) && !/\btotal\b/.test(l);
      let ms = moneyIn(lines[i]);
      if (!ms.length && (w || isFee) && lines[i + 1] && !/[a-z]{4,}/i.test(lines[i + 1].replace(/rp|idr/ig, ""))) ms = moneyIn(lines[i + 1]);
      if (!ms.length) return;
      const v = ms[ms.length - 1].v;
      if (isFee) { if (v < 100000) fee += v; return; }
      if (w === 3 && !nominal) nominal = v;
      const score = w * 10 + (ms[ms.length - 1].hasRp ? 3 : 0) + (ms[ms.length - 1].sep ? 1 : 0);
      if (!best || score > best.score || (score === best.score && w >= 4 && v > best.v)) best = { v, score, w };
    });
    let amount = 0, confidence = "rendah";
    if (best && best.w >= 4) { amount = best.v; confidence = "tinggi"; }
    else if (nominal) { amount = nominal + fee; confidence = fee ? "tinggi" : "sedang"; }
    else if (best && best.score >= 3) { amount = best.v; confidence = "rendah"; }
    if (!amount) {
      // cadangan: angka Rp terbesar yang wajar
      let mx = 0; lines.forEach((l, i) => { if (SKIP_RE.test(low[i])) return; for (const m of moneyIn(l)) if (m.hasRp && m.v > mx && m.v < 1e10) mx = m.v; });
      if (mx) { amount = mx; confidence = "rendah"; }
    }
    if (!amount) return { ok: false, reason: "Nominal tidak ditemukan. Coba foto yang lebih jelas atau isi manual." };

    /* ---- jenis ---- */
    const type = IN_RE.test(all) && !/\b(sumber dana|rekening sumber)\b/.test(all) ? "in" : "out";

    /* ---- penerima / toko ---- */
    let who = "", how = "";
    const labelRes = [
      /^(nama\s*merchant|merchant\s*name|merchant|nama\s*toko|toko|outlet)\b\s*:?/i,
      /^(nama\s*penerima|penerima|kepada|tujuan|rekening\s*tujuan|ke)\b\s*:?/i,
      /^(dari|pengirim|nama\s*pengirim|diterima\s*dari)\b\s*:?/i
    ];
    for (let k = 0; k < labelRes.length && !who; k++) {
      if (k === 2 && type !== "in") continue;
      for (let i = 0; i < lines.length; i++) {
        const mm = lines[i].match(labelRes[k]);
        if (!mm) continue;
        let v = valueAfter(lines, i, labelRes[k]);
        v = v.replace(/\b(bank\s+\w+|\d[\d\s*xX.-]{5,})\b.*$/i, "").replace(/[^a-zA-Z0-9&'.\- ]/g, " ").trim();
        v = v.replace(/[.\-' ]+$/, "");
        if (v.length >= 3 && /[a-z]{2,}/i.test(v) && !/^(transfer|bank|rp|idr|nama|rekening)$/i.test(v)) {
          who = titleCase(v).slice(0, 40);
          if (k === 1) how = /\b(pembayaran|bayar|briva|virtual account|va )\b/.test(all) && !/\btransfer\b/.test(all) ? "" : "ke";
          if (k === 2) how = "dari"; break;
        }
      }
    }
    if (/\b[oq0]ris\b/.test(all)) how = how || "qris";
    for (const brand of ["Shopee", "Tokopedia", "Lazada", "Gojek", "Grab", "Alfamart", "Indomaret", "PLN", "Telkomsel"]) {
      if (!who && new RegExp("\\b" + brand + "\\b", "i").test(raw)) who = brand;
    }
    if (!who) {
      // baris pertama yang terlihat seperti nama toko (struk kertas)
      const cand = lines.slice(0, 4).find(l => /^[A-Za-z][A-Za-z0-9&'. -]{3,30}$/.test(l) && !/(struk|receipt|bukti|transaksi|berhasil|sukses|detail|jumlah|total|tanggal)/i.test(l));
      if (cand) who = titleCase(cand);
    }
    let note = "";
    if (who) note = how === "ke" ? "Transfer ke " + who : how === "dari" ? "Dari " + who : how === "qris" ? who + " (QRIS)" : who;
    if (/\bbriva\b/.test(all) && who && !/briva/i.test(note)) note += " via BRIVA";
    note = note.replace(/\b\d{6,}\b/g, "").replace(/\s{2,}/g, " ").trim().slice(0, 60);

    /* ---- kategori ---- */
    let cat = type === "in" ? "lainin" : "lain";
    if (type === "in") {
      if (/\b(gaji|payroll|salary)\b/.test(all)) cat = "gaji";
      else if (/\b(adsense|youtube|tiktok|endorse|affiliate|afiliasi|creator)\b/.test(all)) cat = "konten";
      else if (/\b(bonus|thr|insentif|cashback)\b/.test(all)) cat = "bonus";
    } else {
      const nl = " " + note.toLowerCase() + " ";
      let hit = CAT_RULES.find(([, re]) => re.test(nl));
      if (!hit) hit = CAT_RULES.find(([, re]) => re.test(all));
      if (hit) cat = hit[0];
    }

    return { ok: true, type, amount, date: pickDate(raw, today), cat, note, confidence };
  }

  // Susun ulang kata OCR menjadi baris berdasarkan posisi (label kiri + nilai kanan jadi satu baris)
  function rowsFromWords(words) {
    const ws = words.filter(w => w && w.text && w.text.trim() && w.bbox).map(w => ({ t: w.text.trim(), x: w.bbox.x0, x1: w.bbox.x1, y: (w.bbox.y0 + w.bbox.y1) / 2, h: Math.max(4, w.bbox.y1 - w.bbox.y0) }));
    ws.sort((a, b) => a.y - b.y);
    const rows = [];
    for (const w of ws) {
      const r = rows.find(r => Math.abs(r.y - w.y) < Math.min(r.h, w.h) * 0.55);
      if (r) { r.ws.push(w); r.y = (r.y * (r.ws.length - 1) + w.y) / r.ws.length; r.h = Math.max(r.h, w.h); }
      else rows.push({ y: w.y, h: w.h, ws: [w] });
    }
    rows.sort((a, b) => a.y - b.y);
    return rows.map(r => {
      r.ws.sort((a, b) => a.x - b.x);
      let out = "", prev = null;
      for (const w of r.ws) { out += prev ? (w.x - prev.x1 > prev.h * 1.6 ? "   " : " ") : ""; out += w.t; prev = w; }
      return out;
    }).join("\n");
  }

  root.parseReceipt = parseReceipt;
  root.rowsFromWords = rowsFromWords;
  if (typeof module !== "undefined") module.exports = { parseReceipt, num, rowsFromWords };
})(typeof self !== "undefined" ? self : globalThis);
