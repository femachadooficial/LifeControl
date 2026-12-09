// Backup completo (todos os ambientes) em JSON, para download.
import { pool, ready } from '@/lib/db';
export const dynamic = 'force-dynamic';

export async function GET() {
  await ready();
  const { rows } = await pool.query('SELECT id, body, updated_at FROM lc_docs ORDER BY id');
  return new Response(JSON.stringify({ app: 'life-control', kind: 'server-backup', exportedAt: new Date().toISOString(), docs: rows }, null, 1), {
    headers: { 'Content-Type': 'application/json', 'Content-Disposition': `attachment; filename="life-control-servidor-${new Date().toISOString().slice(0, 10)}.json"` },
  });
}
