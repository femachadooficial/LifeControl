// Exige login em todas as páginas e APIs, exceto a tela de login, o webhook da Pluggy, a API do n8n (que usa N8N_API_KEY) e o manifesto/ícones do app.
import { NextRequest, NextResponse } from 'next/server';
import { COOKIE, validSession } from './lib/auth';

export async function middleware(req: NextRequest) {
  if (await validSession(req.cookies.get(COOKIE)?.value)) return NextResponse.next();
  if (req.nextUrl.pathname.startsWith('/api/')) return NextResponse.json({ error: 'Sessão expirada' }, { status: 401 });
  const url = req.nextUrl.clone(); url.pathname = '/login'; url.search = '';
  return NextResponse.redirect(url);
}

export const config = { matcher: ['/((?!login|api/login|api/webhook|api/n8n|_next/static|_next/image|favicon.ico|manifest.webmanifest|icons/).*)'] };
