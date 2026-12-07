// Khusus YouTube: autoplay, Shorts yang lolos CSS, daftar channel, kata tersembunyi, dan filter bahasa.
(() => {
  const ks = window.__ks;
  if (!ks || window.__ksYoutube) return;
  window.__ksYoutube = true;

  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];

  // Tiap filter punya penanda sendiri; item tampil hanya jika tidak ada filter yang menyembunyikannya.
  const HIDE_FLAGS = ['ksHidden', 'ksChanHidden', 'ksWordHidden', 'ksLangHidden', 'ksDurHidden'];
  function setHidden(item, flag, on) {
    if (on) item.dataset[flag] = '1';
    else delete item.dataset[flag];
    if (HIDE_FLAGS.some(f => item.dataset[f])) item.style.setProperty('display', 'none', 'important');
    else item.style.removeProperty('display');
  }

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

  // ---------- daftar channel (whitelist / blacklist) ----------
  function channelKeyFromHref(href) {
    if (!href) return '';
    const m = href.match(/\/(@[^/?#]+)|\/channel\/(UC[\w-]{22})/);
    if (!m) return '';
    return m[2] || decodeURIComponent(m[1]).toLowerCase();
  }

  // Whitelist: hanya channel di daftar yang boleh. Blacklist: channel di daftar diblokir.
  const inList = (key, s) => Boolean(key) && s.ytChannels.some(c => c.toLowerCase() === key.toLowerCase());
  const channelAllowed = (key, s) => (s.ytChannelWhitelist ? inList(key, s) : !inList(key, s));
  const blockReason = s => (s.ytChannelWhitelist ? 'channel' : 'chblocked');

  let lastChecked = '';
  function enforceChannelList() {
    const s = ks.settings;
    if (!s) return;
    const whitelist = s.ytChannelWhitelist;
    if (!whitelist && !s.ytChannels.length) return; // blacklist kosong: tidak ada yang diblokir
    const url = new URL(location.href);

    // Halaman channel.
    const pathKey = channelKeyFromHref(url.pathname);
    if (pathKey && /^\/(@|channel\/)/.test(url.pathname)) {
      if (!channelAllowed(pathKey, s)) ks.blockTo(blockReason(s), pathKey);
      return;
    }

    // Halaman tonton: tunggu sampai metadata channel sesuai video yang sedang dibuka.
    if (url.pathname === '/watch') {
      const vid = url.searchParams.get('v');
      const flexy = document.querySelector('ytd-watch-flexy');
      const ready = !flexy || flexy.getAttribute('video-id') === vid;
      const owner = ready && document.querySelector(
        'ytd-watch-metadata ytd-channel-name a, ytd-video-owner-renderer a.yt-simple-endpoint, ytm-slim-owner-renderer a'
      );
      const key = channelKeyFromHref(owner && owner.getAttribute('href'));
      if (!key) {
        // Mode whitelist: jeda video sampai channel diketahui agar tidak sempat ditonton.
        if (whitelist) for (const v of $$('video')) v.pause();
      } else if (lastChecked !== vid + key) {
        lastChecked = vid + key;
        if (!channelAllowed(key, s)) {
          for (const v of $$('video')) v.pause();
          ks.blockTo(blockReason(s), key);
          return;
        }
      }
    }

    // Sembunyikan video/channel di beranda, pencarian, dan daftar samping.
    // YouTube memakai ulang elemen, jadi kunci pemeriksaan = tautan channel.
    for (const item of $$('ytd-video-renderer, ytd-rich-item-renderer, ytd-compact-video-renderer, ytd-grid-video-renderer, yt-lockup-view-model, ytd-channel-renderer, ytm-video-with-context-renderer, ytm-compact-video-renderer')) {
      const link = item.querySelector('a[href^="/@"], a[href^="/channel/"]');
      if (!link) continue;
      const href = link.getAttribute('href');
      if (item.dataset.ksChan === href) continue;
      item.dataset.ksChan = href;
      setHidden(item, 'ksChanHidden', !channelAllowed(channelKeyFromHref(href), s));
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
      setHidden(item, 'ksWordHidden', Boolean(findWord(itemText(item), words)));
    }
  }

  // ---------- filter bahasa: hanya video berbahasa terpilih (dideteksi dari judul) ----------
  const langCache = new Map(); // teks → kode bahasa ('' = tidak yakin)

  async function detectLang(text) {
    const t = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 600);
    if (t.length < 4) return '';
    if (langCache.has(t)) return langCache.get(t);
    // Hasil: kode bahasa teratas, semua kandidat (≥15%), dan apakah tebakannya cukup yakin.
    const res = { code: '', langs: [], confident: false };
    try {
      const r = await chrome.i18n.detectLanguage(t);
      const langs = ((r && r.languages) || []).filter(l => l.language !== 'und');
      res.langs = langs.filter(l => l.percentage >= 15).map(l => l.language.toLowerCase().split('-')[0]);
      res.code = res.langs[0] || '';
      // Teks pendek sering salah tebak (judul Indonesia terbaca Sunda/Basque/Hausa), jadi butuh teks
      // cukup panjang dan persentase tinggi sebelum video disembunyikan.
      res.confident = Boolean(r && r.isReliable && langs[0] && langs[0].percentage >= 70 && t.length >= 25);
    } catch { /* biarkan tidak yakin */ }
    if (langCache.size > 3000) langCache.clear();
    langCache.set(t, res);
    return res;
  }

  // Bahasa yang sering tertukar oleh pendeteksi: memilih Indonesia ikut menerima Melayu, Jawa, Sunda.
  const LANG_FAMILY = { id: ['ms', 'jv', 'su'], ms: ['id'], zh: ['ja'], ja: ['zh'] };
  function allowedSet(s) {
    const set = new Set(s.ytLangs);
    for (const c of s.ytLangs) (LANG_FAMILY[c] || []).forEach(x => set.add(x));
    return set;
  }

  // Bahasa utama yang ditebak dengan baik (sama dengan pilihan di pengaturan). Tebakan di luar daftar
  // ini (mis. Basque, Samoa, Hausa untuk judul Indonesia) hampir selalu salah, jadi dianggap tidak jelas.
  const KNOWN_LANGS = new Set(['id', 'ms', 'en', 'jv', 'su', 'ar', 'ja', 'ko', 'zh', 'hi', 'es', 'pt', 'fr', 'de', 'ru', 'th', 'vi', 'tl', 'tr']);

  // true = tampilkan.
  function langAllowed(res, s) {
    const allowed = allowedSet(s);
    if (res.langs.some(c => allowed.has(c))) return true;
    if (!res.confident || !KNOWN_LANGS.has(res.code)) return !s.ytLangStrict;
    return false;
  }

  function itemTitle(item) {
    const el = item.querySelector('#video-title, h3, a[title]');
    const title = (el && (el.getAttribute('title') || el.textContent)) || '';
    const snip = item.querySelector('#description-text, .metadata-snippet-text, yt-formatted-string.metadata-snippet-text');
    return title.trim() + (snip ? '. ' + snip.textContent.trim().slice(0, 200) : '');
  }

  let lastLangChecked = '';
  function filterLanguage() {
    const s = ks.settings;
    if (!s || !s.ytLangFilter) return;

    // Halaman tonton: judul + awal deskripsi.
    if (location.pathname === '/watch') {
      const vid = new URL(location.href).searchParams.get('v');
      const flexy = document.querySelector('ytd-watch-flexy');
      const h1 = document.querySelector('ytd-watch-metadata h1, ytm-slim-video-metadata-section-renderer h2');
      const title = h1 && h1.textContent.trim();
      if (title && (!flexy || flexy.getAttribute('video-id') === vid) && lastLangChecked !== vid + title) {
        lastLangChecked = vid + title;
        const desc = document.querySelector('#description-inline-expander, ytd-text-inline-expander');
        detectLang(`${title}. ${desc ? desc.textContent.slice(0, 300) : ''}`).then(res => {
          if (location.href.includes(vid) && !langAllowed(res, s)) {
            for (const v of $$('video')) v.pause();
            ks.blockTo('ytlang', res.code || 'und');
          }
        });
      }
    }

    // Daftar video.
    for (const item of $$(ITEM_SEL)) {
      const title = itemTitle(item);
      if (!title) continue;
      if (item.dataset.ksLang === title) continue;
      item.dataset.ksLang = title;
      detectLang(title).then(res => {
        if (item.dataset.ksLang !== title) return; // elemen sudah dipakai ulang untuk video lain
        item.dataset.ksLangCode = `${res.langs.join('+') || 'und'}${res.confident ? '' : '?'}`;
        setHidden(item, 'ksLangHidden', !langAllowed(res, s));
      });
    }
  }

  // ---------- video pendek (bukan Shorts, tapi durasinya di bawah batas) ----------
  const DUR_SEL = 'ytd-thumbnail-overlay-time-status-renderer, ytm-thumbnail-overlay-time-status-renderer, .yt-badge-shape__text, .badge-shape-wiz__text, badge-shape';
  function parseDur(text) {
    const t = String(text || '').trim();
    if (!/^(\d{1,2}:)?\d{1,2}:\d{2}$/.test(t)) return NaN; // "LIVE", "Mix", dll. = tidak diketahui
    return t.split(':').reduce((a, b) => a * 60 + Number(b), 0);
  }
  function itemSeconds(item) {
    for (const el of item.querySelectorAll(DUR_SEL)) {
      const n = parseDur(el.textContent);
      if (!Number.isNaN(n)) return n;
    }
    return NaN;
  }

  let durVid = null, durSrcAtNav = '', durNavCount = 0;
  function filterDuration() {
    const s = ks.settings;
    if (!s) return;
    const min = s.ytMinSeconds || 0;

    // Halaman tonton: durasi dari pemutar, hanya bila pemutar sudah memuat sumber baru sejak URL
    // berganti (agar durasi video sebelumnya tidak terbaca) dan bukan iklan.
    if (min && location.pathname === '/watch') {
      const vid = new URL(location.href).searchParams.get('v');
      const player = document.querySelector('#movie_player');
      const video = document.querySelector('#movie_player video');
      const src = video ? video.currentSrc : '';
      if (vid !== durVid) { durVid = vid; durSrcAtNav = durNavCount++ ? src : ''; }
      const flexy = document.querySelector('ytd-watch-flexy');
      const sameVideo = src && src !== durSrcAtNav && (!flexy || flexy.getAttribute('video-id') === vid);
      if (vid && video && sameVideo && !(player && player.classList.contains('ad-showing')) &&
          Number.isFinite(video.duration) && video.duration > 0 && video.duration < min) {
        for (const v of $$('video')) v.pause();
        ks.blockTo('ytshort', String(Math.round(video.duration)));
        return;
      }
    }

    // Daftar video: baca lencana durasi di thumbnail. Tanpa lencana (belum dimuat, live) = tetap tampil.
    for (const item of $$(ITEM_SEL)) {
      setHidden(item, 'ksDurHidden', min > 0 && itemSeconds(item) < min);
    }
  }

  // ---------- beranda pilihan: ganti feed beranda dengan topik & channel pilihan orang tua ----------
  const topicQuery = t => t.replace(/^[^\p{L}\p{N}]+/u, '').trim();
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };

  let homeStatus = null;
  let homeStatusAt = 0;
  async function refreshHomeStatus() {
    if (Date.now() - homeStatusAt < 30000) return homeStatus;
    homeStatusAt = Date.now();
    homeStatus = await ks.send({ type: 'getStatus' });
    return homeStatus;
  }

  function renderHome(s, st) {
    const root = el('div');
    root.id = 'ks-home';
    root.dataset.sig = homeSignature(s);

    const name = s.childName ? `Halo, ${s.childName}! ` : 'Halo! ';
    root.append(el('h2', 'ks-home-title', `${name}Mau nonton apa hari ini?`));

    if (st && st.limitMinutes) {
      const left = Math.max(0, st.limitMinutes - st.usedMinutes);
      const time = el('div', 'ks-home-time');
      const bar = el('div', 'ks-home-bar' + (left <= 5 ? ' low' : ''));
      const fillEl = el('i');
      fillEl.style.width = Math.min(100, (st.usedMinutes / st.limitMinutes) * 100) + '%';
      bar.append(fillEl);
      time.append(el('span', null, `⏰ Sisa waktu hari ini: ${left} menit`), bar);
      root.append(time);
    }

    if (s.ytHomeTopics.length) {
      root.append(el('h3', 'ks-home-sub', 'Pilih topik'));
      const grid = el('div', 'ks-home-topics');
      for (const t of s.ytHomeTopics) {
        const a = el('a', 'ks-topic', t);
        a.href = '/results?search_query=' + encodeURIComponent(topicQuery(t) || t);
        grid.append(a);
      }
      root.append(grid);
    }

    // Channel yang aman ditampilkan: rekomendasi orang tua (+ daftar whitelist bila mode whitelist).
    const chans = [...new Set([...(s.ytChannelWhitelist ? s.ytChannels : []), ...s.ytRecommendedChannels])]
      .filter(c => channelAllowed(c, s));
    if (chans.length) {
      root.append(el('h3', 'ks-home-sub', 'Channel pilihan'));
      const grid = el('div', 'ks-home-channels');
      for (const c of chans) {
        const a = el('a', 'ks-chan');
        a.href = c.startsWith('@') ? '/' + c : '/channel/' + c;
        const label = c.startsWith('@') ? c.slice(1) : c;
        a.append(el('span', 'ks-chan-ava', label[0].toUpperCase()), el('span', 'ks-chan-name', label));
        grid.append(a);
      }
      root.append(grid);
    }

    root.append(el('p', 'ks-home-foot', 'Atau ketik di kotak pencarian di atas.'));
    return root;
  }

  function homeSignature(s) {
    return JSON.stringify([s.childName, s.ytHomeTopics, s.ytRecommendedChannels, s.ytChannels, s.ytChannelWhitelist,
      homeStatus && homeStatus.usedMinutes, homeStatus && homeStatus.limitMinutes]);
  }

  async function customHome() {
    const s = ks.settings;
    const browse = document.querySelector('ytd-browse[page-subtype="home"]');
    const existing = document.getElementById('ks-home');
    const active = s && (s.hideHomeFeed || s.ytChannelWhitelist) && location.pathname === '/' && browse;
    if (!active) { if (existing) existing.remove(); return; }
    const st = await refreshHomeStatus();
    if (existing && existing.parentElement === browse && existing.dataset.sig === homeSignature(s)) return;
    if (existing) existing.remove();
    browse.prepend(renderHome(s, st));
  }

  // ---------- loop ----------
  let scheduled = false;
  function run() {
    scheduled = false;
    try {
      disableAutoplay();
      hideShortsByText();
      enforceChannelList();
      filterHiddenWords();
      filterLanguage();
      filterDuration();
      customHome();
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
    for (const el of $$('[data-ks-chan], [data-ks-hidden], [data-ks-word], [data-ks-lang]')) {
      delete el.dataset.ksLang;
      delete el.dataset.ksLangHidden;
      delete el.dataset.ksChan;
      delete el.dataset.ksChanHidden;
      delete el.dataset.ksHidden;
      delete el.dataset.ksWord;
      delete el.dataset.ksWordHidden;
      el.style.removeProperty('display');
    }
    lastChecked = '';
    lastLangChecked = '';
    schedule();
  });
  document.addEventListener('yt-navigate-finish', schedule);
  new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
  setInterval(run, 2000);
})();
