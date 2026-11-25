// P57: mã hóa đầu cuối cho "Góc riêng". Khóa tạo từ mật khẩu (PBKDF2-SHA256, 600.000 vòng) → AES-GCM 256-bit.
// Mật khẩu & khóa chỉ nằm trong bộ nhớ khi đang mở; trên máy và máy chủ đồng bộ chỉ có chuỗi đã mã hóa.
import { getSetting, setSetting, entriesByPrefix, put, del } from '../../core/db.js';

const enc = new TextEncoder();
const dec = new TextDecoder();
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const rand = (n) => crypto.getRandomValues(new Uint8Array(n));
const ITER = 600000;
const META = 'vaultMeta';
const PREFIX = 'vault:';

async function derive(pass, salt, iter) {
  const base = await crypto.subtle.importKey('raw', enc.encode(pass.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
export async function seal(key, obj) {
  const iv = rand(12);
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(obj)));
  return { iv: b64(iv), ct: b64(ct) };
}
export async function open(key, box) {
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(box.iv) }, key, unb64(box.ct));
  return JSON.parse(dec.decode(pt));
}

export const getMeta = () => getSetting(META);
async function newKey(pass) {
  const salt = rand(16);
  const key = await derive(pass, salt, ITER);
  return { key, meta: { v: 1, salt: b64(salt), iter: ITER, check: await seal(key, { ok: 'vault' }) } };
}
export async function createVault(pass) {
  const { key, meta } = await newKey(pass);
  await setSetting(META, meta);
  return key;
}
// Trả về khóa nếu đúng mật khẩu, null nếu sai.
export async function unlock(pass) {
  const m = await getMeta();
  if (!m) return null;
  const key = await derive(pass, unb64(m.salt), m.iter);
  try { return (await open(key, m.check))?.ok === 'vault' ? key : null; } catch { return null; }
}

export async function loadEntries(key) {
  const rows = await entriesByPrefix('settings', PREFIX);
  const out = [];
  for (const [k, box] of rows) {
    try { out.push({ ...(await open(key, box)), id: k.slice(PREFIX.length) }); } catch { /* bản ghi hỏng / khác khóa: bỏ qua */ }
  }
  return out.sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
}
export async function saveEntry(key, entry) {
  const id = entry.id ?? [...rand(8)].map((x) => x.toString(16).padStart(2, '0')).join('');
  const { id: _, ...data } = entry;
  await put('settings', await seal(key, data), PREFIX + id);
  return id;
}
export const deleteEntry = (id) => del('settings', PREFIX + id);

// Đổi mật khẩu: giải mã hết bằng khóa cũ, mã hóa lại bằng khóa mới.
export async function changePass(oldKey, newPass) {
  const all = await loadEntries(oldKey);
  const { key, meta } = await newKey(newPass);
  // mã hóa lại hết trong bộ nhớ trước, rồi mới ghi — giảm rủi ro dở dang
  const boxes = await Promise.all(all.map(async ({ id, ...data }) => [PREFIX + id, await seal(key, data)]));
  for (const [k, box] of boxes) await put('settings', box, k);
  await setSetting(META, meta);
  return key;
}
export async function wipeVault() {
  for (const [k] of await entriesByPrefix('settings', PREFIX)) await del('settings', k);
  await del('settings', META);
}
