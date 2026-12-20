# Mutaba'ah Santri SMPIT BISA Depok — versi 2 (Vercel + pengingat)

## 1. Update Apps Script
1. Buka Google Sheet "Mutabaah SMPIT BISA 2026-2027" → Ekstensi → Apps Script.
2. Ganti isi `Kode.gs` dengan `Code.gs` terbaru, dan isi `Index` dengan `Index.html` terbaru. Simpan.
3. **Terapkan → Kelola deployment → ✏️ Edit → Versi: Versi baru → Terapkan** (URL tetap sama).
4. Buka `URL/exec?ping=1` sekali. Harus muncul `"versi":2`.

Yang terjadi otomatis saat aplikasi pertama dipakai:
- Sheet `Mutabaah` struktur lama yang masih berisi data tes diganti nama jadi `Mutabaah_lama_…` (boleh dihapus manual), lalu sheet baru dibuat.
- Sheet `Santri` dapat kolom **F: JK (L/P)**. Diisi tebakan dari NIS (digit ke-7–8: 01 = L, 02 = P). **Cek & koreksi manual.** Pilihan "Tidak sholat" hanya muncul untuk P.
- Sheet `Pengaturan` dapat baris **PUSH_SECRET**, dan sheet `Notifikasi` dibuat saat ada santri yang mengaktifkan pengingat.

## 1b. Atur periode aktif (libur)
Di sheet **Pengaturan** ada baris **AKTIF_DARI** dan **AKTIF_SAMPAI** (muncul otomatis setelah kode baru dipakai).
- Isi tanggal dengan format `2026-12-23` atau `23/12/2026`.
- Di luar periode: santri melihat pesan "belum dibuka / sudah selesai", tidak bisa mengisi, dan **pengingat tidak dikirim**.
- Dashboard musyrif tetap bisa dibuka kapan saja. Setelah libur selesai, dashboard otomatis membuka hari terakhir libur dan tanggal rekap PDF terisi sesuai periode.
- Kosongkan keduanya = aktif terus. Perubahan berlaku dalam ±1 menit, tanpa deploy ulang.
- Selama masih tes sebelum hari H, biarkan kosong dulu.

## 2. config.js
Sudah terisi URL `/exec` SMPIT BISA. Ganti hanya kalau URL Apps Script berubah.

## 3. Upload ke GitHub
Buat repo (boleh private), upload **semua** isi folder ini: `index.html`, `config.js`, `manifest.json`, `sw.js`, `vercel.json`, `package.json`, folder `api/` dan `icons/`.
**Jangan** upload file `RAHASIA-env-vercel.txt`.

## 4. Deploy di Vercel
1. vercel.com → Add New → Project → import repo tadi. Framework Preset: **Other**. Build command kosong.
2. Sebelum klik Deploy, buka **Environment Variables**, isi 6 variabel dari file `RAHASIA-env-vercel.txt`:
   `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `CRON_SECRET`, `VAPID_SUBJECT`, `APPS_SCRIPT_URL`, `PUSH_SECRET`.
3. Deploy. (Kalau variabel diisi/diubah setelah deploy: Deployments → ⋯ → Redeploy.)

## 5. Aktifkan notifikasi waktu sholat (sekali saja)
1. Setelah Vercel jadi, salin domainnya (mis. `https://mutabaah-smpitbisa.vercel.app`) ke sheet **Pengaturan → URL_APLIKASI**.
2. Di editor Apps Script, pilih fungsi **`aktifkanNotifSholat`** di dropdown → **▶ Jalankan** → izinkan akses baru ("terhubung ke layanan eksternal" & "mengelola pemicu").
3. Log harus menampilkan "Notifikasi waktu sholat AKTIF". Cek di menu **Pemicu** (ikon jam di kiri editor): ada `jadwalkanNotifSholat` (harian, sekitar 00.20 WIB) dan beberapa `kirimNotifSholat` (jam sholat hari ini).
4. Setiap tengah malam jadwal dihitung ulang otomatis (waktu sholat bergeser tiap hari). Di luar periode AKTIF_DARI–AKTIF_SAMPAI tidak ada notifikasi.
5. Mau matikan: jalankan **`matikanNotifSholat`**.

Isi notifikasi: "Udah masuk waktu sholat nih, anak sholeh sholat dulu yuk 😊" (akhwat: "anak sholehah").

## 6. Tes pengingat
- `https://DOMAIN-KAMU/api/vapid` → harus muncul `{"key":"B..."}`.
- Login sebagai santri di HP → kartu **Pengingat harian** → **Aktifkan** → izinkan notifikasi.
- Tes pengingat malam ke semua yang berlangganan: `https://DOMAIN-KAMU/api/remind?key=PUSH_SECRET_KAMU&all=1`.
- Tes notifikasi waktu sholat: `https://DOMAIN-KAMU/api/remind?type=sholat&p=ashar&key=PUSH_SECRET_KAMU`.

Jadwal otomatis: `vercel.json` → `"schedule": "0 13 * * *"` = 13.00 UTC = **20.00 WIB**. Di paket gratis Vercel, cron jalan sekali sehari dan bisa terkirim kapan saja dalam jam itu (20.00–20.59 WIB). Pengingat hanya dikirim ke santri yang mutaba'ahnya belum lengkap.

Catatan HP:
- Android (Chrome): langsung bisa.
- iPhone/iPad: harus iOS 16.4+ dan aplikasi **dipasang ke Layar Utama** dulu (Safari → Bagikan → Tambahkan ke Layar Utama), lalu aktifkan dari ikon itu.
- Pengingat tidak tersedia di link Apps Script `/exec`, hanya di versi Vercel.
