import { profileForAge, settingsForAge, LANGUAGES, DEFAULT_YT_CHANNELS, DEFAULT_YT_HIDDEN_WORDS } from '../shared/defaults.js';

const $ = id => document.getElementById(id);
const send = msg => chrome.runtime.sendMessage(msg);

// Tab & isi pengaturan dirender dari data agar mudah ditambah.
// `cards` = kartu yang dirender; tab tanpa `cards` memakai panel statis di options.html.
const TABS = [
  { id: 'umum', icon: '👧', label: 'Anak & waktu', lead: 'Umur menentukan setelan bawaan. Waktu layar berlaku untuk situs hiburan.' },
  {
    id: 'video', icon: '🎬', label: 'Video pendek & suara', lead: 'Shorts, Reels, TikTok, dan pencarian suara.',
    cards: [{
      title: 'Video pendek & suara',
      items: [
        ['hideShorts', 'Hilangkan YouTube Shorts & blokir TikTok', 'Link Shorts dibuka sebagai video biasa; rak & tab Shorts disembunyikan.'],
        ['hideSocialReels', 'Hilangkan Reels Instagram & Facebook', ''],
        ['hideVoiceSearch', 'Sembunyikan tombol pencarian suara', 'YouTube, Google, Bing, DuckDuckGo.'],
        ['blockMicrophone', 'Blokir akses mikrofon untuk semua situs', 'Pencarian suara tidak berfungsi walau tombolnya muncul.']
      ]
    }]
  },
  {
    id: 'filter', icon: '🛡️', label: 'Penyaringan konten', lead: 'Berlaku di semua situs.',
    cards: [
      {
        title: 'Mesin pencari & situs',
        items: [
          ['safeSearch', 'Paksa SafeSearch', 'Google, Bing, DuckDuckGo, Yahoo.'],
          ['blockAdult', 'Blokir situs dewasa & video chat acak', ''],
          ['blockSocial', 'Blokir media sosial', 'Instagram, Facebook, X, Snapchat, Discord, Reddit, dll.'],
          ['customBlocklist', 'Situs tambahan yang diblokir (satu domain per baris)', 'mis. contoh.com', 'list']
        ]
      },
      {
        title: 'Kata kunci terlarang',
        items: [
          ['keywordFilter', 'Blokir kata kunci terlarang', 'Halaman diblokir jika alamat, kata pencarian, atau judulnya (title bar) memuat kata ini. Di YouTube, video yang memuatnya juga disembunyikan.'],
          ['keywords', 'Daftar kata kunci (satu per baris)', 'Minimal 3 huruf. Hindari kata yang terlalu umum.', 'list']
        ]
      }
    ]
  },
  {
    id: 'youtube', icon: '▶️', label: 'YouTube', lead: 'Tampilan dan isi YouTube.',
    cards: [
      {
        title: 'Kata tersembunyi',
        items: [
          ['ytHiddenWords', 'Video dengan kata ini tidak ditampilkan (satu per baris)', 'Dicocokkan ke judul, deskripsi, dan nama channel di beranda, pencarian, dan daftar samping. Video yang dibuka langsung juga diblokir. Contoh: anomali, anomaly.', 'list']
        ]
      },
      {
        title: 'Bahasa video',
        id: 'langCard',
        items: [
          ['ytPrimaryLang', 'Bahasa utama', 'Di hasil pencarian, video berbahasa ini ditaruh paling atas. Bahasa utama selalu boleh tampil.', 'select', [['', 'Tidak ada'], ...LANGUAGES]],
          ['ytLangFilter', 'Hanya tampilkan video dalam bahasa utama & tambahan', 'Bahasa ditebak dari judul (dan awal deskripsi di halaman tonton) oleh pendeteksi bahasa bawaan Chrome.'],
          ['ytLangs', 'Bahasa tambahan yang boleh tampil', 'Filter tambahan selain bahasa utama. Indonesia otomatis ikut menerima Melayu, Jawa, dan Sunda, karena judul Indonesia sering terdeteksi sebagai bahasa itu.', 'langs'],
          ['ytLangStrict', 'Ketat: sembunyikan juga video yang bahasanya tidak jelas', 'Hati-hati: judul pendek, nama, dan banyak judul Indonesia tidak bisa ditebak dengan yakin, sehingga opsi ini ikut menyembunyikan banyak video yang sebenarnya boleh. Tanpa opsi ini, video seperti itu tetap tampil.']
        ]
      },
      {
        title: 'Tampilan',
        items: [
          ['hideAds', 'Sembunyikan iklan & blokir klik iklan', 'Iklan di beranda, pencarian, samping video, dan Google Search disembunyikan; klik iklan diarahkan ke halaman blokir. Iklan video tetap diputar, tetapi gambarnya ditutup, suaranya dibisukan, kartu & tautan iklan disembunyikan, dan tombol "Lewati" ditekan otomatis begitu tersedia.'],
          ['ytMinSeconds', 'Sembunyikan video pendek', 'Video biasa yang durasinya di bawah batas ini (mirip Shorts) disembunyikan dari daftar dan diblokir saat dibuka, termasuk dari channel whitelist.', 'select', [['0', 'Mati'], ['60', '< 1 menit'], ['90', '< 1½ menit'], ['120', '< 2 menit'], ['180', '< 3 menit']]],
          ['youtubeRestrict', 'Mode Terbatas YouTube', '', 'select', [['strict', 'Ketat'], ['moderate', 'Sedang'], ['off', 'Mati']]],
          ['hideComments', 'Sembunyikan komentar & live chat', ''],
          ['disableAutoplay', 'Matikan autoplay', 'Video berikutnya tidak diputar otomatis.'],
          ['hideRecommendations', 'Sembunyikan rekomendasi', 'Daftar di samping video dan layar akhir video.'],
          ['hideHomeFeed', 'Ganti beranda dengan "Beranda pilihan"', 'Feed YouTube disembunyikan dan diganti topik & channel pilihan Anda (atur di kartu Beranda pilihan).']
        ]
      },
      {
        title: 'Beranda pilihan',
        id: 'homeCard',
        items: [
          ['ytHomeTopics', 'Tombol topik (satu per baris)', 'Tiap tombol membuka pencarian YouTube untuk topik itu. Emoji di depan hanya hiasan. Contoh: 🎵 Lagu anak', 'list'],
          ['ytHomeVideosPerChannel', 'Video per channel favorit', 'Video terbaru tiap channel favorit (kartu Daftar channel) tampil di beranda. Otomatis: 1 channel = 12 video, 2–3 channel = 8, 4 atau lebih = 4.', 'select', [['0', 'Otomatis'], ['4', '4 video'], ['8', '8 video'], ['12', '12 video']]]
        ]
      },
      {
        title: 'Daftar channel',
        id: 'channelCard',
        items: [
          ['ytAllowedChannels', 'Channel favorit / whitelist (satu per baris)', 'Video terbarunya tampil di beranda YouTube. Tulis @handle atau tempel URL channel. Contoh: @cocomelon', 'list'],
          ['ytChannelWhitelist', 'Mode whitelist: HANYA channel favorit yang boleh ditonton', 'Tidak dicentang = channel lain tetap boleh, kecuali yang diblokir.'],
          ['ytBlockedChannels', 'Channel yang diblokir (satu per baris)', 'Selalu disembunyikan dan diblokir, di mode apa pun.', 'list']
        ]
      }
    ]
  },
  {
    id: 'putih', icon: '✅', label: 'Daftar putih', lead: 'Cocok untuk balita: hanya situs pilihan yang bisa dibuka.',
    cards: [{
      title: 'Mode daftar putih',
      items: [
        ['whitelistMode', 'Hanya situs yang diizinkan', 'Semua situs lain diblokir.'],
        ['allowlist', 'Situs yang diizinkan (satu domain per baris)', '', 'list']
      ]
    }]
  },
  { id: 'keamanan', icon: '🔒', label: 'Keamanan', lead: 'Kunci ekstensi dan password orang tua.' }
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
    sel.setAttribute('aria-label', title);
    for (const [v, label] of options) sel.add(new Option(label, v));
  } else if (kind === 'langs') {
    // Kotak centang per bahasa; disimpan sebagai daftar kode di settings[key].
    wrap.className = 'field';
    wrap.innerHTML = `<div class="t" style="font-weight:600;margin:10px 0 6px"></div>
      <div class="langs" role="group"></div><div class="d small muted" style="margin-top:6px"></div>`;
    const grid = wrap.querySelector('.langs');
    grid.setAttribute('aria-label', title);
    for (const [code, name] of LANGUAGES) {
      const l = document.createElement('label');
      l.className = 'lang';
      l.innerHTML = `<input type="checkbox" data-lang-of="${key}" value="${code}"><span></span>`;
      l.querySelector('span').textContent = name;
      grid.appendChild(l);
    }
  } else {
    wrap.className = 'field';
    wrap.innerHTML = `<div class="t" style="font-weight:600;margin:4px 0 6px"></div><textarea data-key="${key}" data-list="1"></textarea><div class="d small muted"></div>`;
    wrap.querySelector('textarea').setAttribute('aria-label', title);
  }
  wrap.querySelector('.t').textContent = title;
  wrap.querySelector('.d').textContent = desc;
  return wrap;
}

