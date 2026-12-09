// Lê contas e movimentações de uma conexão (item) da Pluggy, no formato que o Life Control importa.
import { PluggyClient } from 'pluggy-sdk';
import { audit } from '@/lib/db';
export const dynamic = 'force-dynamic';

const pluggy = () => new PluggyClient({ clientId: process.env.CLIENT_ID!, clientSecret: process.env.CLIENT_SECRET! });

export async function GET(_req: Request, { params }: { params: { itemId: string } }) {
  const client = pluggy();
  const item = await client.fetchItem(params.itemId);
  const accounts = await client.fetchAccounts(params.itemId);
  const from = new Date(Date.now() - 365 * 86400000).toISOString().slice(0, 10);
  const result = [];
  for (const acc of accounts.results) {
    const all = [];
    for (let page = 1; ; page++) {
      const tx = await client.fetchTransactions(acc.id, { from, pageSize: 500, page });
      all.push(...tx.results);
      if (page >= tx.totalPages) break;
    }
    // No cartão, a Pluggy informa compras como valores positivos: invertemos para que despesa seja negativa.
    const sign = acc.type === 'CREDIT' ? -1 : 1;
    result.push({
      id: acc.id, name: acc.marketingName || acc.name, type: acc.type, subtype: acc.subtype, balance: acc.balance,
      creditLimit: acc.creditData?.creditLimit ?? null,
      transactions: all.map(t => ({ fitid: t.id, date: new Date(t.date).toISOString().slice(0, 10), amount: sign * t.amount, desc: t.description, payer: t.paymentData?.payer?.name ?? '' })),
    });
  }
  await audit('Sincronização Pluggy', `${item.connector?.name ?? params.itemId}: ${result.reduce((n, a) => n + a.transactions.length, 0)} movimentações lidas`);
  return Response.json({ institution: item.connector?.name, status: item.status, statusDetail: item.error?.message ?? '', lastSync: item.lastUpdatedAt, accounts: result });
}

// Desconectar a instituição: apaga o item na Pluggy (revoga o acesso).
export async function DELETE(_req: Request, { params }: { params: { itemId: string } }) {
  await pluggy().deleteItem(params.itemId);
  await audit('Instituição desconectada', params.itemId);
  return new Response(null, { status: 204 });
}
