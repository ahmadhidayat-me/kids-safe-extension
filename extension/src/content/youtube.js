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

  // Daftar blokir selalu berlaku. Mode whitelist: hanya channel favorit yang boleh.
  const inList = (key, list) => Boolean(key) && list.some(c => c.toLowerCase() === key.toLowerCase());
  const channelAllowed = (key, s) => !inList(key, s.ytBlockedChannels) && (!s.ytChannelWhitelist || inList(key, s.ytAllowedChannels));
  const blockReason = (key, s) => (inList(key, s.ytBlockedChannels) ? 'chblocked' : 'channel');

  let lastChecked = '';
  function enforceChannelList() {
    const s = ks.settings;
    if (!s) return;
    const whitelist = s.ytChannelWhitelist;
    if (!whitelist && !s.ytBlockedChannels.length) return; // tidak ada yang diblokir
    const url = new URL(location.href);

    // Halaman channel.
    const pathKey = channelKeyFromHref(url.pathname);
    if (pathKey && /^\/(@|channel\/)/.test(url.pathname)) {
      if (!channelAllowed(pathKey, s)) ks.blockTo(blockReason(pathKey, s), pathKey);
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
          ks.blockTo(blockReason(key, s), key);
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

  // Kata umum per bahasa. Pendeteksi Chrome sering salah pada judul pendek (judul Indonesia terbaca
  // Latin/Swahili/Shona, judul Inggris terbaca Afrikaans); ≥2 kata umum dianggap bukti cukup.
  const COMMON_WORDS = {
    id: 'lagu anak dan untuk yang di ini itu dengan bahasa indonesia ayo menit belajar bermain kumpulan kompilasi cerita dongeng lainnya hewan balita cepat datang naik kereta suka hati mari kita aku kamu tidak ada sama satu dua tiga warna mengenal huruf angka bernyanyi nyanyi lucu terbaru populer sekolah teman rumah bersama mainan buah sayur',
    en: 'the and for kids kid song songs you your with of to in is are my we little baby rhymes nursery more most learn learning children fun happy know it this collection compilation video videos toddler toddlers let lets play colors numbers animals'
  };
  const WORD_SETS = Object.fromEntries(Object.entries(COMMON_WORDS).map(([k, v]) => [k, new Set(v.split(' '))]));
  function wordHint(t) {
    const words = t.toLowerCase().split(/[^\p{L}]+/u).filter(Boolean);
    return Object.entries(WORD_SETS)
      .map(([lang, set]) => [lang, words.filter(w => set.has(w)).length])
      .filter(([, n]) => n >= 2)
      .sort((a, b) => b[1] - a[1])
      .map(([lang]) => lang);
  }

  async function detectLang(text) {
    const t = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 600);
    if (t.length < 4) return { code: '', langs: [], confident: false };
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
    const hint = wordHint(t);
    if (hint.length) {
      const doubtful = !res.confident || !KNOWN_LANGS.has(res.code);
      res.langs = [...new Set(doubtful ? [...hint, ...res.langs] : [...res.langs, ...hint])];
      if (doubtful) { res.code = hint[0]; res.confident = true; }
    }
    if (langCache.size > 3000) langCache.clear();
    langCache.set(t, res);
    return res;
  }

  // Bahasa yang sering tertukar oleh pendeteksi: memilih Indonesia ikut menerima Melayu, Jawa, Sunda.
  const LANG_FAMILY = { id: ['ms', 'jv', 'su'], ms: ['id'], zh: ['ja'], ja: ['zh'] };
  function familySet(codes) {
    const set = new Set(codes.filter(Boolean));
    for (const c of [...set]) (LANG_FAMILY[c] || []).forEach(x => set.add(x));
    return set;
  }
  const allowedSet = s => familySet([s.ytPrimaryLang, ...s.ytLangs]);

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

  // 0 = bahasa utama, 1 = bahasa tambahan, 2 = tidak jelas, 3 = bahasa lain.
  function langRank(res, primary, extra) {
    if (res.langs.some(c => primary.has(c))) return 0;
    if (res.langs.some(c => extra.has(c))) return 1;
    return res.confident && KNOWN_LANGS.has(res.code) ? 3 : 2;
  }
  // Urutkan lewat CSS `order` (tanpa memindah elemen milik YouTube), per kelompok hasil pencarian.
  function rankItem(item, rank) {
    const box = item.parentElement;
    if (rank == null) { item.style.removeProperty('order'); return; }
    if (box && !box.dataset.ksRank) {
      box.dataset.ksRank = '1';
      box.style.setProperty('display', 'flex', 'important');
      box.style.setProperty('flex-direction', 'column');
    }
    item.style.order = String(rank);
  }

  let lastLangChecked = '';
  function filterLanguage() {
    const s = ks.settings;
    if (!s) return;
    // Bahasa utama: di hasil pencarian, video berbahasa utama ditaruh paling atas.
    const rankSearch = Boolean(s.ytPrimaryLang) && location.pathname === '/results';
    if (!s.ytLangFilter && !rankSearch) return;
    const sig = JSON.stringify([s.ytLangFilter, s.ytLangStrict, s.ytPrimaryLang, s.ytLangs, rankSearch]) + '|';
    const primary = familySet([s.ytPrimaryLang]);
    const extra = familySet(s.ytLangs);

    // Halaman tonton: judul + awal deskripsi.
    if (s.ytLangFilter && location.pathname === '/watch') {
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
      const key = sig + title;
      if (item.dataset.ksLang === key) continue;
      item.dataset.ksLang = key;
      detectLang(title).then(res => {
        if (item.dataset.ksLang !== key) return; // elemen sudah dipakai ulang untuk video lain
        item.dataset.ksLangCode = `${res.langs.join('+') || 'und'}${res.confident ? '' : '?'}`;
        setHidden(item, 'ksLangHidden', s.ytLangFilter && !langAllowed(res, s));
        rankItem(item, rankSearch ? langRank(res, primary, extra) : null);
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

  // ---------- iklan video: bisukan, tutup gambarnya, dan tekan "Lewati" begitu bisa ----------
  // Iklan tetap diputar (bukan pemblokir iklan); anak hanya tidak melihat/mendengar isinya.
  const SKIP_SEL = '.ytp-skip-ad-button, .ytp-ad-skip-button, .ytp-ad-skip-button-modern, .ytp-ad-skip-button-slot button, button[id^="skip-button"]';
  let adMuted = false, lastSkip = 0;
  function handleVideoAds() {
    const s = ks.settings;
    const player = document.querySelector('#movie_player');
    const video = player && player.querySelector('video');
    if (!s || !s.hideAds || !video) return;
    if (player.classList.contains('ad-showing')) {
      if (!video.muted) { video.muted = true; adMuted = true; }
      for (const btn of player.querySelectorAll(SKIP_SEL)) {
        const st = getComputedStyle(btn);
        if (btn.offsetParent !== null && st.visibility !== "hidden" && st.opacity !== "0" && Date.now() - lastSkip > 1000) {
          lastSkip = Date.now();
          btn.click();
          break;
        }
      }
    } else if (adMuted) {
      video.muted = false;
      adMuted = false;
    }
  }
  setInterval(() => { if (adMuted || document.querySelector('#movie_player.ad-showing')) handleVideoAds(); }, 400);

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

    // Rak video per channel favorit (diisi async oleh loadShelves).
    const chans = homeChannels(s);
    const per = videosPerChannel(s, chans.length);
    for (const c of chans.slice(0, MAX_SHELVES)) {
      const shelf = el('section', 'ks-shelf');
      shelf.dataset.ch = c;
      shelf.dataset.n = per;
      const head = el('a', 'ks-shelf-head');
      head.href = channelUrl(c);
      head.append(el('span', 'ks-chan-ava', channelLabel(c)[0].toUpperCase()), el('span', 'ks-shelf-name', channelLabel(c)),
        el('span', 'ks-shelf-all', 'Lihat semua →'));
      shelf.append(head, el('div', 'ks-shelf-load', 'Memuat video…'));
      root.append(shelf);
    }
    if (chans.length > MAX_SHELVES) {
      root.append(el('h3', 'ks-home-sub', 'Channel favorit lainnya'));
      const grid = el('div', 'ks-home-channels');
      for (const c of chans.slice(MAX_SHELVES)) {
        const a = el('a', 'ks-chan');
        a.href = channelUrl(c);
        a.append(el('span', 'ks-chan-ava', channelLabel(c)[0].toUpperCase()), el('span', 'ks-chan-name', channelLabel(c)));
        grid.append(a);
      }
      root.append(grid);
    }

    root.append(el('p', 'ks-home-foot', 'Atau ketik di kotak pencarian di atas.'));
    return root;
  }

  function homeSignature(s) {
    return JSON.stringify([s.childName, s.ytHomeTopics, s.ytAllowedChannels, s.ytBlockedChannels, s.ytChannelWhitelist,
      s.ytHomeVideosPerChannel, s.ytMinSeconds, s.ytHiddenWords,
      homeStatus && homeStatus.usedMinutes, homeStatus && homeStatus.limitMinutes]);
  }

  // ----- video channel favorit: diambil dari halaman /videos channel (ytInitialData) -----
  const MAX_SHELVES = 10;
  const channelUrl = c => (c.startsWith('@') ? '/' + c : '/channel/' + c);
  const channelLabel = c => (c.startsWith('@') ? c.slice(1) : c);
  const homeChannels = s => s.ytAllowedChannels.filter(c => channelAllowed(c, s));
  // Otomatis: 1 channel = 12 video (3 baris), 2–3 channel = 8 (2 baris), 4+ channel = 4 (1 baris).
  function videosPerChannel(s, n) {
    if (s.ytHomeVideosPerChannel) return s.ytHomeVideosPerChannel;
    return n <= 1 ? 12 : n <= 3 ? 8 : 4;
  }

  function collectVideos(node, out, seen) {
    if (!node || typeof node !== 'object' || out.length >= 60) return;
    if (Array.isArray(node)) { for (const x of node) collectVideos(x, out, seen); return; }
    const vr = node.videoRenderer || node.gridVideoRenderer;
    if (vr && vr.videoId && !seen.has(vr.videoId)) {
      seen.add(vr.videoId);
      out.push({
        id: vr.videoId,
        title: (vr.title && ((vr.title.runs && vr.title.runs.map(r => r.text).join('')) || vr.title.simpleText)) || '',
        dur: (vr.lengthText && vr.lengthText.simpleText) || '',
        when: (vr.publishedTimeText && vr.publishedTimeText.simpleText) || ''
      });
      return;
    }
    const lv = node.lockupViewModel;
    if (lv && lv.contentId && /VIDEO/.test(lv.contentType || 'VIDEO') && !seen.has(lv.contentId)) {
      seen.add(lv.contentId);
      const json = JSON.stringify(lv);
      const dur = (json.match(/"text":"((?:\d{1,2}:)?\d{1,2}:\d{2})"/) || [])[1] || '';
      const meta = lv.metadata && lv.metadata.lockupMetadataViewModel;
      out.push({ id: lv.contentId, title: (meta && meta.title && meta.title.content) || '', dur, when: '' });
      return;
    }
    for (const k in node) collectVideos(node[k], out, seen);
  }

  const shelfCache = new Map();
  async function channelVideos(c) {
    const key = 'ks-ch:' + c;
    if (shelfCache.has(c)) return shelfCache.get(c);
    try {
      const hit = JSON.parse(sessionStorage.getItem(key) || 'null');
      if (hit && Date.now() - hit.t < 30 * 60000) { shelfCache.set(c, hit.data); return hit.data; }
    } catch { /* abaikan */ }
    const res = await fetch(channelUrl(c) + '/videos', { credentials: 'include' });
    if (res.status === 404) return { name: '', videos: [], missing: true };
    const html = await res.text();
    const m = html.match(/ytInitialData\s*=\s*(\{.+?\});\s*<\/script>/s);
    const data = { name: '', videos: [] };
    if (m) {
      const d = JSON.parse(m[1]);
      const meta = d.metadata && d.metadata.channelMetadataRenderer;
      data.name = (meta && meta.title) || '';
      collectVideos(d.contents, data.videos, new Set());
    }
    shelfCache.set(c, data);
    try { sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), data })); } catch { /* penuh */ }
    return data;
  }

  function videoOk(v, s) {
    if (!v.dur) return false; // live / tayang perdana
    const sec = parseDur(v.dur);
    if (s.ytMinSeconds && !(sec >= s.ytMinSeconds)) return false;
    if (findWord(v.title, hiddenWords(s))) return false;
    return true;
  }

  async function loadShelves(root, s) {
    for (const shelf of root.querySelectorAll('.ks-shelf')) {
      const c = shelf.dataset.ch;
      const box = shelf.querySelector('.ks-shelf-load');
      let data;
      try { data = await channelVideos(c); } catch { data = null; }
      if (!root.isConnected) return;
      if (data && data.name) shelf.querySelector('.ks-shelf-name').textContent = data.name;
      const vids = data ? data.videos.filter(v => videoOk(v, s)).slice(0, Number(shelf.dataset.n)) : [];
      if (!vids.length) {
        box.textContent = !data ? 'Video channel ini gagal dimuat.'
          : data.missing ? `Channel ${c} tidak ditemukan. Periksa @handle-nya di pengaturan.`
            : !data.videos.length ? 'Channel ini tidak punya video biasa (mungkin hanya Shorts atau live).'
              : 'Semua video terbaru channel ini tersaring (terlalu pendek atau memuat kata tersembunyi).';
        continue;
      }
      const grid = el('div', 'ks-shelf-grid');
      for (const v of vids) {
        const a = el('a', 'ks-vid');
        a.href = '/watch?v=' + encodeURIComponent(v.id);
        const th = el('span', 'ks-vid-thumb');
        const img = el('img');
        img.loading = 'lazy';
        img.alt = '';
        img.src = `https://i.ytimg.com/vi/${encodeURIComponent(v.id)}/mqdefault.jpg`;
        th.append(img, el('span', 'ks-vid-dur', v.dur));
        a.append(th, el('span', 'ks-vid-title', v.title));
        if (v.when) a.append(el('span', 'ks-vid-when', v.when));
        grid.append(a);
      }
      box.replaceWith(grid);
    }
  }

  async function customHome() {
    const s = ks.settings;
    const browse = document.querySelector('ytd-browse[page-subtype="home"]');
    // Panel tampil bila beranda disembunyikan, mode whitelist, atau ada channel favorit.
    const active = s && (s.hideHomeFeed || s.ytChannelWhitelist || homeChannels(s).length) && location.pathname === '/' && browse;
    if (!active) { for (const p of document.querySelectorAll('#ks-home')) p.remove(); return; }
    if (homeBusy) return; // run() bisa terpanggil lagi selama menunggu status: cegah panel ganda
    homeBusy = true;
    try {
      const st = await refreshHomeStatus();
      const panels = [...document.querySelectorAll('#ks-home')];
      const cur = panels[0];
      if (panels.length === 1 && cur.parentElement === browse && cur.dataset.sig === homeSignature(s)) return;
      for (const p of panels) p.remove();
      const root = renderHome(s, st);
      browse.prepend(root);
      loadShelves(root, s);
    } finally {
      homeBusy = false;
    }
  }
  let homeBusy = false;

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
      handleVideoAds();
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
