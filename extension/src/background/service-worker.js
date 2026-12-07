// Service worker: menyimpan pengaturan, memverifikasi password orang tua,
// memasang aturan blokir, menghitung waktu layar, dan menjaga halaman ekstensi Chrome.

import {
  defaultSettings, normalizeSettings, normalizeDomain, normalizeChannel, hostMatches,
  ADULT_DOMAINS, SOCIAL_DOMAINS, SHORT_VIDEO_DOMAINS, ENTERTAINMENT_DOMAINS
} from '../shared/defaults.js';
import { buildRules, findKeyword } from '../shared/rules.js';
import { hashPassword, verifyPassword, validateNewPassword } from '../shared/crypto.js';

const BLOCK_PAGE = chrome.runtime.getURL('src/pages/blocked.html');
const ADMIN_SESSION_MS = 15 * 60 * 1000;
const MAX_UNLOCK_MIN = 240;

// ---------- penyimpanan ----------

const today = () => new Date().toLocaleDateString('sv-SE'); // YYYY-MM-DD waktu lokal

async function getLocal() {
  const d = await chrome.storage.local.get(['settings', 'auth', 'usage', 'unlocks']);
  return {
    settings: normalizeSettings(d.settings || defaultSettings()),
    auth: d.auth || null,
    usage: d.usage && d.usage.date === today() ? d.usage : { date: today(), seconds: 0, bonusMinutes: 0 },
    unlocks: pruneUnlocks(d.unlocks || {})
  };
}

function pruneUnlocks(unlocks) {
  const now = Date.now();
  return Object.fromEntries(Object.entries(unlocks).filter(([, until]) => until > now));
}

function limitSeconds(settings, usage) {
  if (!settings.dailyLimitMinutes) return Infinity;
  return (settings.dailyLimitMinutes + (usage.bonusMinutes || 0)) * 60;
}

function isUnlocked(host, unlocks) {
  return hostMatches(host, Object.keys(unlocks));
}

// ---------- menerapkan aturan ----------

let applyQueue = Promise.resolve();

function applyAll() {
  applyQueue = applyQueue.then(doApply).catch(err => console.error('applyAll gagal', err));
  return applyQueue;
}

async function doApply() {
  const { settings, usage, unlocks } = await getLocal();
  const timeExceeded = usage.seconds >= limitSeconds(settings, usage);
  const rules = buildRules({ settings, blockPageUrl: BLOCK_PAGE, unlocked: Object.keys(unlocks), timeExceeded });
  const existing = await chrome.declarativeNetRequest.getDynamicRules();
  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: existing.map(r => r.id),
    addRules: rules
  });
  await chrome.storage.local.set({ unlocks, appliedState: { date: usage.date, timeExceeded } });
  await applyMicrophone(settings.blockMicrophone);
  await updateBadge(settings, usage);
}

async function applyMicrophone(block) {
  const mic = chrome.contentSettings && chrome.contentSettings.microphone;
  if (!mic) return;
  try {
    if (block) await mic.set({ primaryPattern: '<all_urls>', setting: 'block' });
    else await mic.clear({});
  } catch (e) {
    console.warn('Gagal mengatur izin mikrofon', e);
  }
}

async function updateBadge(settings, usage) {
  const limit = limitSeconds(settings, usage);
  if (limit === Infinity) return chrome.action.setBadgeText({ text: '' });
  const left = Math.max(0, Math.ceil((limit - usage.seconds) / 60));
  await chrome.action.setBadgeBackgroundColor({ color: left <= 5 ? '#d93025' : '#1a73e8' });
  await chrome.action.setBadgeText({ text: left > 99 ? '' : String(left) });
}

// ---------- sesi orang tua & pembatasan percobaan password ----------

async function adminActive() {
  const { adminUntil = 0 } = await chrome.storage.session.get('adminUntil');
  return adminUntil > Date.now();
}

async function checkPassword(password) {
  const { auth } = await chrome.storage.local.get('auth');
  if (!auth) return { ok: false, error: 'Password orang tua belum dibuat.' };
  const { fails = 0, lockedUntil = 0 } = await chrome.storage.session.get(['fails', 'lockedUntil']);
  if (lockedUntil > Date.now()) {
    return { ok: false, error: `Terlalu banyak percobaan. Coba lagi dalam ${Math.ceil((lockedUntil - Date.now()) / 1000)} detik.` };
  }
  if (await verifyPassword(password, auth)) {
    await chrome.storage.session.set({ fails: 0, lockedUntil: 0 });
    return { ok: true };
  }
  const n = fails + 1;
  const lock = n >= 5 ? Date.now() + Math.min(60_000 * 2 ** (n - 5), 30 * 60_000) : 0;
  await chrome.storage.session.set({ fails: n, lockedUntil: lock });
  return { ok: false, error: 'Password salah.' };
}

// ---------- pemeriksaan URL (untuk navigasi SPA yang tidak tertangkap DNR) ----------

