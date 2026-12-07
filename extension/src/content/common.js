// Berjalan di semua halaman web (frame utama).
// - Memasang penanda data-ks di <html> agar CSS per situs bisa menyembunyikan elemen.
// - Memeriksa setiap perubahan URL (termasuk navigasi SPA seperti YouTube) ke background.
// - Mengirim "detak" waktu layar untuk situs hiburan.
(() => {
  if (window.top !== window || window.__ks) return;

  const BLOCK = chrome.runtime.getURL('src/pages/blocked.html');
  const root = document.documentElement;
  const send = msg => chrome.runtime.sendMessage(msg).catch(() => null);
  const blockTo = (reason, extra = '') =>
    location.replace(`${BLOCK}#${reason}|${location.href}${extra ? '|' + extra : ''}`);

  let settings = null;
  const listeners = [];

  function applyFlags(s) {
    const f = [];
    if (s.hideShorts) f.push('shorts');
    if (s.hideVoiceSearch) f.push('mic');
    if (s.hideComments) f.push('comments');
    if (s.hideRecommendations) f.push('reco');
    if (s.hideHomeFeed || s.ytChannelWhitelist) f.push('home');
    if (s.hideSocialReels) f.push('reels');
    if (s.disableAutoplay) f.push('autoplay');
    if (s.hideAds) f.push('ads');
    root.setAttribute('data-ks', f.join(' '));
  }

  function setSettings(s) {
    if (!s) return;
    settings = s;
    applyFlags(s);
    lastTitle = ''; // daftar kata kunci bisa berubah: periksa ulang judul
    listeners.forEach(fn => fn(s));
  }

  chrome.storage.local.get('settings').then(d => setSettings(d.settings));
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.settings) setSettings(changes.settings.newValue);
  });

  // Pemeriksaan URL.
  let lastUrl = '';
  async function checkUrl() {
    if (location.href === lastUrl) return;
    lastUrl = location.href;
    const r = await send({ type: 'checkUrl', url: lastUrl });
    if (!r || lastUrl !== location.href) return;
    if (r.redirect) location.replace(r.redirect);
    else if (r.block) blockTo(r.block);
  }
  // Pemeriksaan judul halaman (title bar) terhadap daftar kata kunci.
  let lastTitle = '';
  let titleObserved = null;
  async function checkTitle() {
    const title = document.title;
    if (!title || title === lastTitle) return;
    lastTitle = title;
    if (settings && !settings.keywordFilter) return;
    const r = await send({ type: 'checkTitle', url: location.href, title });
    if (r && r.block && document.title === title) {
      for (const v of document.querySelectorAll('video, audio')) v.pause();
      blockTo(r.block);
    }
  }
  function watchTitle() {
    const el = document.querySelector('title');
    if (el && el !== titleObserved) {
      titleObserved = el;
      new MutationObserver(checkTitle).observe(el, { childList: true, characterData: true, subtree: true });
    }
    checkTitle();
  }

  checkUrl();
  setInterval(() => { checkUrl(); watchTitle(); }, 800);
  document.addEventListener('DOMContentLoaded', watchTitle);

  // Waktu layar: hitung saat tab terlihat dan (sedang difokus atau ada video berputar).
  const BEAT = 15;
  let tracking = true;
  setInterval(async () => {
    if (!tracking || document.visibilityState !== 'visible') return;
    const playing = [...document.querySelectorAll('video')].some(v => !v.paused && !v.ended);
    if (!document.hasFocus() && !playing) return;
    const r = await send({ type: 'heartbeat', url: location.href, seconds: BEAT });
    if (!r) return;
    if (r.track === false) { tracking = false; return; }
    if (r.exceeded) blockTo('time');
  }, BEAT * 1000);

  // API kecil untuk skrip khusus situs (youtube.js) di dunia terisolasi yang sama.
  window.__ks = {
    BLOCK,
    send,
    blockTo,
    get settings() { return settings; },
    onSettings(fn) { listeners.push(fn); if (settings) fn(settings); }
  };
})();
