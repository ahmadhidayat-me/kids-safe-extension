# Memasang Chrome policy untuk anak di Windows (jalankan PowerShell sebagai Administrator).
#
#   .\install-policy.ps1                          # tanpa paksa-pasang ekstensi
#   .\install-policy.ps1 -ExtensionId <ID>        # + paksa-pasang dari Chrome Web Store
#   .\install-policy.ps1 -Uninstall               # hapus semua policy di atas
param(
  [string]$ExtensionId = "",
  [switch]$Uninstall
)
$ErrorActionPreference = "Stop"

$principal = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
  Write-Error "Jalankan PowerShell sebagai Administrator."
}

$key = "HKLM:\SOFTWARE\Policies\Google\Chrome"
$names = @("IncognitoModeAvailability","BrowserGuestModeEnabled","BrowserAddPersonEnabled","ForceGoogleSafeSearch",
           "ForceYouTubeRestrict","SafeSitesFilterBehavior","AllowDeletingBrowserHistory",
           "ExtensionDeveloperModeSettings","DeveloperToolsAvailability")

if ($Uninstall) {
  foreach ($n in $names) { Remove-ItemProperty -Path $key -Name $n -ErrorAction SilentlyContinue }
  Remove-Item -Path "$key\ExtensionInstallForcelist" -Recurse -ErrorAction SilentlyContinue
  Write-Host "Policy dihapus. Buka chrome://policy lalu Reload policies."
  exit 0
}

if ($ExtensionId -and $ExtensionId -notmatch '^[a-p]{32}$') { Write-Error "ID ekstensi tidak valid: $ExtensionId" }

New-Item -Path $key -Force | Out-Null
Set-ItemProperty -Path $key -Name IncognitoModeAvailability -Value 1 -Type DWord
Set-ItemProperty -Path $key -Name BrowserGuestModeEnabled -Value 0 -Type DWord
Set-ItemProperty -Path $key -Name BrowserAddPersonEnabled -Value 0 -Type DWord
Set-ItemProperty -Path $key -Name ForceGoogleSafeSearch -Value 1 -Type DWord
Set-ItemProperty -Path $key -Name ForceYouTubeRestrict -Value 2 -Type DWord
Set-ItemProperty -Path $key -Name SafeSitesFilterBehavior -Value 1 -Type DWord
Set-ItemProperty -Path $key -Name AllowDeletingBrowserHistory -Value 0 -Type DWord

if ($ExtensionId) {
  $fl = "$key\ExtensionInstallForcelist"
  New-Item -Path $fl -Force | Out-Null
  Set-ItemProperty -Path $fl -Name "1" -Value "$ExtensionId;https://clients2.google.com/service/update2/crx" -Type String
  Set-ItemProperty -Path $key -Name ExtensionDeveloperModeSettings -Value 1 -Type DWord
  Set-ItemProperty -Path $key -Name DeveloperToolsAvailability -Value 2 -Type DWord
} else {
  Write-Warning "Tanpa -ExtensionId, ekstensi tidak dikunci (versi 'load unpacked' butuh mode pengembang)."
}

Write-Host "Selesai. Buka chrome://policy lalu klik Reload policies."
