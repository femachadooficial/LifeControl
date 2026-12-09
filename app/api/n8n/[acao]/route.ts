// API de leitura para automações (n8n). Não usa o login do navegador:
// exige o cabeçalho  x-api-key: <N8N_API_KEY>  (variável de ambiente, só no servidor).
//   GET /api/n8n/alunos                → alunos com WhatsApp normalizado
//   GET /api/n8n/mensalidades?dias=3   → mensalidades em aberto que vencem em até N dias ou estão atrasadas
// Opcional: ?ambiente=demo para testar com o ambiente de demonstração (padrão: real).
import { pool, ready } from '@/lib/db';
import { safeEqual } from '@/lib/auth';
export const dynamic = 'force-dynamic';

type Student = { id: string; name: string; phone?: string; whatsapp?: string; email?: string; status?: string; plan?: string; fee?: number; dueDay?: number; start?: string; end?: string };
type Tx = { kind?: string; studentId?: string; refMonth?: string; date?: string; status?: string; amount?: number };

const TZ = 'America/Sao_Paulo';
const pad = (n: number) => String(n).padStart(2, '0');
function todaySP() { return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); }
function addMonths(ym: string, n: number) { const [y, m] = ym.split('-').map(Number); const d = new Date(Date.UTC(y, m - 1 + n, 1)); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`; }
function dim(ym: string) { const [y, m] = ym.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
function diffDays(a: string, b: string) { return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000); }
function dueDate(st: Student, ym: string) { const day = Math.min(Math.max(Number(st.dueDay) || 10, 1), dim(ym)); return `${ym}-${pad(day)}`; }

/** Só dígitos, com DDI 55 quando o número for brasileiro sem DDI. */
function waNumber(raw?: string) {
  let d = String(raw || '').replace(/\D/g, '');
  if (!d) return '';
  if (d.startsWith('0')) d = d.replace(/^0+/, '');
  if (d.length === 10 || d.length === 11) d = '55' + d;
  return d;
}

async function authorized(req: Request) {
  const key = process.env.N8N_API_KEY;
  if (!key || key.length < 24) return false;
  const got = req.headers.get('x-api-key') || '';
  return safeEqual(got, key);
}

async function load(env: string, months: string[]) {
  await ready();
  const ids = [`${env}_students`, `${env}_settings`, ...months.map(m => `${env}_tx_${m}`)];
  const { rows } = await pool.query('SELECT id, body FROM lc_docs WHERE id = ANY($1)', [ids]);
  const by: Record<string, any> = Object.fromEntries(rows.map(r => [r.id, r.body]));
  const students: Student[] = by[`${env}_students`]?.v || [];
  const settings = by[`${env}_settings`]?.v || {};
  const tx: Tx[] = months.flatMap(m => by[`${env}_tx_${m}`]?.items || []);
  return { students, settings, tx };
}

function expected(st: Student, ym: string) {
  const mStart = `${ym}-01`, mEnd = `${ym}-${pad(dim(ym))}`;
  if (st.start && st.start > mEnd) return 0;
  if (st.end && st.end < mStart) return 0;
  if (st.status !== 'ativo') return 0;
  if (st.plan === 'avulsa') return 0; // pagamento por aula: valor depende das aulas dadas, fica fora do lembrete automático
  return Number(st.fee) || 0;
}

export async function GET(req: Request, { params }: { params: { acao: string } }) {
  if (!(await authorized(req))) return Response.json({ error: 'não autorizado' }, { status: 401 });
  const url = new URL(req.url);
  const env = url.searchParams.get('ambiente') === 'demo' ? 'demo' : 'real';
  const today = todaySP(), cur = today.slice(0, 7);
  const months = [addMonths(cur, -2), addMonths(cur, -1), cur, addMonths(cur, 1)];
  const { students, settings, tx } = await load(env, months);

  if (params.acao === 'alunos') {
    const list = students.filter(s => url.searchParams.get('todos') === '1' || s.status === 'ativo').map(s => ({
      id: s.id, nome: s.name, primeiroNome: String(s.name || '').trim().split(/\s+/)[0] || '',
      whatsapp: waNumber(s.whatsapp || s.phone), email: s.email || '', status: s.status, plano: s.plan,
      mensalidade: Number(s.fee) || 0, diaVencimento: Number(s.dueDay) || 10,
    }));
    return Response.json({ hoje: today, ambiente: env, alunos: list });
  }

  if (params.acao === 'mensalidades') {
    const dias = Math.min(Math.max(Number(url.searchParams.get('dias') ?? settings.leadDays ?? 3), 0), 31);
    const paid = (sid: string, ym: string) => tx.filter(t => t.kind === 'income' && t.studentId === sid && (t.refMonth || String(t.date || '').slice(0, 7)) === ym && t.status !== 'previsto').reduce((a, t) => a + (Number(t.amount) || 0), 0);
    const out: any[] = [];
    for (const st of students.filter(s => s.status === 'ativo')) {
      for (const ym of [addMonths(cur, -1), cur, addMonths(cur, 1)]) {
        const exp = expected(st, ym); if (exp <= 0) continue;
        const pg = paid(st.id, ym), restante = Math.round((exp - pg) * 100) / 100;
        if (restante <= 0.009) continue;
        const venc = dueDate(st, ym), d = diffDays(today, venc);
        if (d > dias) continue; // ainda longe do vencimento
        out.push({
          alunoId: st.id, nome: st.name, primeiroNome: String(st.name || '').trim().split(/\s+/)[0] || '',
          whatsapp: waNumber(st.whatsapp || st.phone), email: st.email || '',
          mesReferencia: ym, vencimento: venc, valor: exp, pago: pg, restante,
          situacao: d < 0 ? 'atrasado' : d === 0 ? 'vence_hoje' : 'a_vencer',
          diasParaVencer: Math.max(d, 0), diasAtraso: Math.max(-d, 0),
        });
      }
    }
    out.sort((a, b) => a.vencimento.localeCompare(b.vencimento));
    return Response.json({ hoje: today, ambiente: env, antecedenciaDias: dias, mensalidades: out });
  }

  return Response.json({ error: 'ação desconhecida' }, { status: 404 });
}
