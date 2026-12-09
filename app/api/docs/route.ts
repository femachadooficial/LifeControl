// Lista todos os documentos do app (os dois ambientes: demo_* e real_*).
import { pool, ready } from '@/lib/db';
export const dynamic = 'force-dynamic';

export async function GET() {
  await ready();
  const { rows } = await pool.query('SELECT id, body FROM lc_docs ORDER BY id');
  return Response.json({ docs: rows });
}
