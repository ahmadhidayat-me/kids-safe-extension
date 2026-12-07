# Panduan Orang Tua

## 1. Pasang ekstensi
**Dari Chrome Web Store** (disarankan, setelah dipublikasikan): klik *Tambahkan ke Chrome*.

**Versi pengembangan:** `chrome://extensions` → aktifkan *Developer mode* → *Load unpacked* → pilih folder `extension/`.

Setelah terpasang, halaman *Selamat datang* terbuka otomatis. Isi umur anak dan buat **password orang tua**.

## 2. Atur sesuai umur
| Profil | Umur | Setelan bawaan |
|---|---|---|
| Balita | 0–5 | Hanya situs pilihan orang tua, hanya channel YouTube pilihan, beranda YouTube disembunyikan, 30 menit/hari |
| Anak | 6–9 | Mode Terbatas ketat, media sosial diblokir, tanpa komentar/rekomendasi/beranda, 60 menit/hari |
| Praremaja | 10–12 | Seperti Anak, beranda YouTube tetap tampil, 90 menit/hari |
| Remaja | 13–17 | Mode Terbatas sedang, media sosial boleh (Reels tetap disembunyikan), 120 menit/hari |

Di semua profil selalu aktif: tanpa Shorts/Reels/TikTok, tanpa pencarian suara, mikrofon diblokir, SafeSearch,
blokir situs dewasa & kata kunci, dan halaman `chrome://extensions` dikunci.

Ubah kapan saja lewat ikon ekstensi → **Pengaturan orang tua** (perlu password). Sesi terbuka 15 menit lalu terkunci lagi.

## 3. Saat anak menemui halaman blokir
Buka bagian **Untuk orang tua** di halaman blokir, masukkan password, lalu:
- **Situs diblokir** → izinkan sementara (15 menit – 2 jam).
- **Waktu habis** → tambah waktu hari ini.
- **Channel YouTube belum diizinkan** (mode whitelist) → tambahkan channel ke daftar Channel favorit.
- **Channel YouTube diblokir** (ada di daftar Channel yang diblokir) atau **video disembunyikan** → buka pengaturan untuk mengubah daftar.

## 4. Kunci agar tidak bisa dimatikan (penting)
Ekstensi sendiri tidak bisa mencegah anak membuka jendela **Incognito**, profil **Tamu**, atau menghapus ekstensi.
Gunakan Chrome policy:

### macOS
```bash
./policy/macos/generate-mobileconfig.sh <ID_EKSTENSI>
```
Buka file `.mobileconfig` yang dihasilkan → **System Settings → General → Device Management** → *Install*.

### Windows (PowerShell sebagai Administrator)
```powershell
.\policy\windows\install-policy.ps1 -ExtensionId <ID_EKSTENSI>
```

Periksa di `chrome://policy` → *Reload policies*.

Policy yang dipasang:
| Policy | Efek |
|---|---|
| `IncognitoModeAvailability = 1` | Incognito dimatikan |
| `BrowserGuestModeEnabled = false`, `BrowserAddPersonEnabled = false` | Tidak bisa membuat profil Tamu / baru |
| `ForceGoogleSafeSearch`, `ForceYouTubeRestrict = 2` | SafeSearch & Mode Terbatas ketat dari Chrome sendiri |
| `SafeSitesFilterBehavior = 1` | Filter situs dewasa bawaan Google |
| `AllowDeletingBrowserHistory = false` | Riwayat tidak bisa dihapus |
| `ExtensionInstallForcelist` *(dengan ID)* | Ekstensi otomatis terpasang dan **tidak bisa dihapus/dimatikan** |
| `ExtensionDeveloperModeSettings = 1`, `DeveloperToolsAvailability = 2` *(dengan ID)* | Mode pengembang & DevTools dimatikan |

> Paksa-pasang (`ExtensionInstallForcelist`) di Mac/Windows rumahan hanya berlaku untuk ekstensi dari
> **Chrome Web Store**. Untuk versi *Load unpacked*, jalankan skrip **tanpa ID**: Incognito/Tamu tetap mati,
> tapi ekstensi belum terkunci.

### Lainnya
- Beri anak **akun pengguna biasa (bukan admin)** di komputer supaya policy tidak bisa dihapus.
- Jika anak memakai browser lain (Safari, Edge, Firefox), batasi lewat **Screen Time** (macOS) atau
  **Microsoft Family Safety** (Windows).
- Untuk Chromebook/Android, gunakan **Google Family Link**.

## 5. Lupa password
Password tidak bisa dipulihkan. Hapus ekstensi (setelah melepas policy jika terkunci), lalu pasang lagi.
