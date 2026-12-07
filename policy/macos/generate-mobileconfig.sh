#!/usr/bin/env bash
# Membuat profil konfigurasi macOS (.mobileconfig) berisi Chrome policy untuk anak.
#
# Pakai:
#   ./generate-mobileconfig.sh                 # tanpa paksa-pasang ekstensi
#   ./generate-mobileconfig.sh <EXTENSION_ID>  # + paksa-pasang dari Chrome Web Store (tidak bisa dihapus)
#
# Lalu buka file .mobileconfig hasilnya dan pasang lewat
# System Settings → General → Device Management (perlu password admin Mac).
set -euo pipefail

EXT_ID="${1:-}"
OUT="${2:-RuangAmanAnak-Chrome.mobileconfig}"
uuid() { uuidgen | tr '[:upper:]' '[:lower:]'; }

if [[ -n "$EXT_ID" && ! "$EXT_ID" =~ ^[a-p]{32}$ ]]; then
  echo "ID ekstensi tidak valid (harus 32 huruf a-p): $EXT_ID" >&2
  exit 1
fi

FORCE=""
if [[ -n "$EXT_ID" ]]; then
  FORCE="
      <key>ExtensionInstallForcelist</key>
      <array><string>${EXT_ID};https://clients2.google.com/service/update2/crx</string></array>
      <key>ExtensionDeveloperModeSettings</key><integer>1</integer>
      <key>DeveloperToolsAvailability</key><integer>2</integer>"
else
  echo "Catatan: tanpa EXTENSION_ID, ekstensi tidak dikunci. Mode pengembang & DevTools tetap diizinkan" >&2
  echo "         agar ekstensi versi 'load unpacked' tetap berjalan." >&2
fi

cat > "$OUT" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>PayloadContent</key>
  <array>
    <dict>
      <key>PayloadType</key><string>com.google.Chrome</string>
      <key>PayloadVersion</key><integer>1</integer>
      <key>PayloadIdentifier</key><string>id.ruangaman.chrome.policy</string>
      <key>PayloadUUID</key><string>$(uuid)</string>
      <key>PayloadDisplayName</key><string>Chrome — Ruang Aman Anak</string>
      <key>IncognitoModeAvailability</key><integer>1</integer>
      <key>BrowserGuestModeEnabled</key><false/>
      <key>BrowserAddPersonEnabled</key><false/>
      <key>ForceGoogleSafeSearch</key><true/>
      <key>ForceYouTubeRestrict</key><integer>2</integer>
      <key>SafeSitesFilterBehavior</key><integer>1</integer>
      <key>AllowDeletingBrowserHistory</key><false/>${FORCE}
    </dict>
  </array>
  <key>PayloadDisplayName</key><string>Ruang Aman Anak — Chrome</string>
  <key>PayloadDescription</key><string>Mematikan Incognito/Tamu, memaksa SafeSearch &amp; YouTube Mode Terbatas, dan mengunci ekstensi Ruang Aman Anak.</string>
  <key>PayloadIdentifier</key><string>id.ruangaman.profile</string>
  <key>PayloadType</key><string>Configuration</string>
  <key>PayloadScope</key><string>System</string>
  <key>PayloadUUID</key><string>$(uuid)</string>
  <key>PayloadVersion</key><integer>1</integer>
</dict>
</plist>
PLIST

plutil -lint "$OUT" >/dev/null
echo "Dibuat: $OUT"
echo "Pasang: buka file ini, lalu System Settings → General → Device Management → Install."
echo "Cek di Chrome: chrome://policy → Reload policies."
