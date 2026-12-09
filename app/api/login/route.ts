import { NextResponse } from 'next/server';
import { COOKIE, MAX_AGE, checkPassword, createSession } from '@/lib/auth';

const attempts = new Map<string, { n: number; until: number }>();

export async function POST(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  const a = attempts.get(ip);
  if (a && a.until > Date.now()) return NextResponse.redirect(new URL('/login?erro=bloqueado', req.url), 303);
  const form = await req.formData();
  const ok = await checkPassword(String(form.get('senha') || ''));
  if (!ok) {
    const n = (a?.n || 0) + 1;
    attempts.set(ip, { n, until: n >= 5 ? Date.now() + 15 * 60 * 1000 : 0 });
    return NextResponse.redirect(new URL('/login?erro=senha', req.url), 303);
  }
  attempts.delete(ip);
  const res = NextResponse.redirect(new URL('/', req.url), 303);
  res.cookies.set(COOKIE, await createSession(), { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: MAX_AGE });
  return res;
}
