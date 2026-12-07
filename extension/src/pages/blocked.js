// Halaman blokir. Hash: #alasan|url-asli[|info-tambahan]
const $ = id => document.getElementById(id);

// Jangan bisa dibingkai oleh situs lain.
if (window.top !== window) {
  document.documentElement.innerHTML = '';
  throw new Error('framed');
}

const REASONS = {
  adult: ['🙈', 'Situs ini bukan untuk anak-anak', 'Yuk cari hal lain yang seru dan aman.'],
  social: ['📵', 'Media sosial belum diizinkan', 'Media sosial dibuka nanti kalau sudah cukup umur atau diizinkan orang tua.'],
  shorts: ['🎬', 'Video pendek dimatikan', 'Shorts, Reels, dan TikTok bikin susah berhenti menggulir. Coba tonton video biasa atau lakukan hal lain.'],
  keyword: ['🔍', 'Kata ini tidak bisa dicari', 'Pencarian, alamat, atau judul halaman ini mengandung kata yang tidak pantas.'],
  site: ['🚧', 'Situs ini diblokir', 'Orang tuamu memblokir situs ini.'],
  notallowed: ['🧸', 'Belum ada di daftar', 'Kamu hanya bisa membuka situs yang dipilih orang tua. Minta izin dulu, ya!'],
  time: ['⏰', 'Waktu hiburan hari ini habis', 'Saatnya istirahat mata, bermain di luar, atau membaca buku. Sampai besok!'],
  channel: ['📺', 'Channel ini belum diizinkan', 'Minta orang tuamu menambahkan channel ini ke daftar.'],
  chblocked: ['⛔', 'Channel ini diblokir', 'Orang tuamu memblokir channel ini. Cari video dari channel lain, ya!'],
  ytshort: ['⏱️', 'Video ini terlalu pendek', 'Orang tuamu memilih video yang lebih panjang. Coba cari video lain, ya!'],
  ytlang: ['🌐', 'Bahasa video ini belum diizinkan', 'Orang tuamu memilih bahasa video yang boleh ditonton. Coba cari video dalam bahasa lain, ya!'],
  ads: ['📢', 'Iklan diblokir', 'Iklan bisa membawa ke situs atau aplikasi yang tidak aman. Yuk kembali ke video!'],
  ythidden: ['🙅', 'Video ini disembunyikan', 'Judul video ini memuat kata yang dipilih orang tua untuk tidak ditampilkan.'],
  ext: ['🔒', 'Khusus orang tua', 'Halaman pengaturan ekstensi dikunci.']
};

const parts = location.hash.slice(1).split('|');
const reason = REASONS[parts[0]] ? parts[0] : 'site';
const extra = (reason === 'channel' || reason === 'chblocked' || reason === 'ythidden' || reason === 'ytlang' || reason === 'ytshort') && parts.length > 2 ? decodeURIComponentSafe(parts.pop()) : '';
const target = parts.slice(1).join('|');

function decodeURIComponentSafe(s) {
  try { return decodeURIComponent(s); } catch { return s; }
}

const [emoji, title, text] = REASONS[reason];
$('emoji').textContent = emoji;
$('title').textContent = title;
$('text').textContent = text;
$('url').textContent = extra ? `${extra} — ${target}` : target;
document.title = `${title} — Ruang Aman Anak`;

// Tombol aksi orang tua bergantung pada alasan.
const action = $('action');
if (reason === 'time') {
  $('durationLabel').textContent = 'Tambah waktu hiburan';
  action.textContent = 'Tambah waktu';
} else if (reason === 'channel') {
  $('durationField').hidden = true;
  action.textContent = 'Izinkan channel ini selamanya';
} else if (reason === 'ythidden' || reason === 'chblocked' || reason === 'ytlang' || reason === 'ytshort') {
  $('durationField').hidden = true;
  action.textContent = { chblocked: 'Buka pengaturan daftar channel', ythidden: 'Buka pengaturan kata tersembunyi', ytlang: 'Buka pengaturan bahasa video', ytshort: 'Buka pengaturan video pendek' }[reason];
} else if (reason === 'ext') {
  $('durationField').hidden = true;
  action.textContent = 'Buka halaman ekstensi';
  $('parent').open = true;
}

async function goTo(url) {
  const tab = await chrome.tabs.getCurrent();
  if (tab && url) chrome.tabs.update(tab.id, { url });
  else history.back();
}

$('home').addEventListener('click', async () => {
  const tab = await chrome.tabs.getCurrent();
  if (tab) chrome.tabs.update(tab.id, { url: 'chrome://newtab' });
});

$('parentForm').addEventListener('submit', async e => {
  e.preventDefault();
  const password = $('pw').value;
  const minutes = Number($('minutes').value);
  let r;
  if (reason === 'time') r = await chrome.runtime.sendMessage({ type: 'addTime', password, minutes });
  else if (reason === 'channel') r = await chrome.runtime.sendMessage({ type: 'allowChannel', password, channel: extra });
  else if (reason === 'ext' || reason === 'ythidden' || reason === 'chblocked' || reason === 'ytlang' || reason === 'ytshort') r = await chrome.runtime.sendMessage({ type: 'unlockAdmin', password });
  else r = await chrome.runtime.sendMessage({ type: 'tempAllow', password, url: target, minutes });
  $('pw').value = '';
  if (!r || !r.ok) {
    $('err').textContent = (r && r.error) || 'Gagal.';
    $('err').hidden = false;
    return;
  }
  goTo(reason === 'ythidden' || reason === 'chblocked' || reason === 'ytlang' || reason === 'ytshort' ? chrome.runtime.getURL('src/pages/options.html#youtube') : target);
});
