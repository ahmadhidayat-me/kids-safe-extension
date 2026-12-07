# Kebijakan Privasi — Ruang Aman Anak

_Terakhir diperbarui: 7 Desember 2026_

Ruang Aman Anak **tidak mengumpulkan, mengirim, atau menjual data apa pun**.

- Semua pengaturan, hash password orang tua, dan hitungan waktu layar disimpan di perangkat
  (`chrome.storage.local`) dan tidak pernah dikirim ke server mana pun. Ekstensi tidak memiliki server.
- Alamat halaman yang dibuka hanya diperiksa di perangkat untuk menentukan apakah halaman perlu diblokir;
  alamat tersebut tidak disimpan sebagai riwayat dan tidak dikirim ke mana pun.
- Password orang tua disimpan sebagai hash PBKDF2-SHA256 dengan salt acak, bukan teks asli.
- Tidak ada iklan, analitik, atau pelacak pihak ketiga.

## Alasan izin
| Izin | Kegunaan |
|---|---|
| `declarativeNetRequest`, akses ke semua situs | Memblokir situs/kata kunci dan klik iklan, memaksa SafeSearch, mengirim header Mode Terbatas YouTube |
| `storage` | Menyimpan pengaturan di perangkat |
| `tabs` | Mengunci halaman `chrome://extensions` dan mengarahkan ke halaman blokir |
| `alarms` | Mengatur ulang waktu layar tiap hari dan mengakhiri izin sementara |
| `contentSettings` | Memblokir akses mikrofon (pencarian suara) |
| Content script | Menyembunyikan Shorts, Reels, tombol suara, komentar; menghitung waktu layar situs hiburan |

Pertanyaan: hubungi pengembang melalui halaman ekstensi di Chrome Web Store.
