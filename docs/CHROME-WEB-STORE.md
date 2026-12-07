# Publikasi ke Chrome Web Store

## Persiapan
1. Akun developer Chrome Web Store (biaya pendaftaran sekali bayar).
2. `make zip` → unggah `dist/ruang-aman-anak-<versi>.zip`.
3. Unggah kebijakan privasi (`docs/PRIVACY.md`) ke URL publik (mis. GitHub Pages) dan isi di dasbor.
4. Siapkan minimal 1 screenshot 1280×800 (halaman opsi, halaman blokir, popup) dan ikon 128 px (`extension/icons/icon128.png`).
5. Visibilitas: **Unlisted** cukup bila hanya untuk keluarga sendiri — tetap bisa dipaksa-pasang lewat policy.

## Isian dasbor
**Nama:** Ruang Aman Anak

**Ringkasan (≤132 karakter):**
Internet lebih aman untuk anak: tanpa Shorts/Reels/TikTok, tanpa pencarian suara, SafeSearch, filter umur & password orang tua.

**Kategori:** Keluarga (Family)

**Deskripsi:**
Ruang Aman Anak membantu orang tua menjaga anak saat berselancar di Chrome.
• Menghilangkan YouTube Shorts, Instagram/Facebook Reels, dan memblokir TikTok
• Mematikan pencarian suara dan akses mikrofon
• Memaksa SafeSearch dan Mode Terbatas YouTube
• Memblokir situs dewasa, judi online, video chat acak, dan kata kunci tidak pantas
• Profil sesuai umur (balita, anak, praremaja, remaja)
• Batas waktu layar harian untuk situs hiburan
• Mode “hanya situs pilihan” dan “hanya channel YouTube pilihan”
• Semua pengaturan dikunci dengan password orang tua
• Tanpa server, tanpa iklan, tanpa pelacakan — semua data tetap di perangkat

**Justifikasi izin (single purpose):** Satu tujuan: kontrol orang tua untuk penjelajahan web anak.
Gunakan tabel alasan izin di `docs/PRIVACY.md` untuk tiap kolom justifikasi; untuk *host permission*
jelaskan bahwa penyaringan harus berlaku di semua situs.

**Data usage:** centang “tidak mengumpulkan data pengguna”.

## Setelah disetujui
Salin ID ekstensi (32 huruf) dari dasbor, lalu jalankan skrip policy dengan ID tersebut
(lihat `docs/PANDUAN-ORANG-TUA.md`).
