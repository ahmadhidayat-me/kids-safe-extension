// Data bawaan: profil umur, daftar situs, dan kata kunci.
// Semua daftar bisa ditambah orang tua lewat halaman pengaturan.

export const SETTINGS_VERSION = 1;

/** Situs dewasa / tidak aman untuk anak (selalu diblokir jika blockAdult aktif). */
export const ADULT_DOMAINS = [
  'pornhub.com', 'xvideos.com', 'xnxx.com', 'xhamster.com', 'redtube.com',
  'youporn.com', 'spankbang.com', 'onlyfans.com', 'fansly.com', 'chaturbate.com',
  'stripchat.com', 'bongacams.com', 'livejasmin.com', 'cam4.com', 'brazzers.com',
  'eporner.com', 'tube8.com', 'motherless.com', 'rule34.xxx', 'nhentai.net',
  'e-hentai.org', 'hentaihaven.xxx',
  // Video chat acak dengan orang asing
  'ome.tv', 'chatroulette.com', 'emeraldchat.com', 'chatrandom.com'
];

/** Media sosial (diblokir untuk profil anak & praremaja). */
export const SOCIAL_DOMAINS = [
  'instagram.com', 'facebook.com', 'x.com', 'twitter.com', 'snapchat.com',
  'discord.com', 'reddit.com', 'threads.net', 'tumblr.com', 'tellonym.me',
  'bigo.tv', 'likee.video'
];

/** Situs yang isinya hampir seluruhnya video pendek (diblokir jika hideShorts aktif). */
export const SHORT_VIDEO_DOMAINS = ['tiktok.com', 'likee.video', 'triller.co'];

/** Situs hiburan yang dihitung ke batas waktu harian. */
export const ENTERTAINMENT_DOMAINS = [
  'youtube.com', 'tiktok.com', 'instagram.com', 'facebook.com', 'x.com',
  'twitter.com', 'reddit.com', 'twitch.tv', 'netflix.com', 'vidio.com',
  'primevideo.com', 'disneyplus.com', 'snapchat.com', 'discord.com'
];

/** Kata kunci terlarang di URL / pencarian (dewasa & judi online). */
export const DEFAULT_KEYWORDS = [
  'porn', 'porno', 'bokep', 'bugil', 'telanjang', 'mesum', 'hentai', 'xxx',
  'nsfw', 'onlyfans', 'judi', 'togel', 'slot gacor', 'situs slot', 'casino',
  'sbobet', 'poker online'
];

/**
 * Bahasa untuk filter bahasa video YouTube (kode ISO 639-1 dari pendeteksi bahasa Chrome).
 * Memilih Indonesia otomatis menerima Melayu/Jawa/Sunda (lihat LANG_FAMILY di youtube.js).
 */
export const LANGUAGES = [
  ['id', 'Indonesia'], ['ms', 'Melayu'], ['en', 'Inggris'], ['jv', 'Jawa'], ['su', 'Sunda'],
  ['ar', 'Arab'], ['ja', 'Jepang'], ['ko', 'Korea'], ['zh', 'Mandarin'], ['hi', 'Hindi'],
  ['es', 'Spanyol'], ['pt', 'Portugis'], ['fr', 'Prancis'], ['de', 'Jerman'], ['ru', 'Rusia'],
  ['th', 'Thai'], ['vi', 'Vietnam'], ['tl', 'Tagalog'], ['tr', 'Turki']
];
export const DEFAULT_PRIMARY_LANG = 'id';
export const DEFAULT_LANGS = ['en']; // bahasa tambahan selain bahasa utama

/** Tombol topik di beranda pilihan YouTube. Kata pencarian = teks tanpa emoji di depan. */
// Channel favorit bawaan (dicek ada & punya video biasa, Des 2026).
export const DEFAULT_YT_CHANNELS = [
  '@pokemonindonesiaofficial', '@studyclekids', '@kabieducastudio',
  '@rikotheseries', '@belajarbersamakinderflix', '@marbeleducastudio'
];
// Kata tersembunyi YouTube bawaan (dicocokkan sebagai bagian teks: "porn" juga menangkap "porno").
export const DEFAULT_YT_HIDDEN_WORDS = [
  'porn', 'porno', 'bokep', 'bugil', 'telanjang', 'mesum', 'hentai', 'xxx', 'nsfw', 'onlyfans',
  'judi', 'togel', 'slot gacor', 'situs slot', 'casino', 'sbobet', 'poker online', 'anomaly', 'anomali'
];

export const DEFAULT_HOME_TOPICS = [
  '🎵 Lagu anak', '🔬 Sains untuk anak', '📚 Belajar membaca', '🧮 Belajar berhitung',
  '🎨 Belajar menggambar', '📖 Dongeng anak'
];

/** Domain lompatan klik iklan Google (YouTube & Google Search). Halaman utamanya diblokir jika hideAds aktif. */
export const AD_CLICK_DOMAINS = ['googleadservices.com', 'doubleclick.net', 'googlesyndication.com'];