async function checkUrl(rawUrl) {
  let url;
  try { url = new URL(rawUrl); } catch { return null; }
  if (!/^https?:$/.test(url.protocol)) return null;
  const host = url.hostname;
  const { settings: s, usage, unlocks } = await getLocal();
  if (isUnlocked(host, unlocks)) return null;

  if (s.hideShorts && hostMatches(host, ['youtube.com'])) {
    const m = url.pathname.match(/^\/shorts\/([A-Za-z0-9_-]+)/);
    if (m) return { redirect: `https://www.youtube.com/watch?v=${m[1]}` };
  }
  if (usage.seconds >= limitSeconds(s, usage) && hostMatches(host, ENTERTAINMENT_DOMAINS)) return { block: 'time' };
  if (s.whitelistMode && !hostMatches(host, s.allowlist)) return { block: 'notallowed' };
  if (s.blockAdult && hostMatches(host, ADULT_DOMAINS)) return { block: 'adult' };
  if (s.hideShorts && hostMatches(host, SHORT_VIDEO_DOMAINS)) return { block: 'shorts' };
  if (s.hideSocialReels && /(^|\.)(instagram|facebook)\.com$/.test(host) && /^\/reels?(\/|$)/.test(url.pathname)) {
    return { block: 'shorts' };
  }
  if (s.blockSocial && hostMatches(host, SOCIAL_DOMAINS)) return { block: 'social' };
  if (hostMatches(host, s.customBlocklist)) return { block: 'site' };
  if (s.keywordFilter && findKeyword(rawUrl, s.keywords)) return { block: 'keyword' };
  return null;
}

// Judul halaman (title bar) yang mengandung kata kunci terlarang juga diblokir.
async function checkTitle(rawUrl, title) {
  let host = '';
  try { host = new URL(rawUrl).hostname; } catch { return null; }
  const { settings: s, unlocks } = await getLocal();
  if (!s.keywordFilter || !title || isUnlocked(host, unlocks)) return null;
  const kw = findKeyword(title, s.keywords);
  return kw ? { block: 'keyword', keyword: kw } : null;
}

// ---------- waktu layar ----------

async function heartbeat(rawUrl, seconds) {
  let host = '';
  try { host = new URL(rawUrl).hostname; } catch { return { track: false }; }
  if (!hostMatches(host, ENTERTAINMENT_DOMAINS)) return { track: false };

  const { settings, usage, unlocks } = await getLocal();
  const limit = limitSeconds(settings, usage);
  if (limit === Infinity) return { track: true, exceeded: false };

  const wasExceeded = usage.seconds >= limit;
  usage.seconds += Math.max(0, Math.min(Number(seconds) || 0, 30));
  await chrome.storage.local.set({ usage });
  const exceeded = usage.seconds >= limit;
  if (exceeded !== wasExceeded) await applyAll();
  else await updateBadge(settings, usage);
  return {
    track: true,
    exceeded: exceeded && !isUnlocked(host, unlocks),
    remaining: Math.max(0, Math.round(limit - usage.seconds))
  };
}

// ---------- pesan dari halaman ekstensi & content script ----------

