import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildRules, keywordPattern, PRIORITY } from '../extension/src/shared/rules.js';
import {
  defaultSettings, normalizeSettings, settingsForAge, normalizeDomain, normalizeChannel, profileForAge
} from '../extension/src/shared/defaults.js';

const BLOCK = 'chrome-extension://abc/src/pages/blocked.html';

// Simulasi sederhana mesin DNR: cari aturan main_frame dengan prioritas tertinggi yang cocok.
function host(u) { return new URL(u).hostname; }
function domainMatch(h, list) { return list.some(d => h === d || h.endsWith('.' + d)); }
function matches(rule, url, type = 'main_frame') {
  const c = rule.condition;
  if (c.resourceTypes && !c.resourceTypes.includes(type)) return false;
  const h = host(url);
  if (c.requestDomains && !domainMatch(h, c.requestDomains)) return false;
  if (c.excludedRequestDomains && domainMatch(h, c.excludedRequestDomains)) return false;
  if (c.regexFilter && !new RegExp(c.regexFilter, c.isUrlFilterCaseSensitive === false ? 'i' : '').test(url)) return false;
  return true;
}
function evaluate(rules, url) {
  const hit = rules.filter(r => r.action.type !== 'modifyHeaders' && matches(r, url))
    .sort((a, b) => b.priority - a.priority)[0];
  if (!hit) return { type: 'none' };
  const a = hit.action;
  if (a.type === 'redirect' && a.redirect.regexSubstitution) {
    const m = url.match(new RegExp(hit.condition.regexFilter, 'i'));
    const out = a.redirect.regexSubstitution.replace(/\\(\d)/g, (_, n) => m[Number(n)] ?? '');
    return { type: 'redirect', url: out };
  }
  if (a.type === 'redirect' && a.redirect.transform) {
    const u = new URL(url);
    for (const p of a.redirect.transform.queryTransform.addOrReplaceParams) u.searchParams.set(p.key, p.value);
    return { type: 'redirect', url: u.toString() };
  }
  return { type: a.type };
}

const anak = settingsForAge(8);
const rules = buildRules({ settings: anak, blockPageUrl: BLOCK });

