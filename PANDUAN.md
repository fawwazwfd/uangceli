# Keuanganku — Panduan Peluncuran

Versi publik Keuanganku: **semua data terenkripsi AES-256 dan hanya tersimpan di perangkat pengguna.** Tanpa server, tanpa akun, tanpa iklan, tanpa pelacak. Bisa dipasang di iPhone/iPad, Android, dan Windows.

**Cara pengguna masuk:** kata sandi (kunci utama), PIN 6 angka untuk buka cepat (opsional), dan kode pemulihan 20 karakter kalau lupa kata sandi. Setelah masuk, pengguna langsung disambut **Mode Cepat**: ketik nominal, pilih kategori, lalu Catat. Tampilan lengkap ada di tombol "Lengkap ›".

**Catat Kilat (tanpa PIN):** saat ikon aplikasi diketuk, langsung muncul keypad untuk mencatat tanpa membuka kunci. Catatan dikunci dengan enkripsi satu arah (ECDH P-256 + AES-256): bisa ditulis tanpa PIN, tapi hanya bisa dibaca setelah aplikasi dibuka. Saat dibuka, catatan masuk dan Total aset otomatis menyesuaikan.
- **Android:** tekan lama ikon, lalu pilih "Catat pengeluaran"/"Catat pemasukan". Pilihan itu bisa diseret ke Layar Utama sebagai tombol khusus.
- **Windows:** klik kanan ikon di Taskbar, lalu "Catat pengeluaran".
- **Resi m-banking (Android/Windows):** di aplikasi bank, Bagikan resi → pilih **Keuanganku** → dibaca otomatis → Simpan.
- **iPhone:** ketuk ikon, langsung keypad. Untuk resi: screenshot → buka Keuanganku → **📷 Dari screenshot** (Apple belum mengizinkan aplikasi web menerima "Bagikan"). Widget Layar Utama dan Siri hanya bisa di versi App Store (aplikasi native) nanti, karena aplikasi web di iPhone tidak diizinkan membuat widget dan pintasan Siri akan membuka Safari yang penyimpanannya terpisah.

## Isi paket
- `site/`: aplikasinya (siap diterbitkan).
- `.github/workflows/pages.yml`: penerbitan otomatis ke GitHub Pages. Pembaca foto struk (Tesseract) dipasang otomatis saat penerbitan.
- `pemasaran/`: 6 screenshot untuk promosi dan halaman toko aplikasi.
- `tests/smoke.js` dan `.github/workflows/tes.yml`: 13 tes otomatis yang berjalan di GitHub setiap kali Anda mengunggah perubahan. Kalau ada yang rusak, tab **Actions** berwarna merah.
- `PANDUAN.md`: dokumen ini.

## 1. Wajib sebelum terbit (2 menit)
Buka **`site/config.js`** dan isi tiga baris:
```js
nama: "Nama Anda / nama usaha",
email: "email@anda.com",
versi: "1.0.0"
```
Nama dan email otomatis muncul di aplikasi (menu Privasi & keamanan → Tentang, termasuk tombol **Laporkan masalah** dan **Kirim saran**), di Kebijakan Privasi, dan di Syarat Penggunaan. Naikkan `versi` setiap kali memperbarui aplikasi.

## 2. Terbitkan gratis lewat GitHub Pages
1. Buat akun di github.com (gratis).
2. Klik **New repository**, beri nama `keuanganku`, pilih **Public**, lalu **Create**.
3. Klik **uploading an existing file**. Seret folder `site` **dan** folder `.github` dari paket ini, lalu **Commit changes**.
   - Kalau folder `.github` tidak bisa diseret (karena tersembunyi), buat file baru bernama `.github/workflows/pages.yml` dan tempel isinya.
4. Buka **Settings → Pages → Build and deployment → Source: GitHub Actions**.
5. Buka tab **Actions** dan tunggu sampai muncul tanda centang hijau (±1–2 menit).
6. Aplikasi aktif di `https://NAMA-AKUN.github.io/keuanganku/`. Bagikan alamat ini ke calon pengguna.

> Alternatif dengan header keamanan lebih ketat: **Cloudflare Pages** atau **Netlify** (gratis). Unggah folder `site`; file `site/_headers` otomatis menambahkan header keamanan (anti-iframe, CSP).

## 3. Cara pengguna memasang
Saat dibuka di browser, aplikasi **otomatis menampilkan layar "Pasang dulu, ya!"** dengan langkah sesuai perangkat (di Android/Chrome/Edge ada tombol **Pasang sekarang**). Ini penting: di iPhone, data di tab Safari biasa bisa terhapus otomatis kalau lama tidak dibuka, sedangkan aplikasi yang dipasang tidak. Pengguna yang tetap memakai browser akan melihat peringatan di halaman Catatan.