// ---------- tab ----------
const panels = $('panels');
const before = panels.querySelector('[data-tab="keamanan"]');
for (const tab of TABS) {
  let panel = panels.querySelector(`[data-tab="${tab.id}"]`);
  if (!panel) {
    panel = document.createElement('section');
    panel.className = 'panel';
    panel.dataset.tab = tab.id;
    for (const c of tab.cards) {
      const card = document.createElement('div');
      card.className = 'card';
      if (c.id) card.id = c.id;
      card.innerHTML = '<h2></h2>';
      card.querySelector('h2').textContent = c.title;
      c.items.forEach(i => card.appendChild(renderItem(i)));
      panel.appendChild(card);
    }
    panels.insertBefore(panel, before);
  }
  const head = document.createElement('div');
  head.innerHTML = '<h1></h1><p class="lead"></p>';
  head.querySelector('h1').textContent = tab.label;
  head.querySelector('p').textContent = tab.lead;
  panel.prepend(...head.children);
  panel.id = 'panel-' + tab.id;
  panel.setAttribute('role', 'tabpanel');
  panel.setAttribute('aria-labelledby', 'tab-' + tab.id);

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'tab';
  btn.id = 'tab-' + tab.id;
  btn.setAttribute('role', 'tab');
  btn.setAttribute('aria-controls', panel.id);
  btn.innerHTML = '<span class="ico" aria-hidden="true"></span><span></span>';
  btn.firstElementChild.textContent = tab.icon;
  btn.lastElementChild.textContent = tab.label;
  btn.addEventListener('click', () => selectTab(tab.id));
  $('tabs').appendChild(btn);
}

