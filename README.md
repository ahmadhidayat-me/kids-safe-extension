# Ruang Aman Anak — Chrome Extension

Ekstensi Chrome (Manifest V3) untuk membuat internet lebih aman bagi anak. Tanpa server, tanpa build step:
semua data tetap di perangkat.

## Fitur
| Kelompok | Fitur |
|---|---|
| Video pendek | YouTube Shorts dialihkan ke video biasa dan raknya disembunyikan; TikTok diblokir; Reels Instagram/Facebook disembunyikan & diblokir |
| Suara | Tombol pencarian suara disembunyikan (YouTube, Google, Bing, DDG); mikrofon diblokir untuk semua situs |
| Penyaringan | SafeSearch dipaksa (Google, Bing, DDG, Yahoo); YouTube Restricted Mode via header resmi `YouTube-Restrict`; blokir situs dewasa, video chat acak, media sosial, kata kunci di alamat, pencarian, **dan judul halaman** (termasuk judi online), dan daftar blokir sendiri |
| YouTube | Sembunyikan iklan & blokir klik iklan; iklan video ditutup, dibisukan, dan dilewati otomatis; bahasa utama (paling atas di pencarian) + filter bahasa video (deteksi dari judul); kata tersembunyi (video yang memuatnya hilang dari beranda/pencarian/samping); sembunyikan video pendek (durasi di bawah batas, bukan hanya Shorts); sembunyikan komentar/live chat, autoplay, rekomendasi; "Beranda pilihan" (feed diganti topik & channel pilihan orang tua); channel favorit (videonya tampil di beranda; mode whitelist = hanya channel ini) dan daftar channel diblokir |
| Umur | Profil balita / anak / praremaja / remaja dengan setelan bawaan berbeda; semua bisa diubah |
| Waktu layar | Batas menit per hari untuk situs hiburan; orang tua bisa menambah waktu |
| Orang tua | Password (PBKDF2), kunci halaman `chrome://extensions`, buka situs sementara dari halaman blokir, batas percobaan password |
| Anti-bypass | Skrip Chrome policy untuk macOS & Windows: matikan Incognito/Tamu, paksa SafeSearch, kunci ekstensi |

## Struktur
```
extension/                 ← folder yang di-"Load unpacked" / di-zip ke Web Store
  manifest.json
  icons/                   ← dibuat oleh scripts/make_icons.py
  src/background/          service worker (password, aturan, waktu layar)
  src/content/             skrip & CSS per situs
  src/pages/               onboarding, opsi orang tua, popup, halaman blokir
  src/shared/              defaults (profil & daftar), rules (DNR), crypto
policy/macos|windows/      skrip Chrome policy
docs/                      panduan orang tua, kebijakan privasi, teks Web Store
test/                      tes Node (tanpa dependensi)
```

## Menjalankan
```bash
make test        # tes pembangun aturan & normalisasi pengaturan
make zip         # dist/ruang-aman-anak-<versi>.zip untuk Chrome Web Store
make icons       # buat ulang ikon
```
Pasang untuk dicoba: `chrome://extensions` → aktifkan **Developer mode** → **Load unpacked** → pilih folder `extension/`.

Lihat [docs/PANDUAN-ORANG-TUA.md](docs/PANDUAN-ORANG-TUA.md) untuk pemasangan lengkap & penguncian,
dan [docs/CHROME-WEB-STORE.md](docs/CHROME-WEB-STORE.md) untuk publikasi.

## Catatan teknis
- Blokir utama memakai `declarativeNetRequest` (aturan dinamis dibangun ulang tiap pengaturan berubah,
  lihat `src/shared/rules.js`). Content script hanya menangani navigasi SPA dan menyembunyikan elemen.
- Selector CSS YouTube bisa berubah sewaktu-waktu; perbaiki di `src/content/youtube.css` / `youtube.js`.
- Password tidak bisa dipulihkan. Reset = hapus & pasang ulang ekstensi (karena itu ekstensi perlu dikunci dengan policy).