/** Situs yang tetap bisa dibuka di "mode daftar putih" (profil balita). */
export const DEFAULT_ALLOWLIST = [
  'youtubekids.com', 'youtube.com', 'pbskids.org', 'khanacademy.org',
  'kids.nationalgeographic.com'
];

/**
 * Profil umur. `apply` berisi nilai pengaturan yang diterapkan saat
 * orang tua memilih/mengubah umur anak. Setelah itu tiap opsi tetap bisa diubah.
 */
export const AGE_PROFILES = [
  {
    id: 'balita', label: 'Balita (0–5 tahun)', minAge: 0, maxAge: 5,
    apply: {
      youtubeRestrict: 'strict', blockSocial: true, hideComments: true,
      disableAutoplay: true, hideRecommendations: true, hideHomeFeed: true,
      whitelistMode: true, ytChannelWhitelist: true, dailyLimitMinutes: 30, ytMinSeconds: 60
    }
  },
  {
    id: 'anak', label: 'Anak (6–9 tahun)', minAge: 6, maxAge: 9,
    apply: {
      youtubeRestrict: 'strict', blockSocial: true, hideComments: true,
      disableAutoplay: true, hideRecommendations: true, hideHomeFeed: true,
      whitelistMode: false, ytChannelWhitelist: false, dailyLimitMinutes: 60, ytMinSeconds: 60
    }
  },
  {
    id: 'praremaja', label: 'Praremaja (10–12 tahun)', minAge: 10, maxAge: 12,
    apply: {
      youtubeRestrict: 'strict', blockSocial: true, hideComments: true,
      disableAutoplay: true, hideRecommendations: true, hideHomeFeed: false,
      whitelistMode: false, ytChannelWhitelist: false, dailyLimitMinutes: 90, ytMinSeconds: 0
    }
  },
  {
    id: 'remaja', label: 'Remaja (13–17 tahun)', minAge: 13, maxAge: 17,
    apply: {
      youtubeRestrict: 'moderate', blockSocial: false, hideComments: false,
      disableAutoplay: true, hideRecommendations: false, hideHomeFeed: false,
      whitelistMode: false, ytChannelWhitelist: false, dailyLimitMinutes: 120, ytMinSeconds: 0
    }
  }
];

export function profileForAge(age) {
  const a = Math.max(0, Math.min(17, Math.floor(Number(age) || 0)));
  return AGE_PROFILES.find(p => a >= p.minAge && a <= p.maxAge) || AGE_PROFILES[1];
}

/** Pengaturan yang selalu aktif di semua profil (permintaan utama). */
const ALWAYS_ON = {
  safeSearch: true,
  hideShorts: true,
  hideSocialReels: true,
  hideVoiceSearch: true,
  blockMicrophone: true,
  blockAdult: true,
  keywordFilter: true,
  lockExtensionsPage: true,
  hideAds: true
};

export function settingsForAge(age, base = {}) {
  const profile = profileForAge(age);
  return normalizeSettings({
    ...defaultSettings(),
    ...base,
    ...ALWAYS_ON,
    ...profile.apply,
    childAge: Number(age),
    profile: profile.id
  });
}

export function defaultSettings() {
  return {
    version: SETTINGS_VERSION,
    childName: '',
    childAge: 8,
    profile: 'anak',
    ...ALWAYS_ON,
    ...AGE_PROFILES[1].apply,
    keywords: [...DEFAULT_KEYWORDS],
    customBlocklist: [],
    allowlist: [...DEFAULT_ALLOWLIST],
    ytAllowedChannels: [...DEFAULT_YT_CHANNELS],
    ytBlockedChannels: [],
    ytHiddenWords: [...DEFAULT_YT_HIDDEN_WORDS],
    ytLangFilter: false,
    ytLangStrict: false,
    ytPrimaryLang: DEFAULT_PRIMARY_LANG,
    ytLangs: [...DEFAULT_LANGS],
    ytMinSeconds: 0,
    ytHomeTopics: [...DEFAULT_HOME_TOPICS],
    ytHomeVideosPerChannel: 0
  };
}

const BOOL_KEYS = [
  'safeSearch', 'hideShorts', 'hideSocialReels', 'hideVoiceSearch', 'blockMicrophone',
  'blockAdult', 'blockSocial', 'keywordFilter', 'hideComments', 'disableAutoplay',
  'hideRecommendations', 'hideHomeFeed', 'whitelistMode', 'ytChannelWhitelist',
  'lockExtensionsPage', 'ytLangFilter', 'ytLangStrict', 'hideAds'
];