function selectTab(id) {
  if (!TABS.some(t => t.id === id)) id = TABS[0].id;
  for (const b of $('tabs').children) {
    const on = b.id === 'tab-' + id;
    b.setAttribute('aria-selected', String(on));
    b.tabIndex = on ? 0 : -1;
  }
  for (const p of panels.children) p.hidden = p.dataset.tab !== id;
  history.replaceState(null, '', '#' + id);
}

// Panah atas/bawah/kiri/kanan berpindah tab.
$('tabs').addEventListener('keydown', e => {
  const keys = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
  if (!(e.key in keys)) return;
  e.preventDefault();
  const btns = [...$('tabs').children];
  const i = btns.findIndex(b => b.getAttribute('aria-selected') === 'true');
  const next = btns[(i + keys[e.key] + btns.length) % btns.length];
  selectTab(next.id.slice(4));
  next.focus();
});

selectTab(location.hash.slice(1));

// ---------- daftar channel: ringkasan mode ----------
const chToggle = document.querySelector('[data-key="ytChannelWhitelist"]');
const chAllow = document.querySelector('[data-key="ytAllowedChannels"]');
const chBlock = document.querySelector('[data-key="ytBlockedChannels"]');
const chMode = document.createElement('div');
chMode.className = 'msg';
chMode.setAttribute('aria-live', 'polite');
document.querySelector('#channelCard h2').after(chMode);
const countLines = ta => ta.value.split('\n').filter(x => x.trim()).length;

function updateChannelMode() {
  const white = chToggle.checked;
  const a = countLines(chAllow), b = countLines(chBlock);
  const blocked = b ? ` ${b} channel diblokir.` : '';
  chMode.className = 'msg ' + (white ? 'ok' : 'warn');
  chMode.textContent = white
    ? `✅ Mode WHITELIST: hanya ${a} channel favorit yang boleh ditonton; channel lain disembunyikan dan diblokir.` +
      (a ? '' : ' Daftar favorit masih kosong, jadi semua video YouTube terblokir.') + blocked
    : `⛔ Mode BLACKLIST: semua channel boleh, kecuali ${b} channel yang diblokir.` +
      (a ? ` ${a} channel favorit tampil di beranda.` : ' Isi channel favorit agar videonya tampil di beranda.');
}
chToggle.addEventListener('change', updateChannelMode);
chAllow.addEventListener('input', updateChannelMode);
chBlock.addEventListener('input', updateChannelMode);

// ---------- bahasa video: ringkasan status ----------
const langToggle = document.querySelector('[data-key="ytLangFilter"]');
const langStrict = document.querySelector('[data-key="ytLangStrict"]');
const langInfo = document.createElement('div');
langInfo.setAttribute('aria-live', 'polite');
document.querySelector('#langCard .langs').closest('.field').before(langInfo);