test('id aturan unik & regex valid', () => {
  const ids = rules.map(r => r.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const r of rules) {
    assert.ok(Number.isInteger(r.priority) && r.priority >= 1);
    if (r.condition.regexFilter) {
      assert.doesNotThrow(() => new RegExp(r.condition.regexFilter));
      assert.ok(!/\(\?[=!<]/.test(r.condition.regexFilter), 'RE2 tidak mendukung lookaround');
    }
  }
  assert.ok(rules.filter(r => r.condition.regexFilter).length < 1000, 'batas aturan regex DNR');
});

test('YouTube Shorts dialihkan ke halaman tonton', () => {
  const r = evaluate(rules, 'https://www.youtube.com/shorts/AbC_123-x?feature=share');
  assert.deepEqual(r, { type: 'redirect', url: 'https://www.youtube.com/watch?v=AbC_123-x' });
  assert.equal(evaluate(rules, 'https://m.youtube.com/shorts/xyz').url, 'https://www.youtube.com/watch?v=xyz');
});

test('TikTok, Reels, situs dewasa, & media sosial diarahkan ke halaman blokir', () => {
  assert.equal(evaluate(rules, 'https://www.tiktok.com/@a/video/1').url, `${BLOCK}#shorts|https://www.tiktok.com/@a/video/1`);
  // Profil anak: Instagram diblokir seluruhnya; remaja: hanya Reels.
  assert.match(evaluate(rules, 'https://www.instagram.com/reels/abc/').url, /#social\|/);
  const remaja = buildRules({ settings: settingsForAge(15), blockPageUrl: BLOCK });
  assert.match(evaluate(remaja, 'https://www.instagram.com/reels/abc/').url, /#shorts\|/);
  assert.match(evaluate(remaja, 'https://web.facebook.com/reel/123').url, /#shorts\|/);
  assert.equal(evaluate(remaja, 'https://www.instagram.com/nasa/').type, 'none');
  assert.match(evaluate(rules, 'https://www.pornhub.com/').url, /#adult\|/);
  assert.match(evaluate(rules, 'https://discord.com/app').url, /#social\|/);
});

test('SafeSearch: tambah parameter sekali, tidak berulang', () => {
  const r = evaluate(rules, 'https://www.google.co.id/search?q=kucing');
  assert.equal(r.type, 'redirect');
  assert.match(r.url, /safe=active/);
  assert.deepEqual(evaluate(rules, r.url), { type: 'allow' });
  assert.deepEqual(evaluate(rules, 'https://www.google.com/maps'), { type: 'none' });
  assert.match(evaluate(rules, 'https://www.bing.com/search?q=a').url, /adlt=strict/);
  assert.match(evaluate(rules, 'https://duckduckgo.com/?q=a').url, /kp=1/);
});

test('kata kunci diblokir termasuk frasa dengan spasi ter-encode', () => {
  assert.match(evaluate(rules, 'https://www.google.com/search?q=slot+gacor&safe=active').url, /#keyword\|/);
  assert.match(evaluate(rules, 'https://www.youtube.com/results?search_query=SITUS%20SLOT').url, /#keyword\|/);
  assert.equal(evaluate(rules, 'https://www.google.com/search?q=slot+mesin+cuci&safe=active').type, 'allow');
  assert.ok(new RegExp(keywordPattern('poker online')).test('poker-online'));
});

test('header Mode Terbatas YouTube', () => {
  const h = rules.find(r => r.action.type === 'modifyHeaders');
  assert.equal(h.action.requestHeaders[0].value, 'Strict');
  const remaja = buildRules({ settings: settingsForAge(15), blockPageUrl: BLOCK });
  assert.equal(remaja.find(r => r.action.type === 'modifyHeaders').action.requestHeaders[0].value, 'Moderate');
  assert.equal(evaluate(remaja, 'https://discord.com/').type, 'none', 'remaja boleh media sosial');
});

test('mode daftar putih balita & izin sementara orang tua', () => {
  const balita = settingsForAge(4);
  const r1 = buildRules({ settings: balita, blockPageUrl: BLOCK });
  assert.match(evaluate(r1, 'https://www.wikipedia.org/').url, /#notallowed\|/);
  assert.equal(evaluate(r1, 'https://www.youtubekids.com/').type, 'none');
  const r2 = buildRules({ settings: balita, blockPageUrl: BLOCK, unlocked: ['wikipedia.org', 'discord.com'] });
  assert.equal(evaluate(r2, 'https://id.wikipedia.org/wiki/Kucing').type, 'none');
  assert.equal(evaluate(r2, 'https://discord.com/').type, 'none');
});

test('waktu habis memblokir situs hiburan saja', () => {
  const r = buildRules({ settings: anak, blockPageUrl: BLOCK, timeExceeded: true });
  assert.match(evaluate(r, 'https://www.youtube.com/watch?v=a').url, /#time\|/);
  assert.equal(evaluate(r, 'https://www.wikipedia.org/').type, 'none');
  assert.ok(Math.max(...r.map(x => x.priority)) === PRIORITY.time);
});

test('normalisasi pengaturan', () => {
  const s = normalizeSettings({
    customBlocklist: ['https://www.Contoh.com/a?b', 'bukan domain', 'contoh.com'],
    ytBlockedChannels: ['@Upin', 'https://www.youtube.com/@Ipin.Official/videos', 'UCaaaaaaaaaaaaaaaaaaaaaa', 'x'],
    keywords: 'Judi\n  slot   gacor \nab',
    dailyLimitMinutes: '-5',
    youtubeRestrict: 'aneh',
    hideShorts: 'ya'
  });
  assert.deepEqual(s.customBlocklist, ['contoh.com']);
  assert.deepEqual(s.ytBlockedChannels, ['@upin', '@ipin.official', 'UCaaaaaaaaaaaaaaaaaaaaaa']);
  assert.deepEqual(s.keywords, ['judi', 'slot gacor']);
  assert.equal(s.dailyLimitMinutes, 0);
  assert.equal(s.youtubeRestrict, 'strict');
  assert.equal(s.hideShorts, true);
  assert.equal(normalizeDomain('localhost'), '');
  assert.equal(normalizeChannel('@a'), '');
});

test('profil umur', () => {
  assert.equal(profileForAge(3).id, 'balita');
  assert.equal(profileForAge(9).id, 'anak');
  assert.equal(profileForAge(12).id, 'praremaja');
  assert.equal(profileForAge(40).id, 'remaja');
  for (const age of [2, 7, 11, 16]) {
    const s = settingsForAge(age);
    assert.ok(s.hideShorts && s.hideVoiceSearch && s.blockMicrophone && s.safeSearch && s.blockAdult);
  }
  assert.deepEqual(Object.keys(defaultSettings()).sort(), Object.keys(normalizeSettings({})).sort());
});

test('kata kunci di judul halaman', async () => {
  const { findKeyword } = await import('../extension/src/shared/rules.js');
  const kws = settingsForAge(8).keywords;
  assert.equal(findKeyword('BOKEP Terbaru - Situs X', kws), 'bokep');
  assert.equal(findKeyword('Daftar Slot  Gacor hari ini', kws), 'slot gacor');
  assert.equal(findKeyword('Situs-Slot resmi', kws), 'situs slot');
  assert.equal(findKeyword('Belajar Matematika Kelas 3 - YouTube', kws), '');
  assert.equal(findKeyword('Diskon 100% hari ini', kws), '', 'tanda % tidak membuat error');
  assert.equal(findKeyword('https://x.com/?q=slot%20gacor', kws), 'slot gacor');
});

test('kata tersembunyi YouTube dinormalisasi', () => {
  const s = normalizeSettings({ ytHiddenWords: 'Anomali\n anomaly \nab\nanomaly' });
  assert.deepEqual(s.ytHiddenWords, ['anomali', 'anomaly']);
  assert.ok(defaultSettings().ytHiddenWords.includes('anomali') && defaultSettings().ytHiddenWords.includes('slot gacor'));
  assert.equal(defaultSettings().ytAllowedChannels.length, 6);
  // Pengaturan tersimpan tidak ditimpa daftar bawaan.
  assert.deepEqual(normalizeSettings({ ytHiddenWords: [], ytAllowedChannels: [] }).ytAllowedChannels, []);
});

test('filter bahasa dinormalisasi', () => {
  assert.equal(defaultSettings().ytPrimaryLang, 'id');
  assert.deepEqual(defaultSettings().ytLangs, ['en']);
  assert.equal(defaultSettings().ytLangFilter, false);
  // Migrasi ≤ v0.9: Indonesia jadi bahasa utama, sisanya bahasa tambahan.
  const s = normalizeSettings({ ytLangs: ['ID', 'zh-Hant', 'en', 'x', 'english', 'en'], ytLangFilter: 1 });
  assert.equal(s.ytPrimaryLang, 'id');
  assert.deepEqual(s.ytLangs, ['zh', 'en']);
  assert.equal(s.ytLangFilter, true);
  assert.equal(normalizeSettings({ ytLangs: ['ja', 'en'] }).ytPrimaryLang, 'ja');
  assert.deepEqual(normalizeSettings({ ytLangs: [] }).ytLangs, []);
  // Bahasa utama tidak diulang di daftar tambahan; kode aneh = tidak ada.
  assert.deepEqual(normalizeSettings({ ytPrimaryLang: 'EN-us', ytLangs: ['en', 'id'] }).ytLangs, ['id']);
  assert.equal(normalizeSettings({ ytPrimaryLang: 'bahasa' }).ytPrimaryLang, '');
});

test('klik iklan diblokir, iklan di halaman lain tidak disentuh', () => {
  const url = 'https://www.googleadservices.com/pagead/aclk?sa=L&ai=abc&adurl=https://allofapk.com/';
  assert.match(evaluate(rules, url).url, /#ads\|https:\/\/www\.googleadservices\.com/);
  assert.match(evaluate(rules, 'https://ad.doubleclick.net/ddm/clk/123').url, /#ads\|/);
  assert.ok(!rules.some(r => r.action.type !== 'modifyHeaders' && matches(r, 'https://ad.doubleclick.net/ddm/ad/123', 'sub_frame')), 'iframe iklan tidak diblokir');
  const off = buildRules({ settings: { ...anak, hideAds: false }, blockPageUrl: BLOCK });
  assert.equal(evaluate(off, url).type, 'none');
  assert.equal(settingsForAge(15).hideAds, true);
});

test('beranda pilihan: topik dinormalisasi, video per channel', () => {
  const s = normalizeSettings({ ytHomeTopics: '🎵  Lagu anak\nx\n🎵 Lagu anak\nSains', ytHomeVideosPerChannel: '8' });
  assert.deepEqual(s.ytHomeTopics, ['🎵 Lagu anak', 'Sains']);
  assert.equal(s.ytHomeVideosPerChannel, 8);
  assert.equal(normalizeSettings({ ytHomeVideosPerChannel: 7 }).ytHomeVideosPerChannel, 0);
  assert.ok(defaultSettings().ytHomeTopics.length > 0);
});

test('channel favorit & blokir: migrasi dari daftar lama', () => {
  const white = normalizeSettings({ ytChannelWhitelist: true, ytChannels: ['@upin'], ytRecommendedChannels: ['@coco'] });
  assert.deepEqual(white.ytAllowedChannels, ['@upin', '@coco']);
  assert.deepEqual(white.ytBlockedChannels, []);
  assert.ok(!('ytChannels' in white) && !('ytRecommendedChannels' in white));
  const black = normalizeSettings({ ytChannelWhitelist: false, ytChannels: ['@jahat'], ytRecommendedChannels: ['@coco'] });
  assert.deepEqual(black.ytAllowedChannels, ['@coco']);
  assert.deepEqual(black.ytBlockedChannels, ['@jahat']);
  // Channel di kedua daftar: blokir menang.
  const both = normalizeSettings({ ytAllowedChannels: ['@aman', '@bahaya'], ytBlockedChannels: ['@bahaya'] });
  assert.deepEqual(both.ytAllowedChannels, ['@aman']);
});

test('video pendek: batas durasi per umur & dinormalisasi', () => {
  assert.equal(settingsForAge(4).ytMinSeconds, 60);
  assert.equal(settingsForAge(15).ytMinSeconds, 0);
  assert.equal(normalizeSettings({ ytMinSeconds: '90' }).ytMinSeconds, 90);
  assert.equal(normalizeSettings({ ytMinSeconds: -5 }).ytMinSeconds, 0);
});
