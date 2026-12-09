// Sessão assinada (HMAC-SHA256) em cookie HttpOnly. Funciona no middleware (Edge) e nas rotas (Node).
export const COOKIE = 'lc_session';
export const MAX_AGE = 60 * 60 * 24 * 30; // 30 dias

const enc = new TextEncoder();
async function key() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error('SESSION_SECRET ausente ou curto (mínimo 32 caracteres).');
  return crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');

export async function sign(value: string) { return hex(await crypto.subtle.sign('HMAC', await key(), enc.encode(value))); }

export async function createSession() {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
  return `${exp}.${await sign(String(exp))}`;
}

export async function validSession(token?: string) {
  if (!token) return false;
  const [exp, mac] = token.split('.');
  if (!exp || !mac || Number(exp) < Date.now() / 1000) return false;
  return safeEqual(mac, await sign(exp));
}

/** Comparação em tempo constante. */
export function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

export async function checkPassword(input: string) {
  const real = process.env.APP_PASSWORD;
  if (!real || real.length < 8) throw new Error('APP_PASSWORD ausente ou curta (mínimo 8 caracteres).');
  return safeEqual(await sign('pw:' + input), await sign('pw:' + real));
}
