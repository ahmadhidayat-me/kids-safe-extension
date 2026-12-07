import { profileForAge } from '../shared/defaults.js';

const $ = id => document.getElementById(id);
const st = await chrome.runtime.sendMessage({ type: 'getStatus' });

$('startSetup').onclick = () => chrome.tabs.create({ url: chrome.runtime.getURL('src/pages/onboarding.html') });
$('openOptions').onclick = () => chrome.runtime.openOptionsPage();

if (!st.hasPassword) {
  $('setup').hidden = false;
} else {
  const s = st.settings;
  $('main').hidden = false;
  $('hello').textContent = `${s.childName ? 'Halo, ' + s.childName + '! ' : ''}${profileForAge(s.childAge).label}`;

  if (st.limitMinutes) {
    const left = Math.max(0, st.limitMinutes - st.usedMinutes);
    $('bar').firstElementChild.style.width = Math.min(100, (st.usedMinutes / st.limitMinutes) * 100) + '%';
    $('bar').classList.toggle('low', left <= 5);
    $('timeText').textContent = `Sisa waktu hiburan hari ini: ${left} menit`;
  } else {
    $('timeBox').hidden = true;
  }

  const items = [
    [s.hideShorts, 'Shorts, Reels & TikTok dimatikan'],
    [s.hideVoiceSearch || s.blockMicrophone, 'Pencarian suara dimatikan'],
    [s.safeSearch, 'SafeSearch aktif'],
    [s.youtubeRestrict !== 'off', 'Mode Terbatas YouTube aktif'],
    [s.blockAdult, 'Situs dewasa diblokir'],
    [s.blockSocial, 'Media sosial diblokir'],
    [s.whitelistMode, 'Hanya situs pilihan orang tua'],
    [s.ytChannelWhitelist, `Hanya ${s.ytAllowedChannels.length} channel YouTube favorit`],
    [!s.ytChannelWhitelist && s.ytAllowedChannels.length, `${s.ytAllowedChannels.length} channel favorit di beranda YouTube`],
    [s.ytBlockedChannels.length, `${s.ytBlockedChannels.length} channel YouTube diblokir`],
    [s.hideAds, 'Iklan disembunyikan, iklan video ditutup & dilewati otomatis'],
    [s.ytPrimaryLang, `Bahasa utama YouTube: ${s.ytPrimaryLang} (paling atas di pencarian)`],
    [s.ytLangFilter, `Bahasa YouTube: ${[s.ytPrimaryLang, ...s.ytLangs].filter(Boolean).join(', ') || '(belum dipilih)'}`],
    [s.ytMinSeconds > 0, `Video YouTube di bawah ${s.ytMinSeconds} detik disembunyikan`],
    [s.ytHiddenWords.length, `${s.ytHiddenWords.length} kata disembunyikan di YouTube`]
  ];
  for (const [on, text] of items) {
    if (!on) continue;
    const li = document.createElement('li');
    li.textContent = '✅ ' + text;
    $('list').appendChild(li);
  }
}
