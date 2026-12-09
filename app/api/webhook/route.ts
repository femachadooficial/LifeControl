// Webhook da Pluggy: avisos de novas movimentações e falhas de sincronização.
// Cadastre https://SEU-DOMINIO/api/webhook no painel da Pluggy.
import { audit } from '@/lib/db';

export async function POST(req: Request) {
  const event = await req.json().catch(() => ({}));
  if (typeof event?.event === 'string') await audit('Webhook Pluggy', `${event.event} · item ${String(event.itemId ?? '').slice(0, 64)}`);
  return Response.json({ ok: true });
}
