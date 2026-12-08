# Roadmap
Format: `[x]` selesai · `[ ]` belum · `[~]` ditunda — versi/alasan singkat.

## Selesai
- [x] v0.1.0 Shorts/Reels/TikTok off, mic & voice search off, SafeSearch, YT Restrict header
- [x] v0.1.0 blokir dewasa/sosmed/judi/kata kunci URL, profil umur, waktu layar, password PBKDF2
- [x] v0.1.0 guard chrome://extensions, izin sementara, policy macOS/Windows, docs privasi & CWS
- [x] v0.2.0 blokir berdasarkan judul halaman (title bar)
- [x] v0.3.0 YouTube: kata tersembunyi (sembunyikan video + blokir tonton), kata kunci juga sembunyikan video; opsi bertab
- [x] v0.4.0 daftar channel YouTube: mode whitelist / blacklist (default blacklist)
- [x] v0.5.0 filter bahasa video YouTube (chrome.i18n.detectLanguage; id ⊃ ms/jv/su; mode ketat opsional)
- [x] v0.6.0 iklan: sembunyikan (YouTube & Google Search), blokir klik iklan, sembunyikan tombol CTA iklan video
- [x] v0.7.0 Beranda pilihan: feed YouTube diganti sapaan, sisa waktu, tombol topik, kartu channel pilihan
- [x] v0.8.0 sembunyikan video pendek (durasi < batas, juga channel whitelist) + blokir di halaman tonton
- [x] v0.9.0 channel favorit (whitelist) selalu ada + daftar blokir terpisah; beranda: rak video terbaru per channel (otomatis 12/8/4)
- [x] v0.10.0 bahasa utama (paling atas di pencarian) + bahasa tambahan; iklan video: gambar ditutup, dibisukan, kartu/tautan hilang, Lewati otomatis
- [x] v0.10.1 urutan pencarian: utama → tambahan → tidak jelas → lain; deteksi dibantu kata umum ID/EN
- [x] v0.11.0 daftar bawaan: 6 channel favorit anak + 19 kata tersembunyi YouTube; tombol "Tambahkan daftar bawaan"; perbaikan panel beranda ganda
- [x] graphify: graf di `graphify-out/` (lokal, di-.gitignore) + git hook rebuild otomatis + `graphify claude install`

## Belum
- [ ] Sembunyikan video AI: label YouTube "Altered or synthetic content" (blokir di halaman tonton) + daftar kata AI bawaan yang bisa diedit (AI, #ai, Sora, Veo, Kling, Dreamina, …; cocok kata utuh); nyala bawaan Balita/Anak
- [ ] Uji iklan video asli (headless tidak dapat iklan; baru diuji simulasi): selektor tombol Lewati & kartu iklan
- [ ] Cek mata selector YouTube (Shorts/komentar/mic) di Chrome nyata
- [ ] Jadwal jam (mis. jam tidur/sekolah)
- [ ] Kata kunci: opsi batas kata (hindari "judi" ⊂ "judicial")
- [ ] Log aktivitas lokal untuk orang tua
- [ ] Filter kategori video & isFamilySafe (butuh baca ytInitialPlayerResponse di MAIN world)
- [ ] Akurasi bahasa: judul Indonesia pendek sering 'tidak jelas' → mode ketat kurang berguna

## Ditunda
- [~] Blokir iklan video (pre-roll) — sengaja tidak (dilawan YouTube); sebagai gantinya ditutup + dibisukan + Lewati otomatis
- [~] Publikasi Chrome Web Store — akun belum dibuat
- [~] Paksa-pasang via policy (butuh ID Web Store)