const handlers = {
  async getStatus() {
    const { settings, auth, usage, unlocks } = await getLocal();
    const limit = limitSeconds(settings, usage);
    return {
      hasPassword: Boolean(auth),
      admin: await adminActive(),
      settings,
      usedMinutes: Math.floor(usage.seconds / 60),
      limitMinutes: limit === Infinity ? 0 : Math.round(limit / 60),
      unlocks,
      incognitoAllowed: await chrome.extension.isAllowedIncognitoAccess()
    };
  },

  async setupPassword({ password, settings }) {
    const { auth } = await chrome.storage.local.get('auth');
    if (auth) return { ok: false, error: 'Password sudah dibuat. Gunakan menu ganti password.' };
    const err = validateNewPassword(password);
    if (err) return { ok: false, error: err };
    await chrome.storage.local.set({
      auth: await hashPassword(password),
      settings: normalizeSettings(settings || defaultSettings())
    });
    await chrome.storage.session.set({ adminUntil: Date.now() + ADMIN_SESSION_MS });
    await applyAll();
    return { ok: true };
  },

  async unlockAdmin({ password }) {
    const r = await checkPassword(password);
    if (r.ok) await chrome.storage.session.set({ adminUntil: Date.now() + ADMIN_SESSION_MS });
    return r;
  },

  async lockAdmin() {
    await chrome.storage.session.set({ adminUntil: 0 });
    return { ok: true };
  },

  async saveSettings({ settings }) {
    if (!(await adminActive())) return { ok: false, error: 'Sesi orang tua habis. Masukkan password lagi.' };
    const clean = normalizeSettings(settings);
    await chrome.storage.local.set({ settings: clean });
    await chrome.storage.session.set({ adminUntil: Date.now() + ADMIN_SESSION_MS });
    await applyAll();
    return { ok: true, settings: clean };
  },

  async changePassword({ oldPassword, newPassword }) {
    const r = await checkPassword(oldPassword);
    if (!r.ok) return r;
    const err = validateNewPassword(newPassword);
    if (err) return { ok: false, error: err };
    await chrome.storage.local.set({ auth: await hashPassword(newPassword) });
    return { ok: true };
  },

  async tempAllow({ password, url, minutes }) {
    const r = await checkPassword(password);
    if (!r.ok) return r;
    let domain = '';
    try { domain = normalizeDomain(new URL(url).hostname); } catch { /* kosong */ }
    if (!domain) return { ok: false, error: 'Alamat situs tidak dikenali.' };
    const min = Math.max(5, Math.min(MAX_UNLOCK_MIN, Number(minutes) || 30));
    const { unlocks } = await getLocal();
    unlocks[domain] = Date.now() + min * 60_000;
    await chrome.storage.local.set({ unlocks });
    await applyAll();
    return { ok: true, domain, minutes: min };
  },

  async addTime({ password, minutes }) {
    const r = await checkPassword(password);
    if (!r.ok) return r;
    const { usage } = await getLocal();
    usage.bonusMinutes = (usage.bonusMinutes || 0) + Math.max(5, Math.min(MAX_UNLOCK_MIN, Number(minutes) || 30));
    await chrome.storage.local.set({ usage });
    await applyAll();
    return { ok: true };
  },

  async allowChannel({ password, channel }) {
    const r = await checkPassword(password);
    if (!r.ok) return r;
    const ch = normalizeChannel(channel);
    if (!ch) return { ok: false, error: 'Channel tidak dikenali.' };
    const { settings } = await getLocal();
    settings.ytAllowedChannels = [...new Set([...settings.ytAllowedChannels, ch])];
    settings.ytBlockedChannels = settings.ytBlockedChannels.filter(c => c !== ch);
    await chrome.storage.local.set({ settings: normalizeSettings(settings) });
    return { ok: true, channel: ch };
  },

  async resetUsage() {
    if (!(await adminActive())) return { ok: false, error: 'Sesi orang tua habis.' };
    await chrome.storage.local.set({ usage: { date: today(), seconds: 0, bonusMinutes: 0 } });
    await applyAll();
    return { ok: true };
  },

  checkUrl: ({ url }) => checkUrl(url),
  checkTitle: ({ url, title }) => checkTitle(url, String(title || '').slice(0, 500)),
  heartbeat: ({ url, seconds }) => heartbeat(url, seconds)
};

// Pesan yang boleh dikirim dari content script (halaman web). Sisanya hanya dari halaman ekstensi.
const CONTENT_ALLOWED = new Set(['checkUrl', 'checkTitle', 'heartbeat', 'getStatus']);

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  const handler = msg && Object.hasOwn(handlers, msg.type) ? handlers[msg.type] : null;
  const fromExtensionPage = sender.id === chrome.runtime.id && !sender.tab?.url?.startsWith('http')
    && (sender.url || '').startsWith(chrome.runtime.getURL(''));
  if (!handler || (!fromExtensionPage && !CONTENT_ALLOWED.has(msg.type))) {
    sendResponse({ ok: false, error: 'Tidak diizinkan.' });
    return false;
  }
  Promise.resolve(handler(msg))
    .then(sendResponse)
    .catch(err => sendResponse({ ok: false, error: String(err && err.message || err) }));
  return true;
});

// ---------- penjaga halaman chrome://extensions ----------

const GUARDED = [/^chrome:\/\/extensions/i, /^chrome:\/\/settings\/(extensions|reset)/i];

chrome.tabs.onUpdated.addListener(async (tabId, change) => {
  const url = change.url;
  if (!url || !GUARDED.some(re => re.test(url))) return;
  const { settings } = await getLocal();
  if (!settings.lockExtensionsPage || (await adminActive())) return;
  chrome.tabs.update(tabId, { url: `${BLOCK_PAGE}#ext|${url}` });
});

// ---------- siklus hidup ----------

chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  const { settings } = await chrome.storage.local.get('settings');
  if (!settings) await chrome.storage.local.set({ settings: defaultSettings() });
  await applyAll();
  chrome.alarms.create('tick', { periodInMinutes: 1 });
  if (reason === 'install') chrome.tabs.create({ url: chrome.runtime.getURL('src/pages/onboarding.html') });
});

chrome.runtime.onStartup.addListener(() => {
  chrome.alarms.create('tick', { periodInMinutes: 1 });
  applyAll();
});

// Tiap menit: hapus izin sementara yang kedaluwarsa & reset waktu layar saat ganti hari.
chrome.alarms.onAlarm.addListener(async alarm => {
  if (alarm.name !== 'tick') return;
  const d = await chrome.storage.local.get(['unlocks', 'appliedState', 'usage']);
  const unlocks = d.unlocks || {};
  const expired = Object.keys(unlocks).length !== Object.keys(pruneUnlocks(unlocks)).length;
  const newDay = !d.appliedState || d.appliedState.date !== today();
  if (newDay && d.usage && d.usage.date !== today()) {
    await chrome.storage.local.set({ usage: { date: today(), seconds: 0, bonusMinutes: 0 } });
  }
  if (expired || newDay) await applyAll();
});