- **iPhone/iPad:** buka alamat aplikasi di **Safari**, ketuk **Bagikan**, lalu **Tambah ke Layar Utama**.
- **Android:** buka di **Chrome**, ketuk menu **⋮**, lalu **Instal aplikasi**.
- **Windows:** buka di **Edge** atau **Chrome**, lalu klik ikon instal di bilah alamat (atau **⋯ → Aplikasi → Instal**).

Setelah dipasang, aplikasi bisa dibuka tanpa internet.

## 4. Merawat aplikasi
- **Data pasar** (BI-Rate, inflasi, yield SBN, kurs, harga emas): perbarui `site/market.json` sesekali, lalu commit. Pengguna menerima versi baru otomatis.
- **Memperbarui aplikasi:** unggah ulang file yang berubah ke GitHub. Pengguna menerima pembaruan saat membuka aplikasi dalam keadaan online. Data mereka tidak tersentuh.

## 5. Masuk ke toko aplikasi (nanti)
1. Buka **pwabuilder.com**, masukkan alamat aplikasi Anda.
2. **Google Play (Android):** unduh paket Android, buat akun **Google Play Console** (US$25 sekali bayar), unggah paketnya. Di formulir *Data safety*, pilih **"Tidak mengumpulkan data"** dan **"Tidak membagikan data"**.
3. **Microsoft Store (Windows):** unduh paket Windows (MSIX), daftar di **Partner Center** (gratis untuk perorangan), lalu ajukan.
4. **Apple App Store (iOS):** perlu **Mac + Xcode** dan **Apple Developer Program** (US$99/tahun). Apple bisa menolak aplikasi yang hanya "membungkus" situs web, jadi siapkan nilai tambah (misalnya widget atau Face ID). Untuk awal, cara "Tambah ke Layar Utama" di Safari sudah cukup.
5. Gunakan `site/privacy.html` sebagai **URL kebijakan privasi** yang diminta semua toko.

## 6. Klaim pemasaran
**Boleh, karena benar dan bisa dibuktikan:**
- "Datamu hanya di HP-mu. Kami pun tidak bisa melihatnya."
- "Terenkripsi AES-256 dengan kata sandimu sendiri."
- "Tanpa akun, tanpa server, tanpa iklan, tanpa pelacak."
- "Baca struk langsung di HP, tidak dikirim ke mana pun."
- "Bisa dipakai offline."

**Hindari:**
- "Aman seperti bank" atau "100% tidak bisa diretas". Tidak ada sistem yang kebal.
- "Nasihat investasi" atau "dijamin untung". Gunakan "saran edukatif".
- Jangan menjanjikan reset kata sandi lewat email. Pemulihan hanya lewat kode pemulihan yang dipegang pengguna, dan justru itu nilai jualnya.

## 7. Checklist sebelum promosi
- [ ] `site/config.js` sudah diisi nama, email, dan versi.
- [ ] Tab **Actions** di GitHub hijau (tes otomatis lolos).
- [ ] Sudah dicoba di iPhone, Android, dan Windows: pasang, coba Catat Kilat dari ikon (dan tekan lama ikon di Android), buat kata sandi, simpan kode pemulihan, pasang PIN, catat lewat Mode Cepat, kunci, buka dengan PIN, coba "Lupa PIN" dengan kode pemulihan, backup 1 ketuk, pulihkan di perangkat lain dengan kata sandi.
- [ ] Coba pindai satu struk asli setelah terbit (pembaca foto baru aktif di versi terbit).
- [ ] (Disarankan) Konsultasi singkat dengan konsultan hukum tentang UU PDP No. 27/2022 dan istilah "saran keuangan".
- [ ] (Opsional) Domain sendiri, misalnya keuanganku.id.

## 8. Perawatan rutin
- **Tiap bulan:** perbarui `site/market.json` (BI-Rate, inflasi, yield SBN, kurs, harga emas). Kalau data pasar sudah lebih dari 45 hari, aplikasi otomatis memberi tanda bahwa saran investasinya bersifat umum.
- **Laporan pengguna** masuk ke email di `config.js`. Isinya otomatis menyertakan versi dan jenis perangkat, tanpa data keuangan.
- **Sebelum promosi besar:** beta tertutup 2–3 minggu dengan 20–50 orang, lalu Google Play lewat PWABuilder.
