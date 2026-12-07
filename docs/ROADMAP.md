# Roadmap
Format: `[x]` selesai · `[ ]` belum · `[~]` ditunda — versi/alasan singkat.

## Selesai
- [x] v0.1.0 Shorts/Reels/TikTok off, mic & voice search off, SafeSearch, YT Restrict header
- [x] v0.1.0 blokir dewasa/sosmed/judi/kata kunci URL, profil umur, waktu layar, password PBKDF2
- [x] v0.1.0 guard chrome://extensions, izin sementara, policy macOS/Windows, docs privasi & CWS
- [x] v0.2.0 blokir berdasarkan judul halaman (title bar)
- [x] v0.3.0 YouTube: kata tersembunyi (sembunyikan video + blokir tonton), kata kunci juga sembunyikan video; opsi bertab
- [x] v0.4.0 daftar channel YouTube: mode whitelist / blacklist (default blacklist)
- [x] graphify: graf di `graphify-out/` (lokal, di-.gitignore) + git hook rebuild otomatis + `graphify claude install`

## Belum
- [ ] Cek mata selector YouTube (Shorts/komentar/mic) di Chrome nyata
- [ ] Jadwal jam (mis. jam tidur/sekolah)
- [ ] Kata kunci: opsi batas kata (hindari "judi" ⊂ "judicial")
- [ ] Log aktivitas lokal untuk orang tua
- [ ] Filter bahasa video (chrome.i18n.detectLanguage pada judul) & kategori/isFamilySafe

## Ditunda
- [~] Publikasi Chrome Web Store — akun belum dibuat
- [~] Paksa-pasang via policy (butuh ID Web Store)
