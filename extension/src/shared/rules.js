// Membangun aturan declarativeNetRequest (DNR) dari pengaturan.
// Fungsi murni (tanpa API chrome) supaya bisa dites dengan Node.

import {
  ADULT_DOMAINS, SOCIAL_DOMAINS, SHORT_VIDEO_DOMAINS, ENTERTAINMENT_DOMAINS, AD_CLICK_DOMAINS
} from './defaults.js';

export const PRIORITY = {
  youtubeHeader: 1,
  safeSearch: 200,
  safeSearchDone: 210, // "allow" untuk URL yang sudah aman → cegah redirect berulang
  shorts: 250,
  whitelist: 300,
  keyword: 350,
  site: 400,
  time: 450
};

const MAIN = ['main_frame'];
const ALL_TYPES = [
  'main_frame', 'sub_frame', 'xmlhttprequest', 'script', 'media', 'image',
  'stylesheet', 'font', 'websocket', 'ping', 'other'
];

const YOUTUBE_DOMAINS = [
  'youtube.com', 'youtubei.googleapis.com', 'youtube.googleapis.com', 'youtube-nocookie.com'
];

/** Pola regex (cocok untuk RE2 dan JS) untuk satu kata kunci; spasi boleh jadi +, %20, -, _. */
export function keywordPattern(kw) {
  return kw
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .map(part => part.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&'))
    .join('(?:\\+|%20|-|_|\\s)*');
}

/**
 * Kembalikan kata kunci pertama yang ada di teks (URL atau judul halaman), atau ''.
 * URL di-decode dulu supaya "slot+gacor" / "slot%20gacor" tetap terdeteksi.
 */
export function findKeyword(text, keywords) {
  let t = String(text || '').toLowerCase();
  try { t = decodeURIComponent(t.replace(/\+/g, ' ')); } catch { /* biarkan apa adanya */ }
  return keywords.find(kw => new RegExp(keywordPattern(kw), 'i').test(t)) || '';
}

/**
 * @param {object} p
 * @param {object} p.settings     pengaturan yang sudah dinormalisasi
 * @param {string} p.blockPageUrl URL penuh halaman blokir (chrome-extension://…/blocked.html)
 * @param {string[]} p.unlocked   domain yang sedang dibuka sementara oleh orang tua
 * @param {boolean} p.timeExceeded batas waktu harian sudah habis
 * @returns {chrome.declarativeNetRequest.Rule[]}
 */
export function buildRules({ settings: s, blockPageUrl, unlocked = [], timeExceeded = false }) {
  const rules = [];
  let id = 1;
  const add = (priority, action, condition) => rules.push({ id: id++, priority, action, condition });
  const exclude = unlocked.length ? { excludedRequestDomains: unlocked } : {};

  // Redirect ke halaman blokir dengan alasan + URL asli di hash.
  const toBlockPage = reason => ({
    type: 'redirect',
    redirect: { regexSubstitution: `${blockPageUrl}#${reason}|\\0` }
  });
  const blockDomains = (reason, domains, priority) => {
    if (!domains.length) return;
    add(priority, toBlockPage(reason), {
      regexFilter: '^https?://.*', requestDomains: domains, resourceTypes: MAIN, ...exclude
    });
    add(priority, { type: 'block' }, {
      requestDomains: domains, resourceTypes: ['sub_frame'], ...exclude
    });
  };

  // 1. SafeSearch di mesin pencari.
  if (s.safeSearch) {
    const engines = [
      { re: '^https?://(www\\.)?google\\.[a-z.]{2,6}/(search|images)\\?', key: 'safe', value: 'active' },
      { re: '^https?://(www\\.)?bing\\.com/(search|images/search|videos/search)\\?', key: 'adlt', value: 'strict' },
      { re: '^https?://(html\\.|lite\\.)?duckduckgo\\.com/(html/?|lite/?)?\\?', key: 'kp', value: '1' },
      { re: '^https?://([a-z]+\\.)?search\\.yahoo\\.com/search', key: 'vm', value: 'r' }
    ];
    for (const e of engines) {
      add(PRIORITY.safeSearchDone, { type: 'allow' }, {
        regexFilter: `${e.re}.*[?&]${e.key}=${e.value}(&|#|$)`, resourceTypes: MAIN
      });
      add(PRIORITY.safeSearch, {
        type: 'redirect',
        redirect: { transform: { queryTransform: { addOrReplaceParams: [{ key: e.key, value: e.value }] } } }
      }, { regexFilter: e.re, resourceTypes: MAIN });
    }
  }

  // 2. YouTube Restricted Mode lewat header resmi Google.
  if (s.youtubeRestrict !== 'off') {
    add(PRIORITY.youtubeHeader, {
      type: 'modifyHeaders',
      requestHeaders: [{
        header: 'YouTube-Restrict',
        operation: 'set',
        value: s.youtubeRestrict === 'moderate' ? 'Moderate' : 'Strict'
      }]
    }, { requestDomains: YOUTUBE_DOMAINS, resourceTypes: ALL_TYPES });
  }

  // 3. Video pendek: YouTube Shorts → halaman tonton biasa, TikTok & Reels diblokir.
  if (s.hideShorts) {
    add(PRIORITY.shorts, {
      type: 'redirect',
      redirect: { regexSubstitution: 'https://www.youtube.com/watch?v=\\2' }
    }, { regexFilter: '^https?://(www\\.|m\\.)?youtube\\.com/shorts/([A-Za-z0-9_-]+).*', resourceTypes: MAIN });
    blockDomains('shorts', SHORT_VIDEO_DOMAINS.filter(d => !unlocked.includes(d)), PRIORITY.shorts);
  }
  if (s.hideSocialReels) {
    for (const re of [
      '^https?://(www\\.)?instagram\\.com/reels?(/.*)?$',
      '^https?://([a-z]+\\.)?facebook\\.com/reels?(/.*)?$'
    ]) add(PRIORITY.shorts, toBlockPage('shorts'), { regexFilter: re, resourceTypes: MAIN, ...exclude });
  }

  // 4. Mode daftar putih: semua situs diblokir kecuali yang diizinkan.
  if (s.whitelistMode) {
    add(PRIORITY.whitelist, toBlockPage('notallowed'), {
      regexFilter: '^https?://.*',
      resourceTypes: MAIN,
      excludedRequestDomains: [...new Set([...s.allowlist, ...unlocked])]
    });
  }

  // 5. Kata kunci terlarang di URL (termasuk kueri pencarian).
  if (s.keywordFilter) {
    for (const kw of s.keywords) {
      add(PRIORITY.keyword, toBlockPage('keyword'), {
        regexFilter: `^https?://.*${keywordPattern(kw)}.*$`,
        isUrlFilterCaseSensitive: false,
        resourceTypes: MAIN,
        ...exclude
      });
    }
  }

  // 6. Daftar situs yang diblokir.
  if (s.blockAdult) blockDomains('adult', ADULT_DOMAINS, PRIORITY.site);
  if (s.blockSocial) blockDomains('social', SOCIAL_DOMAINS.filter(d => !unlocked.includes(d)), PRIORITY.site);
  blockDomains('site', s.customBlocklist, PRIORITY.site);

  // 6b. Klik iklan: halaman lompatan iklan Google diarahkan ke halaman blokir.
  // Hanya navigasi halaman (klik), bukan pemuatan iklan di halaman lain: ini bukan ad blocker.
  if (s.hideAds) {
    add(PRIORITY.site, toBlockPage('ads'), {
      regexFilter: '^https?://.*', requestDomains: AD_CLICK_DOMAINS, resourceTypes: MAIN, ...exclude
    });
  }

  // 7. Waktu layar habis → situs hiburan diblokir sampai besok.
  if (timeExceeded) blockDomains('time', ENTERTAINMENT_DOMAINS, PRIORITY.time);

  return rules;
}
