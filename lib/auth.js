import crypto from 'node:crypto';
import { cookies } from 'next/headers';
const secret = () => process.env.ADMIN_KEY || 'dev-admin-key';
export const adminKeySet = () => !!process.env.ADMIN_KEY;
const sign = (v) => crypto.createHmac('sha256', secret() + '|lm').update(v).digest('hex');
export function makeToken(role = 'owner', user = 'owner') { const exp = Date.now() + 1000 * 60 * 60 * 24 * 14; const v = role + ':' + encodeURIComponent(user) + ':' + exp; return v + '.' + sign(v); }
export function checkToken(t) {
  if (!t) return false;
  const [v, s] = String(t).split('.');
  if (!v || !s) return false;
  const parts = v.split(':');
  const exp = Number(parts[parts.length - 1]);
  if (parts.length !== 3 || !(exp > Date.now()) || !['owner', 'editor'].includes(parts[0])) return false;
  const a = Buffer.from(sign(v)); const b = Buffer.from(s);
  if (!(a.length === b.length && crypto.timingSafeEqual(a, b))) return false;
  return { role: parts[0], user: decodeURIComponent(parts[1]) };
}
export function hashPw(pw, salt) { return crypto.scryptSync(String(pw), salt, 32).toString('hex'); }
export function pwOk(pw, salt, hash) { const a = Buffer.from(hashPw(pw, salt)); const b = Buffer.from(String(hash)); return a.length === b.length && crypto.timingSafeEqual(a, b); }
export function keyOk(k) {
  const a = crypto.createHash('sha256').update(String(k || '')).digest();
  const b = crypto.createHash('sha256').update(secret()).digest();
  return crypto.timingSafeEqual(a, b);
}
export async function isAdmin() { const c = await cookies(); return !!checkToken(c.get('lm_admin')?.value); }
