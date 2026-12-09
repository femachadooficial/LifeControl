// Grava ou apaga um documento. O id segue o formato do app: <ambiente>_<tabela>.
import { pool, ready, audit } from '@/lib/db';

const ID = /^(demo|real)_[A-Za-z0-9_-]{1,60}$/;
const MAX = 2 * 1024 * 1024; // 2 MB por documento

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  if (!ID.test(params.id)) return Response.json({ error: 'id inválido' }, { status: 400 });
  const text = await req.text();
  if (text.length > MAX) return Response.json({ error: 'documento grande demais' }, { status: 413 });
  let body: unknown; try { body = JSON.parse(text); } catch { return Response.json({ error: 'JSON inválido' }, { status: 400 }); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return Response.json({ error: 'corpo deve ser um objeto' }, { status: 400 });
  await ready();
  await pool.query(
    'INSERT INTO lc_docs (id, body, updated_at) VALUES ($1, $2, now()) ON CONFLICT (id) DO UPDATE SET body = EXCLUDED.body, updated_at = now()',
    [params.id, body],
  );
  return Response.json({ ok: true });
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  if (!ID.test(params.id)) return Response.json({ error: 'id inválido' }, { status: 400 });
  await ready();
  await pool.query('DELETE FROM lc_docs WHERE id = $1', [params.id]);
  await audit('Documento excluído', params.id);
  return Response.json({ ok: true });
}
