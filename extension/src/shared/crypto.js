// Hash password orang tua dengan PBKDF2-SHA256 (WebCrypto). Password asli tidak pernah disimpan.

const ITERATIONS = 210000;

function toHex(buf) {
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

function fromHex(hex) {
  return new Uint8Array(hex.match(/../g).map(h => parseInt(h, 16)));
}

async function derive(password, salt, iterations) {
  const key = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256
  );
  return toHex(bits);
}

export async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return { salt: toHex(salt), iterations: ITERATIONS, hash: await derive(password, salt, ITERATIONS) };
}

export async function verifyPassword(password, record) {
  if (!record || !record.hash) return false;
  const got = await derive(String(password), fromHex(record.salt), record.iterations);
  // Perbandingan waktu-konstan.
  let diff = got.length ^ record.hash.length;
  for (let i = 0; i < got.length; i++) diff |= got.charCodeAt(i) ^ record.hash.charCodeAt(i);
  return diff === 0;
}

export function validateNewPassword(pw) {
  const p = String(pw || '');
  if (p.length < 6) return 'Password minimal 6 karakter.';
  if (p.length > 128) return 'Password terlalu panjang.';
  return '';
}