const langPrimary = document.querySelector('[data-key="ytPrimaryLang"]');
let forcedLang = '';
function updateLangInfo() {
  // Bahasa utama tampil tercentang & terkunci di daftar tambahan.
  const p = langPrimary.value;
  for (const cb of document.querySelectorAll('[data-lang-of="ytLangs"]')) {
    if (cb.value === forcedLang && cb.value !== p) cb.checked = false;
    cb.disabled = cb.value === p;
    if (cb.value === p) cb.checked = true;
  }
  forcedLang = p;
  const nameOf = c => (LANGUAGES.find(l => l[0] === c) || [c, c])[1];
  const names = [...document.querySelectorAll('[data-lang-of]:checked')].map(cb => cb.nextElementSibling.textContent);
  const head = p ? `⭐ Bahasa utama: ${nameOf(p)} (paling atas di hasil pencarian). ` : '';
  if (!langToggle.checked) {
    langInfo.className = 'msg';
    langInfo.style.background = '#eef1f3';
    langInfo.textContent = head + 'Filter bahasa mati: video semua bahasa tampil.';
  } else if (!names.length) {
    langInfo.className = 'msg err';
    langInfo.style.background = '';
    langInfo.textContent = '⚠️ Belum ada bahasa yang dipilih: semua video akan disembunyikan.';
  } else {
    langInfo.className = 'msg ok';
    langInfo.style.background = '';
    langInfo.textContent = head + `🌐 Hanya video berbahasa ${names.join(', ')} yang tampil.` +
      (langStrict.checked ? ' Video yang bahasanya tidak jelas ikut disembunyikan.' : ' Video yang bahasanya tidak jelas tetap tampil.');
  }
}
document.getElementById('langCard').addEventListener('change', updateLangInfo);

// ---------- beranda pilihan: aktif atau tidak ----------
const homeToggle = document.querySelector('[data-key="hideHomeFeed"]');
const homeInfo = document.createElement('div');
homeInfo.setAttribute('aria-live', 'polite');
document.querySelector('#homeCard h2').after(homeInfo);

function updateHomeInfo() {
  const on = homeToggle.checked || chToggle.checked;
  homeInfo.className = on ? 'msg ok' : 'msg';
  homeInfo.style.background = on ? '' : '#eef1f3';
  homeInfo.textContent = on
    ? '🏠 Aktif: beranda YouTube diganti panel topik & channel di bawah.'
    : 'Belum aktif: nyalakan "Ganti beranda dengan Beranda pilihan" di kartu Tampilan.';
}
homeToggle.addEventListener('change', updateHomeInfo);
chToggle.addEventListener('change', updateHomeInfo);

// ---------- tombol "Tambahkan daftar bawaan" (berguna bagi pengguna versi lama) ----------
for (const [key, list] of [['ytAllowedChannels', DEFAULT_YT_CHANNELS], ['ytHiddenWords', DEFAULT_YT_HIDDEN_WORDS]]) {
  const ta = document.querySelector(`[data-key="${key}"]`);
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'btn secondary small';
  btn.style.marginTop = '6px';
  btn.textContent = `＋ Tambahkan daftar bawaan (${list.length})`;
  btn.addEventListener('click', () => {
    const have = ta.value.split('\n').map(x => x.trim()).filter(Boolean);
    const lower = new Set(have.map(x => x.toLowerCase()));
    const add = list.filter(x => !lower.has(x.toLowerCase()));
    ta.value = [...have, ...add].join('\n');
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    btn.textContent = add.length ? `✓ ${add.length} ditambahkan — jangan lupa simpan` : '✓ Semua sudah ada';
  });
  ta.after(btn);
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
  for (const cb of document.querySelectorAll('[data-lang-of]')) {
    cb.checked = (s[cb.dataset.langOf] || []).includes(cb.value);
  }
  updateProfileLabel();
  updateChannelMode();
  updateLangInfo();
  updateHomeInfo();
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
  for (const key of new Set([...document.querySelectorAll('[data-lang-of]')].map(cb => cb.dataset.langOf))) {
    s[key] = [...document.querySelectorAll(`[data-lang-of="${key}"]:checked`)].map(cb => cb.value);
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
  fill(settingsForAge(s.childAge, { childName: s.childName, keywords: s.keywords, customBlocklist: s.customBlocklist, allowlist: s.allowlist, ytAllowedChannels: s.ytAllowedChannels, ytBlockedChannels: s.ytBlockedChannels, ytHomeVideosPerChannel: s.ytHomeVideosPerChannel, ytHiddenWords: s.ytHiddenWords, ytLangFilter: s.ytLangFilter, ytLangStrict: s.ytLangStrict, ytLangs: s.ytLangs, ytPrimaryLang: s.ytPrimaryLang, ytHomeTopics: s.ytHomeTopics }));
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

// Penanda perubahan belum disimpan.
const markDirty = () => { $('saveMsg').innerHTML = '<span class="dirty">● Ada perubahan yang belum disimpan</span>'; };
$('panels').addEventListener('input', e => { if (e.target.dataset.key) markDirty(); });
$('panels').addEventListener('change', e => { if (e.target.dataset.key || e.target.dataset.langOf) markDirty(); });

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
