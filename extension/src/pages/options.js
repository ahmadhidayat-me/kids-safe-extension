import { profileForAge, settingsForAge } from '../shared/defaults.js';

const $ = id => document.getElementById(id);
const send = msg => chrome.runtime.sendMessage(msg);

// Bagian pengaturan dirender dari data agar mudah ditambah.
const SECTIONS = [
  {
    title: 'Video pendek & suara',
    items: [
      ['hideShorts', 'Hilangkan YouTube Shorts & blokir TikTok', 'Link Shorts dibuka sebagai video biasa; rak & tab Shorts disembunyikan.'],
      ['hideSocialReels', 'Hilangkan Reels Instagram & Facebook', ''],
      ['hideVoiceSearch', 'Sembunyikan tombol pencarian suara', 'YouTube, Google, Bing, DuckDuckGo.'],
      ['blockMicrophone', 'Blokir akses mikrofon untuk semua situs', 'Pencarian suara tidak berfungsi walau tombolnya muncul.']
    ]
  },
  {
    title: 'Penyaringan konten',
    items: [
      ['safeSearch', 'Paksa SafeSearch', 'Google, Bing, DuckDuckGo, Yahoo.'],
      ['youtubeRestrict', 'Mode Terbatas YouTube', '', 'select', [['strict', 'Ketat'], ['moderate', 'Sedang'], ['off', 'Mati']]],
      ['blockAdult', 'Blokir situs dewasa & video chat acak', ''],
      ['blockSocial', 'Blokir media sosial', 'Instagram, Facebook, X, Snapchat, Discord, Reddit, dll.'],
      ['keywordFilter', 'Blokir kata kunci terlarang', 'Berlaku untuk alamat situs, kata pencarian, dan judul halaman (title bar).'],
      ['keywords', 'Daftar kata kunci (satu per baris)', 'Halaman diblokir jika alamat atau judulnya mengandung salah satu kata ini.', 'list'],
      ['customBlocklist', 'Situs tambahan yang diblokir (satu domain per baris)', 'mis. contoh.com', 'list']
    ]
  },
  {
    title: 'YouTube',
    items: [
      ['hideComments', 'Sembunyikan komentar & live chat', ''],
      ['disableAutoplay', 'Matikan autoplay', 'Video berikutnya tidak diputar otomatis.'],
      ['hideRecommendations', 'Sembunyikan rekomendasi', 'Daftar di samping video dan layar akhir video.'],
      ['hideHomeFeed', 'Sembunyikan beranda', 'Anak harus mencari video, tidak disuguhi feed.'],
      ['ytChannelWhitelist', 'Hanya channel pilihan orang tua', 'Video dari channel lain diblokir.'],
      ['ytChannels', 'Channel yang diizinkan (@handle atau URL channel, satu per baris)', '', 'list']
    ]
  },
  {
    title: 'Mode daftar putih',
    items: [
      ['whitelistMode', 'Hanya situs yang diizinkan', 'Cocok untuk balita. Semua situs lain diblokir.'],
      ['allowlist', 'Situs yang diizinkan (satu domain per baris)', '', 'list']
    ]
  }
];
const SECURITY = [
  ['lockExtensionsPage', 'Kunci halaman chrome://extensions', 'Anak tidak bisa mematikan ekstensi tanpa password.']
];

function renderItem([key, title, desc, kind = 'bool', options]) {
  const wrap = document.createElement('div');
  if (kind === 'bool') {
    wrap.className = 'toggle';
    wrap.innerHTML = `<div><div class="t"></div><div class="d"></div></div>
      <label class="switch"><input type="checkbox" data-key="${key}"><i></i></label>`;
    wrap.querySelector('input').setAttribute('aria-label', title);
  } else if (kind === 'select') {
    wrap.className = 'toggle';
    wrap.innerHTML = `<div><div class="t"></div><div class="d"></div></div><select data-key="${key}" style="width:140px"></select>`;
    const sel = wrap.querySelector('select');
    for (const [v, label] of options) sel.add(new Option(label, v));
  } else {
    wrap.className = 'field';
    wrap.innerHTML = `<div class="t" style="font-weight:600;margin:10px 0 6px"></div><textarea data-key="${key}" data-list="1"></textarea><div class="d small muted"></div>`;
  }
  wrap.querySelector('.t').textContent = title;
  wrap.querySelector('.d').textContent = desc;
  return wrap;
}