/** Bersihkan & validasi pengaturan dari halaman opsi sebelum disimpan. */
export function normalizeSettings(input) {
  const d = defaultSettings();
  const s = { ...d, ...(input || {}) };
  for (const k of BOOL_KEYS) s[k] = Boolean(s[k]);
  s.version = SETTINGS_VERSION;
  s.childName = String(s.childName || '').slice(0, 40);
  s.childAge = Math.max(0, Math.min(17, Math.floor(Number(s.childAge) || 0)));
  s.profile = AGE_PROFILES.some(p => p.id === s.profile) || s.profile === 'kustom' ? s.profile : 'kustom';
  s.youtubeRestrict = ['strict', 'moderate', 'off'].includes(s.youtubeRestrict) ? s.youtubeRestrict : 'strict';
  s.dailyLimitMinutes = Math.max(0, Math.min(24 * 60, Math.floor(Number(s.dailyLimitMinutes) || 0)));
  s.ytMinSeconds = Math.max(0, Math.min(600, Math.floor(Number(s.ytMinSeconds) || 0)));
  s.keywords = normalizeWords(s.keywords);
  s.ytHiddenWords = normalizeWords(s.ytHiddenWords);
  s.ytHomeTopics = uniq(toList(s.ytHomeTopics).map(t => t.replace(/\s+/g, ' ').trim()).filter(t => t.length >= 2 && t.length <= 60)).slice(0, 30);
  const langCode = c => String(c || '').trim().toLowerCase().split(/[-_]/)[0];
  s.ytLangs = uniq(toList(s.ytLangs).map(langCode).filter(c => /^[a-z]{2,3}$/.test(c))).slice(0, 50);
  // Migrasi ≤ v0.9 (belum ada bahasa utama): Indonesia bila dipilih, jika tidak bahasa pertama.
  if (input && !('ytPrimaryLang' in input) && 'ytLangs' in input) s.ytPrimaryLang = s.ytLangs.includes('id') ? 'id' : (s.ytLangs[0] || '');
  s.ytPrimaryLang = /^[a-z]{2,3}$/.test(langCode(s.ytPrimaryLang)) ? langCode(s.ytPrimaryLang) : '';
  s.ytLangs = s.ytLangs.filter(c => c !== s.ytPrimaryLang);
  s.customBlocklist = uniq(toList(s.customBlocklist).map(normalizeDomain).filter(Boolean)).slice(0, 500);
  s.allowlist = uniq(toList(s.allowlist).map(normalizeDomain).filter(Boolean)).slice(0, 500);
  // Migrasi ≤ v0.8: satu daftar `ytChannels` (artinya tergantung mode) + `ytRecommendedChannels`.
  const raw = input || {};
  if (!('ytAllowedChannels' in raw) && !('ytBlockedChannels' in raw) && ('ytChannels' in raw || 'ytRecommendedChannels' in raw)) {
    const old = toList(raw.ytChannels);
    s.ytAllowedChannels = [...(s.ytChannelWhitelist ? old : []), ...toList(raw.ytRecommendedChannels)];
    s.ytBlockedChannels = s.ytChannelWhitelist ? [] : old;
  }
  delete s.ytChannels;
  delete s.ytRecommendedChannels;
  const chans = v => uniq(toList(v).map(normalizeChannel).filter(Boolean)).slice(0, 500);
  s.ytBlockedChannels = chans(s.ytBlockedChannels);
  s.ytAllowedChannels = chans(s.ytAllowedChannels).filter(c => !s.ytBlockedChannels.includes(c));
  s.ytHomeVideosPerChannel = [0, 4, 8, 12].includes(Number(s.ytHomeVideosPerChannel)) ? Number(s.ytHomeVideosPerChannel) : 0;
  return s;
}

function normalizeWords(v) {
  return uniq(toList(v).map(k => k.toLowerCase().replace(/\s+/g, ' ').trim()).filter(k => k.length >= 3)).slice(0, 200);
}

function toList(v) {
  if (Array.isArray(v)) return v.map(String);
  return String(v || '').split(/[\n,]+/);
}

function uniq(arr) { return [...new Set(arr)]; }

/** "https://www.Contoh.com/abc" -> "contoh.com". Kembalikan '' jika tidak valid. */
export function normalizeDomain(raw) {
  let v = String(raw || '').trim().toLowerCase();
  if (!v) return '';
  v = v.replace(/^[a-z]+:\/\//, '').split(/[/?#]/)[0].replace(/:\d+$/, '').replace(/^www\./, '').replace(/\.$/, '');
  return /^(?=.{1,253}$)([a-z0-9-]{1,63}\.)+[a-z0-9-]{2,63}$/.test(v) ? v : '';
}

/** Terima "@handle", "handle", URL channel, atau ID "UC…". */
export function normalizeChannel(raw) {
  let v = String(raw || '').trim();
  if (!v) return '';
  const m = v.match(/youtube\.com\/(@[\w.-]+|channel\/(UC[\w-]{22}))/i);
  if (m) v = m[2] || m[1];
  if (/^UC[\w-]{22}$/.test(v)) return v;
  v = v.replace(/^@/, '');
  return /^[\w.-]{3,100}$/.test(v) ? '@' + v.toLowerCase() : '';
}

export function hostMatches(host, domains) {
  const h = String(host || '').toLowerCase().replace(/^www\./, '');
  return domains.some(d => h === d || h.endsWith('.' + d));
}
