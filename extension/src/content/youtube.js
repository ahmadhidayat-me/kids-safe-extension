// Khusus YouTube: matikan autoplay, saring Shorts yang lolos CSS, dan daftar putih channel.
(() => {
  const ks = window.__ks;
  if (!ks || window.__ksYoutube) return;
  window.__ksYoutube = true;

  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];

  // ---------- autoplay ----------
  function disableAutoplay() {
    const s = ks.settings;
    if (!s || !s.disableAutoplay) return;
    for (const btn of $$('.ytp-autonav-toggle-button[aria-checked="true"]')) btn.click();
    // Versi mobile (m.youtube.com)
    for (const btn of $$('button.ytm-autonav-toggle-button-container[aria-pressed="true"]')) btn.click();
  }

  // ---------- Shorts yang tidak tertangkap CSS (chip filter, tab berbasis teks) ----------
  function hideShortsByText() {
    const s = ks.settings;
    if (!s || !s.hideShorts) return;
    const targets = $$('yt-chip-cloud-chip-renderer, yt-tab-shape, tp-yt-paper-tab, ytd-guide-entry-renderer, ytd-mini-guide-entry-renderer, ytm-pivot-bar-item-renderer, chip-shape');
    for (const el of targets) {
      if (el.dataset.ksHidden) continue;
      if (el.textContent.trim().toLowerCase() === 'shorts') {
        el.style.setProperty('display', 'none', 'important');
        el.dataset.ksHidden = '1';
      }
    }
    // Item video apa pun yang menaut ke /shorts/
    for (const a of $$('a[href^="/shorts/"]')) {
      const item = a.closest('ytd-rich-item-renderer, ytd-video-renderer, ytd-grid-video-renderer, ytd-compact-video-renderer, ytm-shorts-lockup-view-model, ytm-shorts-lockup-view-model-v2, ytd-reel-item-renderer, yt-lockup-view-model, ytm-video-with-context-renderer');
      if (item && !item.dataset.ksHidden) {
        item.style.setProperty('display', 'none', 'important');
        item.dataset.ksHidden = '1';
      }
    }
  }

  // ---------- daftar putih channel ----------
  function channelKeyFromHref(href) {
    if (!href) return '';
    const m = href.match(/\/(@[^/?#]+)|\/channel\/(UC[\w-]{22})/);
    if (!m) return '';
    return m[2] || decodeURIComponent(m[1]).toLowerCase();
  }

  function allowedChannel(key, s) {
    return Boolean(key) && s.ytChannels.some(c => c.toLowerCase() === key.toLowerCase());
  }

  let lastChecked = '';
  function enforceChannelWhitelist() {
    const s = ks.settings;
    if (!s || !s.ytChannelWhitelist) return;
    const url = new URL(location.href);

    // Halaman channel.
    const pathKey = channelKeyFromHref(url.pathname);
    if (pathKey && /^\/(@|channel\/)/.test(url.pathname)) {
      if (!allowedChannel(pathKey, s)) ks.blockTo('channel', pathKey);
      return;
    }

    // Halaman tonton: tunggu sampai metadata channel sesuai video yang sedang dibuka.
    if (url.pathname === '/watch') {
      const vid = url.searchParams.get('v');
      const flexy = document.querySelector('ytd-watch-flexy');
      if (flexy && flexy.getAttribute('video-id') !== vid) return;
      const owner = document.querySelector(
        'ytd-watch-metadata ytd-channel-name a, ytd-video-owner-renderer a.yt-simple-endpoint, ytm-slim-owner-renderer a'
      );
      const key = channelKeyFromHref(owner && owner.getAttribute('href'));
      if (!key) {
        // Metadata belum muncul: jeda video agar tidak sempat ditonton.
        for (const v of $$('video')) v.pause();
        return;
      }
      if (lastChecked === vid + key) return;
      lastChecked = vid + key;
      if (!allowedChannel(key, s)) {
        for (const v of $$('video')) v.pause();
        ks.blockTo('channel', key);
      }
    }

    // Sembunyikan hasil pencarian / rekomendasi dari channel yang tidak diizinkan.
    for (const item of $$('ytd-video-renderer, ytd-rich-item-renderer, ytd-compact-video-renderer, yt-lockup-view-model, ytd-channel-renderer, ytm-video-with-context-renderer, ytm-compact-video-renderer')) {
      if (item.dataset.ksChan) continue;
      const link = item.querySelector('a[href^="/@"], a[href^="/channel/"]');
      if (!link) continue;
      item.dataset.ksChan = '1';
      if (!allowedChannel(channelKeyFromHref(link.getAttribute('href')), s)) {
        item.style.setProperty('display', 'none', 'important');
      }
    }
  }

  // ---------- kata tersembunyi: video yang judul/deskripsi/channel-nya memuat kata ini tidak ditampilkan ----------
  const ITEM_SEL = [
    'ytd-video-renderer', 'ytd-rich-item-renderer', 'ytd-compact-video-renderer', 'ytd-grid-video-renderer',
    'ytd-playlist-renderer', 'ytd-radio-renderer', 'ytd-channel-renderer', 'ytd-reel-item-renderer',
    'yt-lockup-view-model', 'ytm-video-with-context-renderer', 'ytm-compact-video-renderer',
    'ytm-shorts-lockup-view-model', 'ytm-shorts-lockup-view-model-v2'
  ].join(', ');
  const norm = t => String(t || '').toLowerCase().replace(/[\s\-_+]+/g, ' ');

  function hiddenWords(s) {
    const words = [...(s.ytHiddenWords || []), ...(s.keywordFilter ? s.keywords || [] : [])];
    return [...new Set(words.map(norm).filter(Boolean))];
  }

  function findWord(text, words) {
    const t = norm(text);
    return words.find(w => t.includes(w)) || '';
  }

  function itemText(item) {
    const attrs = [...item.querySelectorAll('[title], [aria-label]')]
      .map(el => el.getAttribute('title') || el.getAttribute('aria-label'));
    return item.textContent + ' ' + attrs.join(' ');
  }

  function filterHiddenWords() {
    const s = ks.settings;
    if (!s) return;
    const words = hiddenWords(s);
    if (!words.length) return;

    // Halaman tonton: video yang judulnya memuat kata tersembunyi diblokir.
    if (location.pathname === '/watch') {
      const h1 = document.querySelector('ytd-watch-metadata h1, ytm-slim-video-metadata-section-renderer h2');
      const title = (h1 && h1.textContent.trim()) || document.title.replace(/ - YouTube$/, '');
      const hit = findWord(title, words);
      if (hit) {
        for (const v of $$('video')) v.pause();
        ks.blockTo('ythidden', hit);
        return;
      }
    }

    // Daftar video (beranda, pencarian, samping video, channel). YouTube memakai ulang elemen,
    // jadi kunci pemeriksaan = tautan video di dalamnya.
    for (const item of $$(ITEM_SEL)) {
      const link = item.querySelector('a[href*="watch"], a[href^="/shorts/"], a[href^="/@"], a[href*="list="]');
      // Panjang teks ikut jadi kunci: judul/deskripsi sering terisi setelah tautan.
      const key = `${link ? link.getAttribute('href') : ''}|${item.textContent.length}`;
      if (item.dataset.ksWord === key) continue;
      item.dataset.ksWord = key;
      if (findWord(itemText(item), words)) item.style.setProperty('display', 'none', 'important');
      else if (!item.dataset.ksHidden && !item.dataset.ksChan) item.style.removeProperty('display');
    }
  }

  // ---------- loop ----------
  let scheduled = false;
  function run() {
    scheduled = false;
    try {
      disableAutoplay();
      hideShortsByText();
      enforceChannelWhitelist();
      filterHiddenWords();
    } catch (e) {
      console.debug('[Ruang Aman] youtube', e);
    }
  }
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    setTimeout(run, 300);
  }

  ks.onSettings(() => {
    // Pengaturan berubah: periksa ulang semua item.
    for (const el of $$('[data-ks-chan], [data-ks-hidden], [data-ks-word]')) {
      delete el.dataset.ksChan;
      delete el.dataset.ksHidden;
      delete el.dataset.ksWord;
      el.style.removeProperty('display');
    }
    lastChecked = '';
    schedule();
  });
  document.addEventListener('yt-navigate-finish', schedule);
  new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
  setInterval(run, 2000);
})();