for (const s of SECTIONS) {
  const card = document.createElement('div');
  card.className = 'card';
  card.innerHTML = '<h2></h2>';
  card.querySelector('h2').textContent = s.title;
  s.items.forEach(i => card.appendChild(renderItem(i)));
  $('sections').appendChild(card);
}
SECURITY.forEach(i => $('securityToggles').appendChild(renderItem(i)));

// ---------- isi & baca form ----------
let current = null;

function fill(s) {
  current = s;
  for (const el of document.querySelectorAll('[data-key]')) {
    const v = s[el.dataset.key];
    if (el.type === 'checkbox') el.checked = Boolean(v);
    else if (el.dataset.list) el.value = (v || []).join('\n');
    else el.value = v ?? '';
  }
  updateProfileLabel();
}

function read() {
  const s = { ...current };
  for (const el of document.querySelectorAll('[data-key]')) {
    const k = el.dataset.key;
    if (el.type === 'checkbox') s[k] = el.checked;
    else if (el.dataset.list) s[k] = el.value.split('\n').map(x => x.trim()).filter(Boolean);
    else if (el.type === 'number') s[k] = Number(el.value);
    else s[k] = el.value;
  }
  s.profile = profileForAge(s.childAge).id;
  return s;
}

function updateProfileLabel() {
  const age = document.querySelector('[data-key="childAge"]').value;
  $('profileLabel').textContent = 'Profil: ' + profileForAge(age).label;
}
document.querySelector('[data-key="childAge"]').addEventListener('input', updateProfileLabel);

$('applyAge').addEventListener('click', () => {
  const s = read();
  fill(settingsForAge(s.childAge, { childName: s.childName, keywords: s.keywords, customBlocklist: s.customBlocklist, allowlist: s.allowlist, ytChannels: s.ytChannels }));
  $('saveMsg').textContent = 'Setelan umur diterapkan. Klik Simpan untuk memakai.';
});

// ---------- tampilan ----------
function showUsage(st) {
  const limit = st.limitMinutes;
  const used = st.usedMinutes;
  const pct = limit ? Math.min(100, Math.round((used / limit) * 100)) : 0;
  $('usageBar').firstElementChild.style.width = pct + '%';
  $('usageBar').classList.toggle('low', limit && limit - used <= 5);
  $('usageText').textContent = limit ? `Hari ini terpakai ${used} dari ${limit} menit.` : `Hari ini terpakai ${used} menit (tanpa batas).`;
}

async function refresh() {
  const st = await send({ type: 'getStatus' });
  $('noPassword').hidden = st.hasPassword;
  $('lockScreen').hidden = !st.hasPassword || st.admin;
  $('settingsForm').hidden = !st.admin;
  $('lockBtn').hidden = !st.admin;
  $('incogWarn').hidden = st.incognitoAllowed;
  if (st.admin) { fill(st.settings); showUsage(st); }
  else if (st.hasPassword) $('unlockPw').focus();
}

$('lockScreen').addEventListener('submit', async e => {
  e.preventDefault();
  const r = await send({ type: 'unlockAdmin', password: $('unlockPw').value });
  $('unlockPw').value = '';
  $('unlockErr').hidden = r.ok;
  $('unlockErr').textContent = r.error || '';
  if (r.ok) refresh();
});

$('lockBtn').addEventListener('click', async () => { await send({ type: 'lockAdmin' }); refresh(); });

$('settingsForm').addEventListener('submit', async e => {
  e.preventDefault();
  const r = await send({ type: 'saveSettings', settings: read() });
  if (!r.ok) { $('saveMsg').textContent = '❌ ' + r.error; return refresh(); }
  fill(r.settings);
  $('saveMsg').textContent = '✅ Tersimpan ' + new Date().toLocaleTimeString('id-ID');
});

$('resetUsage').addEventListener('click', async () => {
  const r = await send({ type: 'resetUsage' });
  if (r.ok) showUsage(await send({ type: 'getStatus' }));
});

$('changePw').addEventListener('click', async () => {
  const r = await send({ type: 'changePassword', oldPassword: $('oldPw').value, newPassword: $('newPw').value });
  $('pwMsg').hidden = false;
  $('pwMsg').className = 'msg ' + (r.ok ? 'ok' : 'err');
  $('pwMsg').textContent = r.ok ? 'Password diganti.' : r.error;
  if (r.ok) { $('oldPw').value = ''; $('newPw').value = ''; }
});

refresh();
