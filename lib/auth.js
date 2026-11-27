import crypto from 'node:crypto';
import { cookies } from 'next/headers';
const secret = () => process.env.ADMIN_KEY || 'dev-admin-key';
export const adminKeySet = () => !!process.env.ADMIN_KEY;
const sign = (v) => crypto.createHmac('sha256', secret() + '|lm').update(v).digest('hex');
export function makeToken() { const exp = Date.now() + 1000 * 60 * 60 * 24 * 14; const v = String(exp); return v + '.' + sign(v); }
export function checkToken(t) {
  if (!t) return false;
  const [v, s] = String(t).split('.');
  if (!v || !s || Number(v) < Date.now()) return false;
  const a = Buffer.from(sign(v)); const b = Buffer.from(s);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
export function keyOk(k) {
  const a = crypto.createHash('sha256').update(String(k || '')).digest();
  const b = crypto.createHash('sha256').update(secret()).digest();
  return crypto.timingSafeEqual(a, b);
}
export async function isAdmin() { const c = await cookies(); return checkToken(c.get('lm_admin')?.value); }
