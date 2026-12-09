/* LIFE CONTROL — páginas: Visão geral, Financeiro, Contas bancárias, Meus alunos. */
'use strict';
const V = {}, ACT = {};
const S = { route: 'visao', tab: {}, ym: U.curYM(), q: {}, view: { personal: 'semana', geral: 'mes' }, date: U.today() };
const D = () => Store.d;
const save = (...t) => Store.touch(...t);
const e = U.esc;
const rerender = () => App.render();

/* ═════════════ VISÃO GERAL ═════════════ */
V.visao = () => {
  const k = S.ym, cur = U.curYM(), d = D();
  const bal = Dom.balances(), mt = Dom.monthTotals(k), prevT = Dom.monthTotals(U.addMonths(k, -1));
  const studs = Dom.studentsActive();
  const pays = studs.map(s => ({ s, p: Dom.payStatus(s, k) }));
  const pendingStud = U.sum(pays, x => x.p.remaining);
  const beatPending = k === cur ? Math.max(0, (Number(d.settings.beatSalary) || 0) - mt.beat) : 0;
  const bills = Dom.upcomingBills();
  const lessons = Dom.monthLessons(k);
  const done = lessons.filter(Dom.isDone).length, remaining = lessons.filter(l => l.status === 'agendada' && l.date >= U.today()).length;
  const hours = U.sum(lessons.filter(Dom.isDone), l => l.duration) / 60;
  const perHour = hours ? mt.personal / hours : 0;
  const proj = Dom.projection(6);
  const hist = Dom.netWorthHistory(12);
  const delta = (a, b) => b ? `${a >= b ? '+' : ''}${U.pct((a - b) / Math.abs(b) * 100)} vs mês anterior` : 'sem base anterior';
  const kp = (k_, v, s, tone, go) => `<div class="kpi" ${go ? `data-go="${go}" data-act="go" role="button" tabindex="0"` : ''}><div class="k">${e(k_)}</div><div class="v ${tone || ''}">${v}</div><div class="s">${e(s)}</div></div>`;
  // 6 meses receitas x despesas
  const months6 = [...Array(6)].map((_, i) => U.addMonths(k, i - 5));
  const t6 = months6.map(Dom.monthTotals);
  // distribuição de gastos
  const spent = {}; Dom.txMonth(k).filter(t => t.kind === 'expense' && Dom.confirmed(t)).forEach(t => spent[t.categoryId] = (spent[t.categoryId] || 0) + t.amount);
  const dist = Object.entries(spent).map(([id, v]) => ({ label: Dom.catName(id), v })).sort((a, b) => b.v - a.v).slice(0, 7);
  // próximos compromissos
  const upcoming = agendaItems(U.today(), U.addDays(U.today(), 7)).filter(x => x.date > U.today() || (x.date === U.today() && (x.end || x.time || '23:59') >= U.fromMin(new Date().getHours() * 60 + new Date().getMinutes()))).slice(0, 7);
  const proj3 = proj[3], proj6 = proj[6];
  const comp = [['Receitas', mt.income, prevT.income, 'pos'], ['Despesas', mt.expense, prevT.expense, 'neg'], ['Saldo líquido', mt.net, prevT.net, ''], ['The Beat', mt.beat, prevT.beat, ''], ['Alunos', mt.personal, prevT.personal, '']];
  const hello = (() => { const h = new Date().getHours(); return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'; })();
  return `
  <div class="row between">
    <div><div style="font-size:20px;font-weight:600;letter-spacing:-.02em">${hello}${d.settings.ownerName ? ', ' + e(U.firstName(d.settings.ownerName)) : ''}</div><div class="muted" style="font-size:13px">${e(U.DOW[new Date().getDay()])}, ${U.fdate(U.today())} · visão de ${e(U.monthLabel(k))}</div></div>
    ${monthNav()}
  </div>
  <div class="kpis">
    ${kp('Saldo total das contas', U.money(bal.total), bal.cards ? `Cartões: ${U.money(bal.cards)}` : 'Contas e investimentos', '', 'contas')}
    ${kp('Receita mensal', U.money(mt.income), delta(mt.income, prevT.income), 'pos', 'financeiro')}
    ${kp('Despesas mensais', U.money(mt.expense), delta(mt.expense, prevT.expense), 'neg', 'financeiro')}
    ${kp('Saldo líquido mensal', U.money(mt.net), mt.income ? `${U.pct(mt.net / mt.income * 100)} da receita` : '—', mt.net >= 0 ? 'pos' : 'neg')}
    ${kp('Recebimentos The Beat', U.money(mt.beat), beatPending ? `Falta receber ${U.money(beatPending)}` : 'Recebido no mês', '', 'beat')}
    ${kp('Recebimentos dos alunos', U.money(mt.personal), `${pays.filter(x => x.p.status === 'pago').length} de ${pays.filter(x => x.p.expected > 0).length} pagos`, '', 'alunos')}
    ${kp('Pendente de recebimento', U.money(pendingStud + beatPending), `${pays.filter(x => x.p.status === 'atrasado').length} aluno(s) em atraso`, pays.some(x => x.p.status === 'atrasado') ? 'neg' : 'warn', 'alunos')}
    ${kp('Contas a vencer', U.money(U.sum(bills, b => b.amount)), bills.length ? `${bills.length} conta(s) nos próximos ${d.settings.billLeadDays} dias` : 'Nada nos próximos dias', bills.some(b => b.overdue) ? 'neg' : '', 'financeiro:recorrentes')}
  </div>
  <div class="kpis">
    ${kp('Alunos ativos', String(studs.length), `${d.students.filter(s => s.status === 'pausado').length} pausado(s)`, '', 'alunos')}
    ${kp('Aulas realizadas no mês', String(done), `${U.fnum(hours)} h de atendimento`, '', 'agenda-personal')}
    ${kp('Aulas restantes', String(remaining), `${lessons.length} programadas no mês`, '', 'agenda-personal')}
    ${kp('Valor médio por hora', perHour ? U.money(perHour) : '—', 'Recebido de alunos ÷ horas realizadas')}
  </div>
  <div class="g g-main">
    <div class="g">
      <div class="card"><div class="card-h"><h3>Receitas versus despesas</h3><div class="legend"><span><i style="background:var(--pos)"></i>Receitas</span><span><i style="background:var(--neg)"></i>Despesas</span></div></div>
        ${UI.bars(months6.map(U.monthShort), [{ name: 'Receitas', color: 'var(--pos)', values: t6.map(t => t.income) }, { name: 'Despesas', color: 'var(--neg)', values: t6.map(t => t.expense) }])}</div>
      <div class="card"><div class="card-h"><h3>Evolução patrimonial</h3><span class="sub">Linha tracejada: projeção dos próximos 6 meses</span></div>
        ${UI.line([...hist.map(h => ({ label: U.monthShort(h.k), v: h.v })), ...proj.slice(1).map(p => ({ label: U.monthShort(p.k), v: p.balance }))], { dashedFrom: hist.length - 1 })}</div>
    </div>
    <div class="g" style="align-content:start">
      <div class="card"><div class="card-h"><h3>Próximos compromissos</h3><button class="btn ghost sm" data-act="go" data-go="agenda-geral">Ver agenda</button></div>
        ${upcoming.length ? `<div class="list">${upcoming.map(x => `<div class="li"><span style="width:8px;height:8px;border-radius:50%;background:${x.color};flex:none"></span><div class="grow"><div class="t">${e(x.title)}</div><div class="d">${x.date === U.today() ? 'Hoje' : e(U.DOW_S[U.parse(x.date).getDay()] + ' ' + U.fdateS(x.date))}${x.time ? ' · ' + e(x.time) : ''}</div></div></div>`).join('')}</div>` : UI.empty('Nenhum compromisso nos próximos 7 dias.')}</div>
      <div class="card"><div class="card-h"><h3>Mensalidades de ${e(U.MONTHS[Number(k.slice(5)) - 1])}</h3><button class="btn ghost sm" data-act="go" data-go="alunos">Alunos</button></div>
        ${pays.filter(x => x.p.expected > 0).length ? `<div class="list">${pays.filter(x => x.p.expected > 0).sort((a, b) => ['atrasado', 'parcial', 'proximo', 'pendente', 'pago'].indexOf(a.p.status) - ['atrasado', 'parcial', 'proximo', 'pendente', 'pago'].indexOf(b.p.status)).slice(0, 6).map(({ s, p }) => `<div class="li click" data-act="openStudent" data-id="${s.id}">${UI.avatar(s)}<div class="grow"><div class="t">${e(s.name)}</div><div class="d">Vence ${U.fdateS(p.due)} · ${U.money(p.expected)}</div></div>${UI.payPill(p.status)}</div>`).join('')}</div>` : UI.empty('Cadastre alunos para acompanhar as mensalidades.', `<button class="btn sm" data-act="newStudent">${I('plus')} Novo aluno</button>`)}</div>
      <div class="card"><div class="card-h"><h3>Contas próximas do vencimento</h3></div>
        ${bills.length ? `<div class="list">${bills.slice(0, 5).map(b => `<div class="li"><div class="grow"><div class="t">${e(b.desc)}</div><div class="d ${b.overdue ? 'neg' : ''}">${b.overdue ? 'Venceu' : 'Vence'} em ${U.fdate(b.date)}</div></div><span class="num neg">${U.money(b.amount)}</span>${b.type === 'rec' ? `<button class="btn sm" data-act="payRec" data-id="${b.id}" data-k="${b.k}">Pagar</button>` : `<button class="btn sm" data-act="confirmTx" data-id="${b.id}">Pagar</button>`}</div>`).join('')}</div>` : UI.empty('Nenhuma conta nos próximos dias.')}</div>
    </div>
  </div>
  <div class="g g3">
    <div class="card"><div class="card-h"><h3>Distribuição de gastos</h3><span class="sub">${e(U.monthLabel(k))}</span></div>${UI.hbars(dist, mt.expense)}</div>
    <div class="card"><div class="card-h"><h3>Comparação mensal</h3><span class="sub">${e(U.monthShort(k))} vs ${e(U.monthShort(U.addMonths(k, -1)))}</span></div>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th></th><th class="r">Atual</th><th class="r">Anterior</th><th class="r">Variação</th></tr></thead><tbody>${comp.map(([l, a, b, t]) => `<tr><td>${l}</td><td class="r ${t}">${U.money0(a)}</td><td class="r muted">${U.money0(b)}</td><td class="r ${a - b >= 0 ? (t === 'neg' ? 'neg' : 'pos') : (t === 'neg' ? 'pos' : 'neg')}">${a - b >= 0 ? '+' : ''}${U.money0(a - b)}</td></tr>`).join('')}</tbody></table></div></div>
    <div class="card"><div class="card-h"><h3>Projeção financeira</h3><button class="btn ghost sm" data-act="go" data-go="metas">Planejamento</button></div>
      ${[['Fim deste mês', proj[0]], ['Em 3 meses', proj3], ['Em 6 meses', proj6]].map(([l, p]) => `<div class="stat-line"><span class="fg2">${l}</span><span class="num ${p.balance >= 0 ? '' : 'neg'}">${U.money(p.balance)}</span></div>`).join('')}
      <div class="note" style="margin-top:8px">Considera mensalidades dos alunos ativos, salário da The Beat, contas fixas, parcelas e a média de gastos variáveis dos últimos 3 meses.</div></div>
  </div>`;
};
function monthNav() { return `<div class="row" style="gap:6px"><button class="btn icon sm" data-act="ymPrev" aria-label="Mês anterior">${I('left')}</button><div class="num" style="min-width:118px;text-align:center;font-size:13px">${e(U.monthLabel(S.ym))}</div><button class="btn icon sm" data-act="ymNext" aria-label="Próximo mês">${I('right')}</button>${S.ym !== U.curYM() ? `<button class="btn sm ghost" data-act="ymToday">Hoje</button>` : ''}</div>`; }
ACT.ymPrev = () => { S.ym = U.addMonths(S.ym, -1); rerender(); };
ACT.ymNext = () => { S.ym = U.addMonths(S.ym, 1); rerender(); };
ACT.ymToday = () => { S.ym = U.curYM(); rerender(); };

/* Itens de agenda consolidados (usado em vários módulos) */
function agendaItems(from, to, cats) {
  const d = D(), res = []; const on = c => !cats || cats.includes(c);
  if (on('personal')) Dom.lessonsRange(from, to).forEach(l => { const st = Dom.student(l.studentId); res.push({ id: l.key, type: 'lesson', cat: 'personal', color: EVENT_CATS.personal.color, title: `${l.kind === 'reposicao' ? 'Reposição · ' : ''}${st ? st.name : 'Aluno'}`, date: l.date, time: l.time, end: U.fromMin(U.toMin(l.time) + l.duration), lesson: l, cx: Dom.isCancelled(l), done: Dom.isDone(l) }); });
  let dt = from; while (dt <= to) {
    const dow = U.parse(dt).getDay();
    if (on('beat')) (d.beat.shifts || []).forEach(sh => { if (Number(sh.dow) === dow) res.push({ id: 'sh' + sh.id + dt, type: 'shift', cat: 'beat', color: EVENT_CATS.beat.color, title: 'Trabalho na The Beat', date: dt, time: sh.start, end: sh.end }); });
    dt = U.addDays(dt, 1);
  }
  d.events.forEach(ev => { if (ev.date >= from && ev.date <= to && on(ev.category)) res.push({ id: ev.id, type: 'event', cat: ev.category, color: (EVENT_CATS[ev.category] || EVENT_CATS.pessoal).color, title: ev.title, date: ev.date, time: ev.allDay ? '' : ev.start, end: ev.end, ev }); });
  if (on('financeiro')) {
    let k = U.ym(from); while (k <= U.ym(to)) { d.recurrences.filter(r => r.kind === 'expense' && Dom.recurrenceDue(r, k)).forEach(r => { const dd = Dom.recDate(r, k); if (dd >= from && dd <= to) res.push({ id: 'rc' + r.id + k, type: 'bill', cat: 'financeiro', color: EVENT_CATS.financeiro.color, title: `Vencimento: ${r.desc}`, date: dd, time: '', done: !!Dom.recPaid(r, k), rec: r, k }); }); k = U.addMonths(k, 1); }
  }
  return res.sort((a, b) => (a.date + (a.time || '00:00')).localeCompare(b.date + (b.time || '00:00')));
}

/* ═════════════ FINANCEIRO ═════════════ */
V.financeiro = () => {
  const tab = S.tab.financeiro || 'lancamentos';
  const pm = Dom.pendingMatches().length;
  const tabs = [['lancamentos', 'Lançamentos'], ['recorrentes', 'Contas fixas e recorrentes'], ['conciliacao', `Conciliação${pm ? ` (${pm})` : ''}`], ['categorias', 'Categorias e orçamento']];
  return `<div class="tabs" role="tablist">${tabs.map(([id, l]) => `<button role="tab" aria-selected="${tab === id}" data-act="tab" data-page="financeiro" data-tab="${id}">${e(l)}</button>`).join('')}</div>${({ lancamentos: finTx, recorrentes: finRec, conciliacao: finRecon, categorias: finCats })[tab]()}`;
};
ACT.tab = el => { S.tab[el.dataset.page] = el.dataset.tab; rerender(); };

function finTx() {
  const d = D(), k = S.ym, q = S.q.tx || {};
  let list = Dom.txMonth(k);
  if (q.s) { const n = U.norm(q.s); list = list.filter(t => U.norm(`${t.desc} ${t.payer} ${Dom.catName(t.categoryId)} ${t.studentId ? (Dom.student(t.studentId) || {}).name : ''}`).includes(n)); }
  if (q.kind) list = list.filter(t => t.kind === q.kind);
  if (q.cat) list = list.filter(t => t.categoryId === q.cat);
  if (q.acc) list = list.filter(t => t.accountId === q.acc);
  if (q.st) list = list.filter(t => (q.st === 'previsto' ? t.status === 'previsto' : t.status !== 'previsto'));
  list = list.sort((a, b) => b.date.localeCompare(a.date));
  const inc = U.sum(list.filter(t => t.kind === 'income'), t => t.amount), exp = U.sum(list.filter(t => t.kind === 'expense'), t => t.amount);
  const sign = t => t.kind === 'income' || t.dir === 'in' ? 1 : -1;
  return `
  <div class="row between">${monthNav()}<div class="row"><button class="btn" data-act="newTransfer">${I('swap')} Transferência</button><button class="btn primary" data-act="newTx">${I('plus')} Novo lançamento</button></div></div>
  <div class="toolbar">
    <input class="inp search" id="q_tx_s" placeholder="Pesquisar descrição, pagador, categoria" value="${e(q.s || '')}" data-q="tx.s">
    <select class="inp" id="q_tx_kind" data-q="tx.kind">${UI.opts([['', 'Todos os tipos'], ['income', 'Receitas'], ['expense', 'Despesas'], ['transfer', 'Transferências']], q.kind)}</select>
    <select class="inp" id="q_tx_cat" data-q="tx.cat">${UI.opts([['', 'Todas as categorias'], ...d.categories.map(c => [c.id, c.name])], q.cat)}</select>
    <select class="inp" id="q_tx_acc" data-q="tx.acc">${UI.opts([['', 'Todas as contas'], ...d.accounts.map(a => [a.id, a.name])], q.acc)}</select>
    <select class="inp" id="q_tx_st" data-q="tx.st">${UI.opts([['', 'Confirmados e previstos'], ['confirmado', 'Confirmados'], ['previsto', 'Previstos']], q.st)}</select>
  </div>
  <div class="card" style="padding-top:6px">
    <div class="row" style="padding:6px 0 10px;gap:22px;font-size:12.5px"><span class="muted">${list.length} lançamento(s)</span><span>Receitas <b class="num pos">${U.money(inc)}</b></span><span>Despesas <b class="num neg">${U.money(exp)}</b></span><span>Resultado <b class="num">${U.money(inc - exp)}</b></span></div>
    ${list.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Data</th><th>Descrição</th><th class="hide-m">Categoria</th><th class="hide-m">Conta</th><th class="r">Valor</th><th class="hide-m">Situação</th><th></th></tr></thead><tbody>
      ${list.map(t => `<tr class="click" data-act="editTx" data-id="${t.id}"><td class="num">${U.fdateS(t.date)}</td><td style="max-width:280px"><div style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${e(t.desc)}${t.installment ? ` <span class="tag">${t.installment.n}/${t.installment.total}</span>` : ''}${t.demo ? ' <span class="tag">demo</span>' : ''}</div><div class="muted" style="font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${t.studentId ? 'Aluno: ' + e((Dom.student(t.studentId) || {}).name || '—') + ' · ref. ' + e(U.monthShort(t.refMonth || U.ym(t.date))) : e(t.payer || '')}${t.kind === 'transfer' ? 'Transferência entre contas próprias' : ''}</div></td><td class="hide-m fg2">${t.kind === 'transfer' ? '—' : e(Dom.catName(t.categoryId))}</td><td class="hide-m fg2">${e((Dom.account(t.accountId) || {}).name || '—')}</td><td class="r ${t.kind === 'income' ? 'pos' : t.kind === 'expense' ? 'neg' : 'muted'}">${sign(t) > 0 ? '+' : '−'}${U.money(t.amount)}</td><td class="hide-m">${t.status === 'previsto' ? UI.pill('warn', 'Previsto') : t.reconciled ? UI.pill('pos', t.reconciled.auto ? 'Conciliado (auto)' : 'Conciliado') : UI.pill('neutral', 'Confirmado')}</td><td class="r"><button class="btn ghost icon sm" data-act="delTx" data-id="${t.id}" aria-label="Excluir">${I('trash')}</button></td></tr>`).join('')}
    </tbody></table></div>` : UI.empty('Nenhum lançamento encontrado neste mês.', `<button class="btn sm" data-act="newTx">${I('plus')} Novo lançamento</button>`)}
  </div>`;
}
function txForm(t = {}) {
  const d = D(), kind = t.kind || 'expense';
  const catsOf = k => d.categories.filter(c => c.kind === k).map(c => [c.id, c.name]);
  return `<form id="txf" class="g" onsubmit="return false">
    <div class="seg" role="group">${[['expense', 'Despesa'], ['income', 'Receita']].map(([v, l]) => `<button type="button" aria-pressed="${kind === v}" data-act="txKind" data-v="${v}">${l}</button>`).join('')}</div>
    <input type="hidden" name="kind" value="${kind}">
    <div class="grid-f">${UI.field('Descrição', UI.inp('desc', t.desc, 'required placeholder="Ex.: Supermercado"'))}${UI.field('Valor (R$)', UI.inp('amount', t.amount ? String(t.amount).replace('.', ',') : '', 'inputmode="decimal" required placeholder="0,00"'))}${UI.field('Data', UI.inp('date', t.date || U.today(), 'type="date" required'))}</div>
    <div class="grid-f">${UI.field('Categoria', UI.sel('categoryId', catsOf(kind), t.categoryId))}${UI.field('Conta', UI.sel('accountId', [['', 'Sem conta'], ...d.accounts.map(a => [a.id, a.name])], t.accountId || (d.accounts[0] || {}).id))}${UI.field('Situação', UI.sel('status', [['confirmado', 'Confirmado (pago/recebido)'], ['previsto', 'Previsto (a pagar/receber)']], t.status || 'confirmado'))}</div>
    <div class="grid-f" data-only="income" ${kind !== 'income' ? 'hidden' : ''}>${UI.field('Pagador', UI.inp('payer', t.payer, 'placeholder="Nome de quem pagou"'))}${UI.field('Aluno (conciliação)', UI.sel('studentId', [['', 'Não é de aluno'], ...d.students.map(s => [s.id, s.name])], t.studentId))}${UI.field('Mês de referência', UI.inp('refMonth', t.refMonth || U.ym(t.date || U.today()), 'type="month"'))}</div>
    ${!t.id ? `<div class="grid-f" data-only="expense" ${kind !== 'expense' ? 'hidden' : ''}>${UI.field('Parcelas', UI.inp('installments', '1', 'type="number" min="1" max="48"'))}<div class="note" style="align-self:end">Compras parceladas geram as próximas parcelas como "previsto" e entram na projeção.</div></div>` : ''}
    ${t.reconciled ? `<div class="okbox">Conciliado ${t.reconciled.auto ? 'automaticamente' : 'manualmente'} em ${U.fdate(t.reconciled.at.slice(0, 10))}. <button type="button" class="btn sm" data-act="undoMatch" data-id="${t.id}">${I('undo')} Desfazer conciliação</button></div>` : ''}
  </form>`;
}
ACT.txKind = el => {
  const m = el.closest('.modal'); const k = el.dataset.v; m.querySelector('[name=kind]').value = k;
  m.querySelectorAll('[data-act=txKind]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === k));
  m.querySelectorAll('[data-only]').forEach(x => x.hidden = x.dataset.only !== k);
  m.querySelector('[name=categoryId]').innerHTML = UI.opts(D().categories.filter(c => c.kind === k).map(c => [c.id, c.name]));
};
ACT.newTx = (el, preset) => openTx(preset || {});
ACT.editTx = (el, ev) => { if (ev && ev.target.closest('[data-act=delTx]')) return; const t = D().tx.find(x => x.id === el.dataset.id); if (!t) return; if (t.kind === 'transfer') return openTransfer(t); openTx(t); };
function openTx(t) {
  UI.modal({ title: t.id ? 'Editar lançamento' : 'Novo lançamento', body: txForm(t), foot: `${t.id ? `<button class="btn danger" data-act="delTx" data-id="${t.id}" style="margin-right:auto">Excluir</button>` : ''}<button class="btn" data-act="closeModal">Cancelar</button><button class="btn primary" id="txSave">Salvar</button>`, onMount: m => {
    m.querySelector('#txSave').onclick = () => {
      const f = UI.form(m); const amount = U.parseMoney(f.amount);
      if (!f.desc || !amount || !f.date) return UI.toast('Preencha descrição, valor e data.');
      const base = { desc: f.desc, amount: Math.abs(amount), date: f.date, kind: f.kind, categoryId: f.categoryId, accountId: f.accountId, status: f.status };
      if (f.kind === 'income') { base.payer = f.payer; base.studentId = f.studentId || undefined; base.refMonth = f.studentId ? (f.refMonth || U.ym(f.date)) : undefined; base.beat = f.categoryId === 'inc_beat' || undefined; }
      const oldMonth = t.id ? U.ym(t.date) : null;
      if (t.id) { const x = D().tx.find(y => y.id === t.id); Object.assign(x, base); if (!base.studentId) { delete x.studentId; delete x.refMonth; if (x.reconciled && x.reconciled.type === 'student') delete x.reconciled; } else if (!x.reconciled) x.reconciled = { type: 'student', auto: false, at: new Date().toISOString() }; Dom.log('Lançamento editado', `${base.desc} · ${U.money(base.amount)}`); save('tx:' + oldMonth, 'tx:' + U.ym(f.date), 'log', 'students'); }
      else {
        const n = Math.max(1, Math.min(48, parseInt(f.installments || '1', 10) || 1));
        if (n > 1 && f.kind === 'expense') { const g = U.uid('g'); const per = Math.round(base.amount / n * 100) / 100; for (let i = 0; i < n; i++) { const dt = U.addMonths(U.ym(f.date), i) + '-' + U.pad(Math.min(Number(f.date.slice(8)), U.dim(U.addMonths(U.ym(f.date), i)))); D().tx.push({ ...base, id: U.uid('t'), amount: per, desc: `${base.desc} (${i + 1}/${n})`, date: dt, status: i === 0 ? base.status : 'previsto', installment: { n: i + 1, total: n, group: g }, source: 'manual' }); } }
        else { const nt = { ...base, id: U.uid('t'), source: 'manual' }; if (nt.studentId) nt.reconciled = { type: 'student', auto: false, at: new Date().toISOString() }; D().tx.push(nt); }
        Dom.log('Lançamento criado', `${base.desc} · ${U.money(base.amount)}${n > 1 ? ` em ${n} parcelas` : ''}`); save('tx', 'log');
      }
      UI.closeModal(); UI.toast('Lançamento salvo');
    };
  } });
}
ACT.delTx = el => {
  const t = D().tx.find(x => x.id === el.dataset.id); if (!t) return;
  const legs = t.linkId ? D().tx.filter(x => x.linkId === t.linkId) : t.installment ? null : [t];
  const doDel = list => { const snap = list.map(x => ({ ...x })); D().tx = D().tx.filter(x => !list.includes(x)); D().recurrences.forEach(r => Object.keys(r.paid || {}).forEach(k => { if (list.find(x => x.id === r.paid[k])) delete r.paid[k]; })); Dom.log('Lançamento excluído', list.map(x => `${x.desc} ${U.money(x.amount)}`).join(', ')); save('tx', 'recurrences', 'log'); UI.closeModal(); UI.toast('Lançamento excluído', { label: 'Desfazer', fn: () => { D().tx.push(...snap); save('tx'); } }); };
  if (t.installment) {
    UI.modal({ title: 'Excluir parcela', body: `<p class="fg2" style="margin:0">"${e(t.desc)}" faz parte de uma compra em ${t.installment.total} parcelas.</p>`, foot: `<button class="btn" data-act="closeModal">Cancelar</button><button class="btn" id="d1">Só esta parcela</button><button class="btn danger" id="dAll">Esta e as próximas</button>`, onMount: m => { m.querySelector('#d1').onclick = () => doDel([t]); m.querySelector('#dAll').onclick = () => doDel(D().tx.filter(x => x.installment && x.installment.group === t.installment.group && x.installment.n >= t.installment.n)); } });
  } else UI.confirmBox('Excluir lançamento', `Excluir "${t.desc}" de ${U.money(t.amount)}?${legs.length > 1 ? ' As duas pontas da transferência serão removidas.' : ''}`, 'Excluir', () => doDel(legs));
};
ACT.confirmTx = el => { const t = D().tx.find(x => x.id === el.dataset.id); if (!t) return; t.status = 'confirmado'; t.date = t.date > U.today() ? U.today() : t.date; Dom.log('Conta paga', `${t.desc} · ${U.money(t.amount)}`); save('tx', 'log'); UI.toast('Marcado como pago'); };
ACT.newTransfer = () => openTransfer({});
function openTransfer(t) {
  const d = D(); const legs = t.linkId ? d.tx.filter(x => x.linkId === t.linkId) : []; const out = legs.find(x => x.dir === 'out') || {}, inn = legs.find(x => x.dir === 'in') || {};
  const accs = d.accounts.map(a => [a.id, a.name]);
  if (d.accounts.length < 2) return UI.toast('Cadastre ao menos duas contas para registrar transferências.');
  UI.modal({ title: t.linkId ? 'Editar transferência' : 'Transferência entre contas', body: `<div class="note">Transferências entre suas próprias contas não contam como receita nem despesa.</div><div class="grid-f">${UI.field('De', UI.sel('from', accs, out.accountId || accs[0][0]))}${UI.field('Para', UI.sel('to', accs, inn.accountId || accs[1][0]))}</div><div class="grid-f">${UI.field('Valor (R$)', UI.inp('amount', out.amount ? String(out.amount).replace('.', ',') : '', 'inputmode="decimal"'))}${UI.field('Data', UI.inp('date', out.date || U.today(), 'type="date"'))}${UI.field('Descrição', UI.inp('desc', out.desc || 'Transferência'))}</div>`, foot: `${t.linkId ? `<button class="btn danger" data-act="delTx" data-id="${t.id}" style="margin-right:auto">Excluir</button>` : ''}<button class="btn" data-act="closeModal">Cancelar</button><button class="btn primary" id="trSave">Salvar</button>`, onMount: m => m.querySelector('#trSave').onclick = () => {
    const f = UI.form(m); const amount = Math.abs(U.parseMoney(f.amount)); if (!amount || f.from === f.to) return UI.toast('Informe o valor e contas diferentes.');
    d.tx = d.tx.filter(x => !legs.includes(x)); const link = t.linkId || U.uid('l');
    d.tx.push({ id: U.uid('t'), kind: 'transfer', dir: 'out', accountId: f.from, amount, date: f.date, desc: f.desc, linkId: link, status: 'confirmado', source: 'manual' }, { id: U.uid('t'), kind: 'transfer', dir: 'in', accountId: f.to, amount, date: f.date, desc: f.desc, linkId: link, status: 'confirmado', source: 'manual' });
    Dom.log('Transferência', `${U.money(amount)} de ${Dom.account(f.from).name} para ${Dom.account(f.to).name}`); save('tx', 'log'); UI.closeModal(); UI.toast('Transferência registrada');
  } });
}

function finRec() {
  const d = D(), k = S.ym;
  const rows = kind => d.recurrences.filter(r => r.kind === kind);
  const tbl = kind => { const list = rows(kind); return list.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Descrição</th><th class="hide-m">Categoria</th><th>Dia</th><th class="r">Valor</th><th>${e(U.monthShort(k))}</th><th></th></tr></thead><tbody>${list.map(r => { const due = Dom.recurrenceDue(r, k), paid = Dom.recPaid(r, k), dt = Dom.recDate(r, k); return `<tr class="click" data-act="editRec" data-id="${r.id}"><td>${e(r.desc)}${r.active === false ? ' <span class="tag">inativa</span>' : ''}${r.endMonth ? `<div class="muted" style="font-size:11.5px">até ${e(U.monthShort(r.endMonth))}</div>` : ''}</td><td class="hide-m fg2">${e(Dom.catName(r.categoryId))}</td><td class="num">${U.pad(r.day)}</td><td class="r ${kind === 'income' ? 'pos' : 'neg'}">${U.money(r.amount)}</td><td>${!due ? '<span class="muted">—</span>' : paid ? UI.pill('pos', kind === 'income' ? 'Recebido' : 'Pago') : dt < U.today() ? UI.pill('neg', 'Vencido') : UI.pill('neutral', 'Em aberto')}</td><td class="r">${due && !paid ? `<button class="btn sm" data-act="payRec" data-id="${r.id}" data-k="${k}">${kind === 'income' ? 'Receber' : 'Pagar'}</button>` : paid ? `<button class="btn ghost sm" data-act="unpayRec" data-id="${r.id}" data-k="${k}">${I('undo')}</button>` : ''}</td></tr>`; }).join('')}</tbody></table></div>` : UI.empty(kind === 'income' ? 'Nenhuma receita recorrente. O salário da The Beat é configurado na página The Beat.' : 'Nenhuma conta fixa cadastrada.'); };
  const totalExp = U.sum(rows('expense').filter(r => Dom.recurrenceDue(r, k)), r => r.amount);
  return `<div class="row between">${monthNav()}<button class="btn primary" data-act="newRec">${I('plus')} Nova conta fixa</button></div>
  <div class="card"><div class="card-h"><h3>Despesas fixas</h3><span class="sub">Total no mês: <b class="num">${U.money(totalExp)}</b></span></div>${tbl('expense')}</div>
  <div class="card"><div class="card-h"><h3>Receitas recorrentes</h3><span class="sub">Ex.: consultorias fixas, aluguel recebido</span></div>${tbl('income')}</div>`;
}
ACT.newRec = () => openRec({});
ACT.editRec = (el, ev) => { if (ev.target.closest('button')) return; openRec(D().recurrences.find(r => r.id === el.dataset.id)); };
function openRec(r) {
  const d = D(), kind = r.kind || 'expense';
  UI.modal({ title: r.id ? 'Editar recorrência' : 'Nova conta fixa', body: `<div class="grid-f">${UI.field('Tipo', UI.sel('kind', [['expense', 'Despesa fixa'], ['income', 'Receita recorrente']], kind, 'id="recKind"'))}${UI.field('Descrição', UI.inp('desc', r.desc, 'placeholder="Ex.: Aluguel"'))}</div><div class="grid-f">${UI.field('Valor (R$)', UI.inp('amount', r.amount ? String(r.amount).replace('.', ',') : '', 'inputmode="decimal"'))}${UI.field('Dia do vencimento', UI.inp('day', r.day || 10, 'type="number" min="1" max="31"'))}${UI.field('Categoria', UI.sel('categoryId', d.categories.filter(c => c.kind === kind).map(c => [c.id, c.name]), r.categoryId))}</div><div class="grid-f">${UI.field('Conta', UI.sel('accountId', [['', 'Sem conta'], ...d.accounts.map(a => [a.id, a.name])], r.accountId))}${UI.field('Início', UI.inp('startMonth', r.startMonth || U.curYM(), 'type="month"'))}${UI.field('Término (opcional)', UI.inp('endMonth', r.endMonth || '', 'type="month"'))}</div>${UI.chk('active', r.active !== false, 'Ativa')}`, foot: `${r.id ? `<button class="btn danger" id="recDel" style="margin-right:auto">Excluir</button>` : ''}<button class="btn" data-act="closeModal">Cancelar</button><button class="btn primary" id="recSave">Salvar</button>`, onMount: m => {
    m.querySelector('[name=kind]').onchange = ev => { m.querySelector('[name=categoryId]').innerHTML = UI.opts(d.categories.filter(c => c.kind === ev.target.value).map(c => [c.id, c.name])); };
    m.querySelector('#recSave').onclick = () => { const f = UI.form(m); const amount = U.parseMoney(f.amount); if (!f.desc || !amount) return UI.toast('Informe descrição e valor.'); const o = { desc: f.desc, amount, day: Number(f.day) || 1, kind: f.kind, categoryId: f.categoryId, accountId: f.accountId, startMonth: f.startMonth, endMonth: f.endMonth, active: f.active }; if (r.id) Object.assign(r, o); else d.recurrences.push({ id: U.uid('r'), paid: {}, ...o }); Dom.log('Recorrência salva', `${o.desc} · ${U.money(o.amount)}`); save('recurrences', 'log'); UI.closeModal(); UI.toast('Salvo'); };
    const del = m.querySelector('#recDel'); if (del) del.onclick = () => { d.recurrences = d.recurrences.filter(x => x !== r); Dom.log('Recorrência excluída', r.desc); save('recurrences', 'log'); UI.closeModal(); UI.toast('Excluído'); };
  } });
}
ACT.payRec = el => {
  const d = D(), r = d.recurrences.find(x => x.id === el.dataset.id), k = el.dataset.k; if (!r) return;
  const dt = Dom.recDate(r, k);
  UI.modal({ title: `${r.kind === 'income' ? 'Receber' : 'Pagar'}: ${r.desc}`, body: `<div class="grid-f">${UI.field('Valor (R$)', UI.inp('amount', String(r.amount).replace('.', ','), 'inputmode="decimal"'))}${UI.field('Data', UI.inp('date', dt > U.today() ? U.today() : dt, 'type="date"'))}${UI.field('Conta', UI.sel('accountId', [['', 'Sem conta'], ...d.accounts.map(a => [a.id, a.name])], r.accountId))}</div>`, foot: `<button class="btn" data-act="closeModal">Cancelar</button><button class="btn primary" id="pOk">Confirmar</button>`, onMount: m => m.querySelector('#pOk').onclick = () => { const f = UI.form(m); const t = { id: U.uid('t'), desc: r.desc, amount: U.parseMoney(f.amount), date: f.date, kind: r.kind, categoryId: r.categoryId, accountId: f.accountId, status: 'confirmado', recId: r.id, source: 'manual' }; d.tx.push(t); r.paid = r.paid || {}; r.paid[k] = t.id; Dom.log(r.kind === 'income' ? 'Recebimento registrado' : 'Conta paga', `${r.desc} · ${U.money(t.amount)} (${U.monthShort(k)})`); save('tx', 'recurrences', 'log'); UI.closeModal(); UI.toast('Registrado'); } });
};
ACT.unpayRec = el => { const d = D(), r = d.recurrences.find(x => x.id === el.dataset.id), k = el.dataset.k; const id = r.paid[k]; d.tx = d.tx.filter(t => t.id !== id); delete r.paid[k]; Dom.log('Pagamento desfeito', `${r.desc} (${U.monthShort(k)})`); save('tx', 'recurrences', 'log'); UI.toast('Pagamento desfeito'); };

function finRecon() {
  const d = D(), s = d.settings;
  const pend = Dom.pendingMatches().sort((a, b) => b.date.localeCompare(a.date));
  const unmatched = d.tx.filter(t => t.kind === 'income' && Dom.confirmed(t) && !t.studentId && !t.beat && t.categoryId !== 'inc_beat' && !t.ignoreMatch && !pend.includes(t) && t.date >= U.addDays(U.today(), -60)).sort((a, b) => b.date.localeCompare(a.date));
  const done = d.tx.filter(t => t.reconciled).sort((a, b) => (b.reconciled.at || '').localeCompare(a.reconciled.at || '')).slice(0, 25);
  const sugTxt = sg => sg.beat ? 'The Beat' : (Dom.student(sg.studentId) || {}).name;
  return `
  <div class="card"><div class="card-h"><h3>Regra de baixa automática</h3>${UI.pill(s.autoReconcile ? 'pos' : 'neutral', s.autoReconcile ? 'Ativa' : 'Desativada')}</div>
    <div class="row" style="gap:16px">${UI.chk('autoRec', s.autoReconcile, 'Dar baixa automática quando a confiança for alta')}<div class="row" style="gap:6px"><span class="fg2" style="font-size:13px">Confiança mínima</span><select class="inp" id="autoTh" style="width:90px">${UI.opts([[80, '80%'], [85, '85%'], [90, '90%'], [95, '95%']], s.autoThreshold)}</select></div><button class="btn sm" data-act="runAuto">${I('refresh')} Executar agora</button></div>
    <div class="note" style="margin-top:8px">A análise considera nome do pagador, valor, data, descrição bancária, mensalidade prevista e histórico de pagamentos. Abaixo do limite, ou com dois candidatos próximos, o sistema pede sua confirmação. Toda conciliação fica registrada e pode ser desfeita.</div></div>
  <div class="card"><div class="card-h"><h3>Recebimentos identificados</h3><span class="sub">${pend.length} aguardando confirmação</span></div>
    ${pend.length ? `<div class="list">${pend.map(t => { const sg = Dom.suggestions(t); const top = sg[0]; return `<div class="li" style="flex-wrap:wrap"><div class="grow" style="min-width:220px"><div class="t"><span class="num pos">${U.money(t.amount)}</span> · ${e(t.payer || t.desc)}</div><div class="d">${U.fdate(t.date)} · ${e(t.desc)} · ${e((Dom.account(t.accountId) || {}).name || '')}</div><div class="d" style="white-space:normal">Sugestão: <b class="fg2">${e(sugTxt(top))}</b> · confiança ${top.score}% · ${e(top.why.join(', '))}</div></div><div class="row" style="gap:6px"><select class="inp" id="alt_${t.id}" style="width:170px">${UI.opts(sg.map((x, i) => [i, `${sugTxt(x)} (${x.score}%)`]).concat(d.students.filter(st => !sg.find(x => x.studentId === st.id)).map(st => ['s:' + st.id, st.name])))}</select><button class="btn primary sm" data-act="matchTx" data-id="${t.id}">${I('check')} Confirmar</button><button class="btn ghost sm" data-act="ignoreTx" data-id="${t.id}">Não é aluno</button></div></div>`; }).join('')}</div>` : UI.empty('Nenhum recebimento pendente de conciliação.')}</div>
  ${unmatched.length ? `<div class="card"><div class="card-h"><h3>Receitas sem correspondência</h3><span class="sub">Últimos 60 dias</span></div><div class="list">${unmatched.slice(0, 15).map(t => `<div class="li"><div class="grow"><div class="t"><span class="num pos">${U.money(t.amount)}</span> · ${e(t.payer || t.desc)}</div><div class="d">${U.fdate(t.date)} · ${e(Dom.catName(t.categoryId))}</div></div><button class="btn sm" data-act="editTx" data-id="${t.id}">Associar</button></div>`).join('')}</div></div>` : ''}
  <div class="card"><div class="card-h"><h3>Conciliações recentes</h3></div>
    ${done.length ? `<div class="list">${done.map(t => `<div class="li"><div class="grow"><div class="t"><span class="num pos">${U.money(t.amount)}</span> → ${e(t.studentId ? (Dom.student(t.studentId) || {}).name : 'The Beat')}</div><div class="d">${U.fdate(t.date)} · ${e(t.payer || t.desc)} · ${t.reconciled.auto ? 'automática' : 'manual'}${t.refMonth ? ' · ref. ' + e(U.monthShort(t.refMonth)) : ''}</div></div><button class="btn ghost sm" data-act="undoMatch" data-id="${t.id}">${I('undo')} Desfazer</button></div>`).join('')}</div>` : UI.empty('Nenhuma conciliação registrada.')}</div>`;
}
ACT.matchTx = el => {
  const t = D().tx.find(x => x.id === el.dataset.id); const v = document.getElementById('alt_' + t.id).value; const sg = Dom.suggestions(t);
  let pick = v.startsWith('s:') ? { studentId: v.slice(2), score: 0, refMonth: U.ym(t.date) } : sg[Number(v)];
  Dom.applyMatch(t, pick, false); save('tx', 'students', 'log'); UI.toast('Recebimento conciliado', { label: 'Desfazer', fn: () => { Dom.undoMatch(t); save('tx', 'log'); } });
};
ACT.ignoreTx = el => { const t = D().tx.find(x => x.id === el.dataset.id); t.ignoreMatch = true; Dom.log('Conciliação ignorada', `${U.money(t.amount)} de ${t.payer || t.desc}`); save('tx', 'log'); };
ACT.undoMatch = el => { const t = D().tx.find(x => x.id === el.dataset.id); if (!t) return; Dom.undoMatch(t); save('tx', 'log'); UI.closeModal(); UI.toast('Conciliação desfeita'); };
ACT.runAuto = () => { const s = D().settings; if (!s.autoReconcile) return UI.toast('Ative a regra de baixa automática primeiro.'); const n = Dom.autoReconcile(Dom.pendingMatches()); save('tx', 'students', 'log'); UI.toast(n ? `${n} recebimento(s) conciliado(s) automaticamente` : 'Nenhum recebimento com confiança suficiente'); };

function finCats() {
  const d = D(), k = S.ym; const spent = {}; Dom.txMonth(k).filter(t => Dom.confirmed(t) && t.kind !== 'transfer').forEach(t => spent[t.categoryId] = (spent[t.categoryId] || 0) + t.amount);
  const block = (kind, title) => `<div class="card"><div class="card-h"><h3>${title}</h3><button class="btn sm" data-act="newCat" data-kind="${kind}">${I('plus')} Nova categoria</button></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Categoria</th><th class="r">${e(U.monthShort(k))}</th>${kind === 'expense' ? '<th class="r">Orçamento</th><th style="width:28%" class="hide-m">Uso</th>' : ''}<th></th></tr></thead><tbody>${d.categories.filter(c => c.kind === kind).map(c => { const v = spent[c.id] || 0, b = Number(c.budget) || 0; return `<tr><td>${e(c.name)}${c.builtin ? '' : ' <span class="tag">personalizada</span>'}</td><td class="r">${U.money(v)}</td>${kind === 'expense' ? `<td class="r muted">${b ? U.money(b) : '—'}</td><td class="hide-m">${b ? `<div class="bar ${v > b ? '' : 'pos'}"><i style="width:${Math.min(100, v / b * 100)}%;${v > b ? 'background:var(--neg)' : ''}"></i></div>` : ''}</td>` : ''}<td class="r"><button class="btn ghost sm icon" data-act="editCat" data-id="${c.id}" aria-label="Editar">${I('edit')}</button></td></tr>`; }).join('')}</tbody></table></div></div>`;
  return `<div class="row between">${monthNav()}</div><div class="g g2">${block('income', 'Receitas')}${block('expense', 'Despesas')}</div>`;
}
ACT.newCat = el => openCat({ kind: el.dataset.kind });
ACT.editCat = el => openCat(D().categories.find(c => c.id === el.dataset.id));
function openCat(c) {
  const d = D(); const used = c.id && (d.tx.some(t => t.categoryId === c.id) || d.recurrences.some(r => r.categoryId === c.id));
  UI.modal({ title: c.id ? 'Editar categoria' : 'Nova categoria', body: `<div class="grid-f">${UI.field('Nome', UI.inp('name', c.name))}${c.kind === 'expense' ? UI.field('Orçamento mensal (R$)', UI.inp('budget', c.budget ? String(c.budget).replace('.', ',') : '', 'inputmode="decimal" placeholder="Opcional"')) : ''}</div>${used ? '<div class="note">Esta categoria possui lançamentos. Ao excluir, eles passam para "Outras".</div>' : ''}`, foot: `${c.id ? `<button class="btn danger" id="cDel" style="margin-right:auto">Excluir</button>` : ''}<button class="btn" data-act="closeModal">Cancelar</button><button class="btn primary" id="cSave">Salvar</button>`, onMount: m => {
    m.querySelector('#cSave').onclick = () => { const f = UI.form(m); if (!f.name) return UI.toast('Informe o nome.'); if (c.id) { c.name = f.name; c.budget = U.parseMoney(f.budget || 0); } else d.categories.push({ id: U.uid('c'), name: f.name, kind: c.kind, budget: U.parseMoney(f.budget || 0) }); Dom.log('Categoria salva', f.name); save('categories', 'log'); UI.closeModal(); };
    const del = m.querySelector('#cDel'); if (del) del.onclick = () => { const other = c.kind === 'income' ? 'inc_other' : 'exp_other'; if (c.id === other) return UI.toast('A categoria "Outras" é usada como padrão e não pode ser excluída.'); d.tx.forEach(t => { if (t.categoryId === c.id) t.categoryId = other; }); d.recurrences.forEach(r => { if (r.categoryId === c.id) r.categoryId = other; }); d.categories = d.categories.filter(x => x !== c); Dom.log('Categoria excluída', c.name); save('categories', 'tx', 'recurrences', 'log'); UI.closeModal(); };
  } });
}

/* ═════════════ CONTAS BANCÁRIAS ═════════════ */
V.contas = () => {
  const d = D(), bal = Dom.balances();
  const accCard = a => { const b = Dom.accountBalance(a); const isCard = a.type === 'cartao'; const future = isCard ? U.sum(d.tx.filter(t => t.accountId === a.id && t.status === 'previsto'), t => t.amount) : 0; const last = d.tx.filter(t => t.accountId === a.id).sort((x, y) => y.date.localeCompare(x.date))[0];
    return `<div class="card" style="display:flex;flex-direction:column;gap:10px"><div class="row between"><div class="row" style="gap:10px"><div class="av">${I(isCard ? 'card' : 'bank')}</div><div><div style="font-weight:500">${e(a.name)}</div><div class="muted" style="font-size:12px">${e(a.institution || '')} · ${e(ACC_TYPES[a.type])}</div></div></div><button class="btn ghost icon sm" data-act="editAcc" data-id="${a.id}" aria-label="Editar">${I('edit')}</button></div>
    <div><div class="lbl-s">${isCard ? 'Fatura em aberto' : 'Saldo'}</div><div class="num" style="font-size:22px;font-weight:500" class="${b < 0 ? 'neg' : ''}">${U.money(isCard ? -b : b)}</div></div>
    ${isCard ? `<div class="stat-line"><span class="muted">Limite</span><span class="num">${U.money(a.limit || 0)}</span></div><div class="bar"><i style="width:${a.limit ? Math.min(100, -b / a.limit * 100) : 0}%"></i></div><div class="stat-line"><span class="muted">Parcelas futuras</span><span class="num">${U.money(future)}</span></div><div class="stat-line"><span class="muted">Fecha dia ${e(a.closingDay || '—')} · vence dia ${e(a.dueDay || '—')}</span></div>` : ''}
    <div class="row between" style="font-size:12px"><span>${a.origin === 'openfinance' ? UI.pill('pos', 'Open Finance') : UI.pill('neutral', 'Manual / importação')}</span><span class="muted">${last ? 'Último lançamento ' + U.fdateS(last.date) : 'Sem lançamentos'}</span></div>
    <div class="row" style="gap:6px"><button class="btn sm" data-act="importOpen" data-id="${a.id}">${I('upload')} Importar extrato</button><button class="btn sm ghost" data-act="viewAccTx" data-id="${a.id}">Ver lançamentos</button></div></div>`; };
  return `
  <div class="kpis">${[['Saldo em contas', bal.cash], ['Investimentos', bal.invest], ['Cartões (faturas)', -bal.cards], ['Patrimônio líquido', bal.netWorth]].map(([l, v]) => `<div class="kpi"><div class="k">${l}</div><div class="v">${U.money(v)}</div></div>`).join('')}</div>
  <div class="row between"><h3 class="sec-h">Minhas contas</h3><div class="row"><button class="btn" data-act="importOpen">${I('upload')} Importar OFX/CSV</button><button class="btn primary" data-act="newAcc">${I('plus')} Nova conta</button></div></div>
  ${d.accounts.length ? `<div class="g g3">${d.accounts.map(accCard).join('')}</div>` : `<div class="card">${UI.empty('Cadastre suas contas para controlar saldos. Você pode lançar manualmente ou importar extratos OFX/CSV.', `<button class="btn sm" data-act="newAcc">${I('plus')} Nova conta</button>`)}</div>`}
  ${window.LCPluggy ? pluggyCard() : ofSetupCard()}`;
};
function ofSetupCard() { const d = D(); return `  <div class="card"><div class="card-h"><h3>Open Finance</h3>${UI.extTag}</div>
    <div class="g g2">
      <div class="g" style="gap:10px"><div class="fg2" style="font-size:13px">A conexão com bancos brasileiros será feita por um provedor autorizado de Open Finance (Pluggy ou Belvo). Você autoriza o acesso no ambiente do próprio banco; o Life Control nunca pede nem guarda senhas bancárias.</div>
        <div class="tbl-wrap"><table class="tbl"><tbody>${[['Conectar múltiplas contas', 'Preparado'], ['Saldos e movimentações', 'Preparado'], ['Identificar Pix recebidos', 'Ativo na importação'], ['Cartões, faturas e parcelas', 'Preparado'], ['Classificação automática', 'Ativo na importação'], ['Transferências entre contas próprias', 'Ativo na importação'], ['Data da última sincronização', 'Preparado'], ['Desconectar instituição', 'Preparado']].map(([a, b]) => `<tr><td>${a}</td><td class="r" style="font-family:var(--font)">${b.startsWith('Ativo') ? UI.pill('pos', b) : UI.pill('neutral', b)}</td></tr>`).join('')}</tbody></table></div>
        <div><button class="btn" data-act="ofConnect">${I('link')} Conectar instituição</button></div></div>
      <div class="ext-box"><h4>${I('lock')} O que falta para ativar</h4><ul><li>Servidor backend (Node.js) com banco PostgreSQL para guardar tokens de consentimento criptografados.</li><li>Conta no provedor (Pluggy ou Belvo) com Client ID e Client Secret guardados só no backend, em variáveis de ambiente.</li><li>Widget de conexão do provedor, que abre o fluxo oficial de consentimento do banco.</li><li>Webhook do provedor para receber novas movimentações e falhas de sincronização.</li></ul><div class="note">Enquanto isso, importe extratos OFX ou CSV: o sistema evita duplicidade, classifica, detecta transferências internas e sugere a conciliação com seus alunos.</div></div>
    </div>
    ${d.connections.length ? `<div class="list" style="margin-top:12px">${d.connections.map(c => `<div class="li"><div class="grow"><div class="t">${e(c.institution)}</div><div class="d">Última sincronização: ${c.lastSync ? U.fdate(c.lastSync.slice(0, 10)) : 'nunca'}</div></div>${UI.pill(c.status === 'erro' ? 'neg' : 'neutral', c.status)}<button class="btn sm danger" data-act="ofDisconnect" data-id="${c.id}">Desconectar</button></div>`).join('')}</div>` : ''}
  </div>`; }
function pluggyCard() {
  const d = D(); const conns = d.connections.filter(c => c.provider === 'Pluggy');
  return `<div class="card"><div class="card-h"><h3>Open Finance · Pluggy</h3><button class="btn primary sm" data-act="ofConnect">${I('link')} Conectar instituição</button></div>
    <div class="note" style="margin-bottom:10px">O consentimento é feito no ambiente oficial do banco, pela Pluggy. O Life Control nunca vê nem guarda senhas bancárias. As movimentações dos últimos 12 meses são importadas sem duplicidade, classificadas e conciliadas com seus alunos.</div>
    ${conns.length ? `<div class="list">${conns.map(c => `<div class="li" style="flex-wrap:wrap"><div class="grow" style="min-width:200px"><div class="t">${e(c.institution || 'Instituição')}</div><div class="d">Última sincronização: ${c.lastSync ? U.fdate(c.lastSync.slice(0, 10)) + ' ' + c.lastSync.slice(11, 16) : 'nunca'}${c.error ? ' · ' + e(c.error) : ''}</div></div>${UI.pill(c.status === 'erro' ? 'neg' : 'pos', c.status === 'erro' ? 'Requer atenção' : 'Conectada')}<div class="row" style="gap:6px">${c.status === 'erro' ? `<button class="btn sm" data-act="ofReconnect" data-id="${e(c.id)}">Reautorizar</button>` : ''}<button class="btn sm" data-act="ofSync" data-id="${e(c.id)}">${I('refresh')} Sincronizar</button><button class="btn sm danger" data-act="ofDisconnect" data-id="${e(c.id)}">Desconectar</button></div></div>`).join('')}</div>` : UI.empty('Nenhuma instituição conectada.')}</div>`;
}
async function pluggyToken(itemId) {
  const r = await fetch('/api/connect-token', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ clientUserId: 'life-control', itemId }) });
  if (!r.ok) throw new Error('Não foi possível iniciar a conexão. Confira CLIENT_ID e CLIENT_SECRET no servidor.');
  return (await r.json()).accessToken;
}
async function pluggySync(itemId, quiet) {
  const r = await fetch('/api/items/' + encodeURIComponent(itemId), { cache: 'no-store' });
  if (!r.ok) throw new Error('A Pluggy não respondeu. Tente sincronizar novamente em instantes.');
  const j = await r.json(); const d = D();
  let conn = d.connections.find(c => c.id === itemId); if (!conn) { conn = { id: itemId, provider: 'Pluggy' }; d.connections.push(conn); }
  const bad = ['LOGIN_ERROR', 'OUTDATED', 'WAITING_USER_ACTION'].includes(j.status);
  Object.assign(conn, { provider: 'Pluggy', institution: j.institution, status: bad ? 'erro' : 'ativa', error: bad ? (j.statusDetail || 'O banco pediu nova autorização.') : '', lastSync: new Date().toISOString() });
  const tot = { added: 0, dup: 0, transfers: 0, auto: 0 };
  for (const a of j.accounts) {
    let acc = d.accounts.find(x => x.pluggyAccountId === a.id);
    if (!acc) { acc = { id: U.uid('a'), name: a.name, institution: j.institution, type: a.type === 'CREDIT' ? 'cartao' : a.subtype === 'SAVINGS_ACCOUNT' ? 'poupanca' : 'corrente', initialBalance: 0, origin: 'openfinance', pluggyAccountId: a.id, itemId, limit: a.creditLimit || 0 }; d.accounts.push(acc); }
    const res = Dom.importRows(a.transactions, acc.id, 'openfinance'); Object.keys(tot).forEach(k => tot[k] += res[k]);
    // saldo inicial calculado para o saldo do app bater com o saldo informado pelo banco
    const target = a.type === 'CREDIT' ? -Number(a.balance || 0) : Number(a.balance || 0);
    acc.initialBalance = 0; acc.initialBalance = Math.round((target - Dom.accountBalance(acc)) * 100) / 100;
  }
  Dom.log('Sincronização Open Finance', `${j.institution}: ${tot.added} novas, ${tot.dup} já existentes, ${tot.transfers} transferências internas, ${tot.auto} conciliadas`);
  save('accounts', 'connections', 'tx', 'students', 'log');
  if (!quiet) UI.toast(`${j.institution}: ${tot.added} movimentação(ões) nova(s)${tot.auto ? `, ${tot.auto} conciliada(s)` : ''}`);
  if (Dom.pendingMatches().length && tot.added) { S.tab.financeiro = 'conciliacao'; }
}
ACT.ofSync = async el => { el.disabled = true; try { await pluggySync(el.dataset.id); } catch (err) { UI.toast(err.message); const c = D().connections.find(x => x.id === el.dataset.id); if (c) { c.status = 'erro'; c.error = err.message; save('connections'); } } finally { el.disabled = false; } };
ACT.ofReconnect = async el => { try { const t = await pluggyToken(el.dataset.id); window.LCPluggy.open(t, async item => { await pluggySync(item.id); }); } catch (err) { UI.toast(err.message); } };
ACT.viewAccTx = el => { S.q.tx = { acc: el.dataset.id }; S.tab.financeiro = 'lancamentos'; App.go('financeiro'); };
ACT.newAcc = () => openAcc({});
ACT.editAcc = el => openAcc(D().accounts.find(a => a.id === el.dataset.id));
function openAcc(a) {
  const d = D();
  UI.modal({ title: a.id ? 'Editar conta' : 'Nova conta', body: `<div class="grid-f">${UI.field('Nome', UI.inp('name', a.name, 'placeholder="Ex.: Conta principal"'))}${UI.field('Instituição', UI.inp('institution', a.institution, 'placeholder="Ex.: Nubank, Itaú"'))}${UI.field('Tipo', UI.sel('type', Object.entries(ACC_TYPES), a.type || 'corrente'))}</div><div class="grid-f">${UI.field('Saldo inicial (R$)', UI.inp('initialBalance', a.initialBalance != null ? String(a.initialBalance).replace('.', ',') : '0', 'inputmode="decimal"'))}${UI.field('Limite do cartão', UI.inp('limit', a.limit ? String(a.limit).replace('.', ',') : '', 'inputmode="decimal"'))}${UI.field('Dia de fechamento', UI.inp('closingDay', a.closingDay || '', 'type="number" min="1" max="31"'))}${UI.field('Dia de vencimento', UI.inp('dueDay', a.dueDay || '', 'type="number" min="1" max="31"'))}</div><div class="note">Saldo inicial: valor da conta antes do primeiro lançamento registrado aqui. Para cartões, use 0.</div>`, foot: `${a.id ? `<button class="btn danger" id="aDel" style="margin-right:auto">Excluir</button>` : ''}<button class="btn" data-act="closeModal">Cancelar</button><button class="btn primary" id="aSave">Salvar</button>`, onMount: m => {
    m.querySelector('#aSave').onclick = () => { const f = UI.form(m); if (!f.name) return UI.toast('Informe o nome.'); const o = { name: f.name, institution: f.institution, type: f.type, initialBalance: U.parseMoney(f.initialBalance), limit: U.parseMoney(f.limit), closingDay: Number(f.closingDay) || null, dueDay: Number(f.dueDay) || null }; if (a.id) Object.assign(a, o); else d.accounts.push({ id: U.uid('a'), origin: 'manual', ...o }); Dom.log('Conta salva', o.name); save('accounts', 'log'); UI.closeModal(); };
    const del = m.querySelector('#aDel'); if (del) del.onclick = () => { const n = d.tx.filter(t => t.accountId === a.id).length; UI.confirmBox('Excluir conta', n ? `A conta possui ${n} lançamento(s). Eles serão mantidos, sem conta vinculada.` : 'Excluir esta conta?', 'Excluir', () => { d.tx.forEach(t => { if (t.accountId === a.id) t.accountId = ''; }); d.accounts = d.accounts.filter(x => x !== a); Dom.log('Conta excluída', a.name); save('accounts', 'tx', 'log'); }); };
  } });
}
ACT.ofConnect = async () => {
  if (window.LCPluggy) { UI.closeModal(); try { const t = await pluggyToken(); window.LCPluggy.open(t, async item => { UI.toast('Instituição conectada. Importando movimentações…'); try { await pluggySync(item.id); } catch (err) { UI.toast(err.message); } }); } catch (err) { UI.toast(err.message); } return; }
  UI.modal({ title: 'Conectar instituição financeira', body: `<div class="ext-box"><h4>${I('lock')} Integração ainda não configurada</h4><div class="fg2" style="font-size:13px">A conexão real exige um backend com credenciais do provedor de Open Finance. Nenhuma conexão será simulada.</div><ul><li>Provedor: Pluggy (pluggy.ai) ou Belvo (belvo.com)</li><li>Credenciais guardadas apenas no servidor</li><li>Consentimento feito no aplicativo do banco, com prazo e escopo definidos por você</li></ul></div><div class="note">Assim que o backend existir, este botão abrirá o widget oficial do provedor e as contas aparecerão aqui com a data da última sincronização.</div>`, foot: `<button class="btn" data-act="closeModal">Entendi</button><button class="btn primary" data-act="importOpen">Importar extrato agora</button>` }); };
ACT.ofDisconnect = el => {
  const d = D(), c = d.connections.find(x => x.id === el.dataset.id); if (!c) return;
  UI.confirmBox('Desconectar instituição', `Revogar o acesso a ${c.institution || 'esta instituição'}? As contas e movimentações já importadas continuam no Life Control.`, 'Desconectar', async () => {
    if (c.provider === 'Pluggy') { const r = await fetch('/api/items/' + encodeURIComponent(c.id), { method: 'DELETE' }); if (!r.ok && r.status !== 404) return UI.toast('Não foi possível desconectar agora. Tente novamente.'); }
    d.connections = d.connections.filter(x => x !== c); d.accounts.forEach(a => { if (a.itemId === c.id) { a.origin = 'manual'; delete a.itemId; } });
    Dom.log('Instituição desconectada', c.institution || c.id); save('connections', 'accounts', 'log'); UI.toast('Instituição desconectada');
  });
};
ACT.importOpen = el => {
  const d = D(); if (!d.accounts.length) { UI.closeModal(); return UI.toast('Cadastre uma conta antes de importar.'); }
  let rows = [];
  UI.modal({ title: 'Importar extrato (OFX ou CSV)', wide: true, body: `<div class="grid-f">${UI.field('Conta de destino', UI.sel('acc', d.accounts.map(a => [a.id, a.name]), (el && el.dataset.id) || d.accounts[0].id))}${UI.field('Arquivo', '<input class="inp" type="file" id="impFile" accept=".ofx,.csv,.txt" style="padding-top:5px">')}</div><div class="note">CSV: use colunas como <span class="mono">Data;Descrição;Valor</span> (opcional: Pagador). Valores negativos são despesas. OFX: padrão exportado pelos bancos brasileiros.</div><div id="impPrev"></div>`, foot: `<button class="btn" data-act="closeModal">Cancelar</button><button class="btn primary" id="impGo" disabled>Importar</button>`, onMount: m => {
    m.querySelector('#impFile').onchange = ev => { const f = ev.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { try { const txt = String(r.result); rows = /<OFX>|<STMTTRN>/i.test(txt) ? Dom.parseOFX(txt) : Dom.parseCSV(txt); m.querySelector('#impPrev').innerHTML = rows.length ? `<div class="okbox">${rows.length} movimentação(ões) encontradas · entradas ${U.money(U.sum(rows.filter(x => x.amount > 0), x => x.amount))} · saídas ${U.money(-U.sum(rows.filter(x => x.amount < 0), x => x.amount))}</div><div class="tbl-wrap" style="max-height:280px;overflow:auto"><table class="tbl"><thead><tr><th>Data</th><th>Descrição</th><th class="r">Valor</th></tr></thead><tbody>${rows.slice(0, 50).map(x => `<tr><td class="num">${U.fdate(x.date)}</td><td>${e(x.desc)} <span class="muted">${e(x.payer || '')}</span></td><td class="r ${x.amount > 0 ? 'pos' : 'neg'}">${U.money(x.amount)}</td></tr>`).join('')}</tbody></table></div>` : '<div class="warnbox">Nenhuma movimentação encontrada no arquivo.</div>'; m.querySelector('#impGo').disabled = !rows.length; } catch (err) { m.querySelector('#impPrev').innerHTML = `<div class="warnbox">${e(err.message)}</div>`; } }; r.readAsText(f, /\.ofx$/i.test(f.name) ? 'latin1' : 'utf-8'); };
    m.querySelector('#impGo').onclick = () => { const acc = m.querySelector('[name=acc]').value; const r = Dom.importRows(rows, acc); save('tx', 'students', 'log'); UI.closeModal(); UI.toast(`${r.added} importados · ${r.dup} duplicados ignorados · ${r.transfers} transferências internas · ${r.auto} conciliados`); if (Dom.pendingMatches().length) { S.tab.financeiro = 'conciliacao'; App.go('financeiro'); } };
  } });
};

/* ═════════════ MEUS ALUNOS ═════════════ */
V.alunos = () => {
  const d = D(), k = S.ym, q = S.q.al || { status: 'ativo' };
  let list = d.students.slice();
  if (q.s) list = list.filter(s => U.norm(`${s.name} ${s.phone} ${s.email} ${s.location}`).includes(U.norm(q.s)));
  if (q.status) list = list.filter(s => s.status === q.status);
  if (q.plan) list = list.filter(s => s.plan === q.plan);
  const rows = list.map(s => ({ s, p: Dom.payStatus(s, k), ls: Dom.monthLessons(k, { studentId: s.id }) }));
  const filtered = q.pay ? rows.filter(r => r.p.status === q.pay) : rows;
  filtered.sort((a, b) => a.s.name.localeCompare(b.s.name));
  const all = d.students.filter(s => s.status === 'ativo').map(s => Dom.payStatus(s, k));
  const expected = U.sum(all, p => p.expected), paid = U.sum(all, p => Math.min(p.paid, p.expected || p.paid)), late = U.sum(all.filter(p => p.status === 'atrasado'), p => p.remaining);
  const year = k.slice(0, 4); const yearTotal = U.sum(d.tx.filter(t => t.studentId && (t.refMonth || t.date).startsWith(year)), t => t.amount);
  return `
  <div class="row between">${monthNav()}<button class="btn primary" data-act="newStudent">${I('plus')} Novo aluno</button></div>
  <div class="kpis">
    <div class="kpi"><div class="k">Faturamento previsto</div><div class="v">${U.money(expected)}</div><div class="s">${all.length} aluno(s) ativo(s)</div></div>
    <div class="kpi"><div class="k">Faturamento realizado</div><div class="v pos">${U.money(paid)}</div><div class="s">${expected ? U.pct(paid / expected * 100) : '—'} do previsto</div></div>
    <div class="kpi"><div class="k">Inadimplência</div><div class="v ${late ? 'neg' : ''}">${U.money(late)}</div><div class="s">${all.filter(p => p.status === 'atrasado').length} atrasado(s)</div></div>
    <div class="kpi"><div class="k">Recebido de alunos em ${year}</div><div class="v">${U.money(yearTotal)}</div><div class="s">Média mensal ${U.money(yearTotal / Math.max(1, Number(k.slice(5))))}</div></div>
  </div>
  <div class="toolbar">
    <input class="inp search" id="q_al_s" placeholder="Pesquisar aluno" value="${e(q.s || '')}" data-q="al.s">
    <select class="inp" id="q_al_status" data-q="al.status">${UI.opts([['', 'Todos os status'], ['ativo', 'Ativos'], ['pausado', 'Pausados'], ['inativo', 'Inativos']], q.status)}</select>
    <select class="inp" id="q_al_plan" data-q="al.plan">${UI.opts([['', 'Todas as modalidades'], ...Object.entries(PLANS)], q.plan)}</select>
    <select class="inp" id="q_al_pay" data-q="al.pay">${UI.opts([['', 'Qualquer pagamento'], ...Object.entries(PAY_STATUS).map(([k_, v]) => [k_, v.label])], q.pay)}</select>
  </div>
  <div class="card" style="padding-top:6px">${filtered.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Aluno</th><th class="hide-m">Modalidade</th><th class="hide-m">Horários</th><th class="r">Valor do mês</th><th>Pagamento</th><th class="r hide-m">Aulas</th><th class="r hide-m">% do faturamento</th></tr></thead><tbody>
    ${filtered.map(({ s, p, ls }) => `<tr class="click" data-act="openStudent" data-id="${s.id}"><td><div class="row" style="gap:10px;flex-wrap:nowrap">${UI.avatar(s)}<div style="min-width:0"><div style="white-space:nowrap">${e(s.name)}${s.demo ? ' <span class="tag">demo</span>' : ''}</div><div class="muted" style="font-size:11.5px">${s.status !== 'ativo' ? e(s.status) + ' · ' : ''}vence dia ${e(s.dueDay)}</div></div></div></td><td class="hide-m fg2">${e(PLANS[s.plan])}</td><td class="hide-m fg2" style="font-size:12px">${(s.slots || []).filter(sl => !sl.to || sl.to >= U.today()).map(sl => `${U.DOW_S[sl.dow]} ${sl.time}`).join(', ') || '—'}</td><td class="r">${U.money(p.expected)}</td><td>${UI.payPill(p.status)}</td><td class="r hide-m">${ls.filter(Dom.isDone).length}/${ls.length}</td><td class="r hide-m">${expected ? U.pct(p.expected / expected * 100) : '—'}</td></tr>`).join('')}
  </tbody></table></div>` : UI.empty(d.students.length ? 'Nenhum aluno com esses filtros.' : 'Cadastre seu primeiro aluno: os horários alimentam a agenda e a mensalidade entra na previsão de receitas.', `<button class="btn sm" data-act="newStudent">${I('plus')} Novo aluno</button>`)}</div>`;
};

ACT.newStudent = () => studentForm({});
ACT.openStudent = el => openStudent(el.dataset.id);
function openStudent(id, tab = 'resumo') {
  const s = Dom.student(id); if (!s) return; const k = S.ym;
  const p = Dom.payStatus(s, k); const year = k.slice(0, 4);
  const pays = D().tx.filter(t => t.studentId === s.id).sort((a, b) => b.date.localeCompare(a.date));
  const yearPaid = U.sum(pays.filter(t => (t.refMonth || t.date).startsWith(year)), t => t.amount);
  const allYear = U.sum(D().tx.filter(t => t.studentId && (t.refMonth || t.date).startsWith(year)), t => t.amount);
  const hist = Dom.lessonsRange(U.addMonths(k, -5) + '-01', `${k}-${U.dim(k)}`, { studentId: s.id }).reverse();
  const credits = Dom.makeupCredits(s.id);
  const months = [...Array(6)].map((_, i) => U.addMonths(k, i - 5));
  const body = `
  <div class="row" style="gap:14px">${UI.avatar(s, true)}<div class="grow" style="min-width:0;flex:1"><div style="font-size:17px;font-weight:600">${e(s.name)}</div><div class="muted" style="font-size:12.5px">${e(PLANS[s.plan])} · desde ${U.fdate(s.start)} · ${e(s.location || 'local não informado')}</div><div class="row" style="gap:6px;margin-top:6px">${UI.pill(s.status === 'ativo' ? 'pos' : 'neutral', s.status)}${UI.payPill(p.status)}${credits ? UI.pill('warn', `${credits} reposição(ões) a agendar`) : ''}</div></div></div>
  <div class="tabs">${[['resumo', 'Resumo'], ['pagamentos', 'Pagamentos'], ['aulas', 'Aulas'], ['dados', 'Dados e regras']].map(([t, l]) => `<button aria-selected="${tab === t}" data-act="stTab" data-id="${s.id}" data-tab="${t}">${l}</button>`).join('')}</div>
  ${tab === 'resumo' ? `<div class="kpis" style="grid-template-columns:repeat(2,minmax(0,1fr))"><div class="kpi"><div class="k">Previsto em ${e(U.monthShort(k))}</div><div class="v">${U.money(p.expected)}</div><div class="s">Vencimento ${U.fdate(p.due)}</div></div><div class="kpi"><div class="k">Recebido em ${e(U.monthShort(k))}</div><div class="v pos">${U.money(p.paid)}</div><div class="s">${p.remaining ? 'Falta ' + U.money(p.remaining) : 'Quitado'}</div></div><div class="kpi"><div class="k">Recebido em ${year}</div><div class="v">${U.money(yearPaid)}</div><div class="s">${allYear ? U.pct(yearPaid / allYear * 100) : '—'} do faturamento anual com alunos</div></div><div class="kpi"><div class="k">Aulas em ${e(U.monthShort(k))}</div><div class="v">${Dom.monthLessons(k, { studentId: s.id }).filter(Dom.isDone).length}/${Dom.monthLessons(k, { studentId: s.id }).length}</div><div class="s">Realizadas / programadas</div></div></div>
    <div><div class="lbl-s" style="margin-bottom:6px">Previsto × realizado (6 meses)</div>${UI.bars(months.map(U.monthShort), [{ name: 'Previsto', color: 'var(--line-2)', values: months.map(m => Dom.studentExpected(s, m)) }, { name: 'Recebido', color: 'var(--pos)', values: months.map(m => Dom.studentPaid(s.id, m)) }], 170)}</div>
    <div><div class="lbl-s">Horários fixos</div><div class="fg2" style="font-size:13px;margin-top:4px">${(s.slots || []).filter(sl => !sl.to || sl.to >= U.today()).map(sl => `${U.DOW[sl.dow]} às ${U.timeLabel(sl.time)} (${sl.duration || s.duration} min)`).join(' · ') || 'Sem horários fixos'}</div></div>
    ${s.notes ? `<div><div class="lbl-s">Observações</div><div class="fg2" style="font-size:13px;white-space:pre-wrap">${e(s.notes)}</div></div>` : ''}` : ''}
  ${tab === 'pagamentos' ? (pays.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Data</th><th>Referência</th><th class="hide-m">Pagador</th><th class="r">Valor</th><th></th></tr></thead><tbody>${pays.map(t => `<tr><td class="num">${U.fdate(t.date)}</td><td>${e(U.monthLabel(t.refMonth || U.ym(t.date)))}</td><td class="hide-m fg2">${e(t.payer || t.desc)}</td><td class="r pos">${U.money(t.amount)}</td><td class="r"><button class="btn ghost sm" data-act="undoMatch" data-id="${t.id}" title="Desvincular">${I('undo')}</button></td></tr>`).join('')}</tbody></table></div>` : UI.empty('Nenhum pagamento registrado.')) : ''}
  ${tab === 'aulas' ? (hist.length ? `<div class="tbl-wrap" style="max-height:380px;overflow:auto"><table class="tbl"><thead><tr><th>Data</th><th>Horário</th><th>Tipo</th><th>Status</th></tr></thead><tbody>${hist.map(l => `<tr class="click" data-act="openLesson" data-key="${e(l.key)}" data-date="${l.date}"><td class="num">${U.DOW_S[U.parse(l.date).getDay()]} ${U.fdateS(l.date)}</td><td class="num">${l.time}</td><td class="fg2">${l.kind === 'reposicao' ? 'Reposição' : l.kind === 'extra' ? 'Extra' : l.moved ? 'Remarcada' : 'Regular'}</td><td>${UI.lessonPill(l.status)}</td></tr>`).join('')}</tbody></table></div>` : UI.empty('Sem aulas no período.')) : ''}
  ${tab === 'dados' ? `<div class="grid-f">${[['Telefone / WhatsApp', s.phone], ['E-mail', s.email], ['Início', U.fdate(s.start)], ['Término', s.end ? U.fdate(s.end) : '—'], ['Valor', s.plan === 'avulsa' ? U.money(s.perLesson) + ' por aula' : U.money(s.fee)], ['Dia de vencimento', s.dueDay], ['Duração da aula', (s.duration || 60) + ' min'], ['Aulas contratadas', s.packageLessons || '—']].map(([l, v]) => `<div><div class="lbl-s">${l}</div><div style="font-size:13.5px">${e(v || '—')}</div></div>`).join('')}</div>
    <div><div class="lbl-s">Regras de cancelamento e reposição</div><ul class="fg2" style="font-size:13px;margin:6px 0 0;padding-left:18px"><li>Cancelamento pelo aluno ${s.rules?.makeupOnCancel !== false ? `dá direito a reposição se avisado com ${s.rules?.cancelNoticeHours || 0}h de antecedência` : 'não dá direito a reposição'}</li><li>Falta sem aviso ${s.rules?.makeupOnAbsence ? 'dá' : 'não dá'} direito a reposição</li><li>Cancelamento pelo professor sempre gera reposição</li>${s.plan === 'avulsa' ? `<li>Falta ${s.rules?.chargeAbsence ? 'é' : 'não é'} cobrada</li>` : ''}</ul></div>
    ${(s.aliases || []).length ? `<div><div class="lbl-s">Pagadores vinculados (conciliação)</div><div class="fg2" style="font-size:13px">${s.aliases.map(e).join(', ')}</div></div>` : ''}` : ''}`;
  UI.modal({ title: 'Perfil do aluno', wide: true, body, foot: `<button class="btn danger" data-act="delStudent" data-id="${s.id}" style="margin-right:auto">Excluir</button><button class="btn" data-act="studentSchedule" data-id="${s.id}">${I('calendar')} Agenda do mês</button><button class="btn" data-act="editStudent" data-id="${s.id}">${I('edit')} Editar</button><button class="btn primary" data-act="payStudent" data-id="${s.id}">Registrar pagamento</button>` });
}
ACT.stTab = el => openStudent(el.dataset.id, el.dataset.tab);
ACT.editStudent = el => studentForm(Dom.student(el.dataset.id));
ACT.delStudent = el => { const s = Dom.student(el.dataset.id); UI.confirmBox('Excluir aluno', `Excluir ${s.name}? O histórico de aulas some da agenda. Pagamentos continuam no financeiro, sem vínculo. Para manter o histórico, prefira marcar como inativo.`, 'Excluir', () => { const d = D(); d.students = d.students.filter(x => x !== s); d.tx.forEach(t => { if (t.studentId === s.id) { delete t.studentId; delete t.reconciled; } }); d.makeups = d.makeups.filter(m => m.studentId !== s.id); Object.keys(d.overrides).forEach(k => { if (k.startsWith(s.id + '|')) delete d.overrides[k]; }); Dom.log('Aluno excluído', s.name); save('students', 'tx', 'makeups', 'overrides', 'log'); }); };
ACT.payStudent = el => {
  const s = Dom.student(el.dataset.id), d = D(); const p = Dom.payStatus(s, S.ym);
  UI.modal({ title: `Registrar pagamento · ${s.name}`, body: `<div class="grid-f">${UI.field('Valor (R$)', UI.inp('amount', String(p.remaining || p.expected || '').replace('.', ','), 'inputmode="decimal"'))}${UI.field('Data', UI.inp('date', U.today(), 'type="date"'))}${UI.field('Mês de referência', UI.inp('refMonth', S.ym, 'type="month"'))}</div><div class="grid-f">${UI.field('Conta', UI.sel('accountId', [['', 'Sem conta'], ...d.accounts.map(a => [a.id, a.name])], (d.accounts[0] || {}).id))}${UI.field('Forma', UI.sel('method', [['Pix', 'Pix'], ['Transferência', 'Transferência'], ['Dinheiro', 'Dinheiro'], ['Cartão', 'Cartão']], 'Pix'))}</div><div class="note">Em ${e(U.monthLabel(S.ym))}: previsto ${U.money(p.expected)}, recebido ${U.money(p.paid)}.</div>`, foot: `<button class="btn" data-act="closeModal">Cancelar</button><button class="btn primary" id="psOk">Registrar</button>`, onMount: m => m.querySelector('#psOk').onclick = () => { const f = UI.form(m); const amount = U.parseMoney(f.amount); if (!amount) return UI.toast('Informe o valor.'); d.tx.push({ id: U.uid('t'), kind: 'income', desc: `${f.method} recebido`, payer: s.name, amount, date: f.date, categoryId: s.plan === 'online' ? 'inc_online' : 'inc_personal', accountId: f.accountId, studentId: s.id, refMonth: f.refMonth, status: 'confirmado', source: 'manual', reconciled: { type: 'student', auto: false, at: new Date().toISOString() } }); Dom.log('Pagamento de aluno', `${s.name} · ${U.money(amount)} (${U.monthShort(f.refMonth)})`); save('tx', 'log'); UI.closeModal(); UI.toast(`Pagamento de ${U.firstName(s.name)} registrado`); } });
};

function studentForm(s) {
  const d = D(), st = d.settings, isNew = !s.id;
  let slots = (s.slots || []).filter(sl => !sl.to || sl.to >= U.today()).map(x => ({ ...x }));
  const slotRow = (sl, i) => `<div class="slot-row" data-i="${i}">${UI.field(i ? '' : 'Dia da semana', `<select class="inp" data-slot="dow">${UI.opts(U.DOW.map((x, j) => [j, x]), sl.dow)}</select>`)}${UI.field(i ? '' : 'Horário', `<input class="inp" type="time" data-slot="time" value="${e(sl.time || '07:00')}">`)}${UI.field(i ? '' : 'Duração (min)', `<input class="inp" type="number" min="15" step="5" data-slot="duration" value="${e(sl.duration || s.duration || st.defaultDuration || 60)}">`)}<button type="button" class="btn ghost icon" data-act="slotDel" data-i="${i}" aria-label="Remover horário">${I('x')}</button></div>`;
  const r = s.rules || { makeupOnCancel: true, cancelNoticeHours: 12 };
  const body = `
  <div class="row" style="gap:14px"><div id="phPrev">${UI.avatar(s, true)}</div><div class="field"><label>Foto (opcional)</label><input type="file" accept="image/*" id="phFile" class="inp" style="padding-top:5px;max-width:260px"></div></div>
  <div class="grid-f">${UI.field('Nome completo', UI.inp('name', s.name, 'required'))}${UI.field('Telefone / WhatsApp', UI.inp('phone', s.phone, 'inputmode="tel" placeholder="(11) 99999-9999"'))}${UI.field('E-mail', UI.inp('email', s.email, 'type="email"'))}</div>
  <div class="grid-f">${UI.field('Modalidade', UI.sel('plan', Object.entries(PLANS), s.plan || 'mensal'))}${UI.field('Status', UI.sel('status', [['ativo', 'Ativo'], ['pausado', 'Pausado'], ['inativo', 'Inativo']], s.status || 'ativo'))}${UI.field('Data de início', UI.inp('start', s.start || U.today(), 'type="date"'))}${UI.field('Data de término (opcional)', UI.inp('end', s.end, 'type="date"'))}</div>
  <div class="grid-f">${UI.field('Mensalidade / valor do pacote (R$)', UI.inp('fee', s.fee ? String(s.fee).replace('.', ',') : '', 'inputmode="decimal"'))}${UI.field('Valor por aula (avulsa)', UI.inp('perLesson', s.perLesson ? String(s.perLesson).replace('.', ',') : '', 'inputmode="decimal"'))}${UI.field('Aulas contratadas', UI.inp('packageLessons', s.packageLessons || '', 'type="number" min="0"'))}${UI.field('Dia de vencimento', UI.inp('dueDay', s.dueDay || 10, 'type="number" min="1" max="31"'))}</div>
  <div class="grid-f">${UI.field('Local de atendimento', UI.inp('location', s.location || st.defaultLocation, 'placeholder="Ex.: The Beat, condomínio"'))}${UI.field('Duração padrão (min)', UI.inp('duration', s.duration || st.defaultDuration || 60, 'type="number" min="15" step="5"'))}</div>
  <div class="field"><label>Dias e horários fixos (alimentam a agenda automaticamente)</label><div class="slots" id="slots">${slots.map(slotRow).join('')}</div><div><button type="button" class="btn sm" data-act="slotAdd">${I('plus')} Adicionar horário</button></div></div>
  ${!isNew ? `<div class="field"><label>Aplicar mudança de horários</label>${UI.sel('scope', [['futuras', 'A partir de hoje (mantém o histórico)'], ['todas', 'Em toda a recorrência (reescreve o passado)']], 'futuras')}</div>` : ''}
  <div class="field"><label>Regras de cancelamento, faltas e reposição</label><div class="g" style="gap:8px">${UI.chk('makeupOnCancel', r.makeupOnCancel !== false, 'Cancelamento pelo aluno dá direito a reposição')}<div class="row" style="gap:8px;padding-left:23px"><span class="fg2" style="font-size:13px">com aviso mínimo de</span><input class="inp" id="f_cancelNoticeHours" name="cancelNoticeHours" type="number" min="0" style="width:80px" value="${e(r.cancelNoticeHours ?? 12)}"><span class="fg2" style="font-size:13px">horas</span></div>${UI.chk('makeupOnAbsence', r.makeupOnAbsence, 'Falta sem aviso dá direito a reposição')}${UI.chk('chargeAbsence', r.chargeAbsence, 'Cobrar falta (pagamento por aula)')}</div></div>
  ${UI.field('Pagadores alternativos (conciliação)', UI.inp('aliases', (s.aliases || []).join(', '), 'placeholder="Ex.: nome do responsável que faz o Pix"'))}
  ${UI.field('Observações', UI.area('notes', s.notes))}
  <div id="stWarn"></div>`;
  let photo = s.photo || '';
  let forced = false;
  UI.modal({ title: isNew ? 'Novo aluno' : `Editar ${s.name}`, wide: true, body, foot: `<button class="btn" data-act="closeModal">Cancelar</button><button class="btn primary" id="stSave">Salvar aluno</button>`, onMount: m => {
    const readSlots = () => [...m.querySelectorAll('.slot-row')].map((row, i) => ({ ...(slots[i] || {}), dow: Number(row.querySelector('[data-slot=dow]').value), time: row.querySelector('[data-slot=time]').value, duration: Number(row.querySelector('[data-slot=duration]').value) || 60 }));
    const redraw = () => { m.querySelector('#slots').innerHTML = slots.map(slotRow).join(''); };
    m.addEventListener('click', ev => { const a = ev.target.closest('[data-act=slotAdd],[data-act=slotDel]'); if (!a) return; ev.stopPropagation(); slots = readSlots(); if (a.dataset.act === 'slotAdd') slots.push({ dow: 1, time: '07:00', duration: Number(m.querySelector('[name=duration]').value) || 60 }); else slots.splice(Number(a.dataset.i), 1); redraw(); forced = false; }, true);
    m.querySelector('#phFile').onchange = ev => { const f = ev.target.files[0]; if (!f) return; const img = new Image(); const rd = new FileReader(); rd.onload = () => { img.onload = () => { const c = document.createElement('canvas'); const sz = 160; c.width = c.height = sz; const g = c.getContext('2d'); const r_ = Math.max(sz / img.width, sz / img.height); g.drawImage(img, (sz - img.width * r_) / 2, (sz - img.height * r_) / 2, img.width * r_, img.height * r_); photo = c.toDataURL('image/jpeg', .82); m.querySelector('#phPrev').innerHTML = `<div class="av lg"><img src="${photo}" alt=""></div>`; }; img.src = rd.result; }; rd.readAsDataURL(f); };
    m.querySelector('#stSave').onclick = () => {
      const f = UI.form(m); if (!f.name) return UI.toast('Informe o nome do aluno.');
      const newSlots = readSlots();
      const dur = Number(f.duration) || 60;
      if (!forced) { const cf = Dom.slotConflicts(newSlots.filter(ns => !slots.find(o => o.id && o.id === ns.id && o.dow === ns.dow && o.time === ns.time)), s.id, dur); if (cf.length) { m.querySelector('#stWarn').innerHTML = `<div class="warnbox"><b>Conflitos de horário encontrados</b><ul>${cf.slice(0, 6).map(c => `<li>${e(c)}</li>`).join('')}</ul><div style="margin-top:6px">Clique em salvar novamente para confirmar mesmo assim.</div></div>`; forced = true; m.querySelector('#stWarn').scrollIntoView({ block: 'nearest' }); return; } }
      const o = { name: f.name, phone: f.phone, email: f.email, plan: f.plan, status: f.status, start: f.start, end: f.end, fee: U.parseMoney(f.fee), perLesson: U.parseMoney(f.perLesson), packageLessons: Number(f.packageLessons) || 0, dueDay: U.clamp(Number(f.dueDay) || 10, 1, 31), location: f.location, duration: dur, notes: f.notes, aliases: f.aliases.split(',').map(x => x.trim()).filter(Boolean), photo, rules: { makeupOnCancel: f.makeupOnCancel, cancelNoticeHours: Number(f.cancelNoticeHours) || 0, makeupOnAbsence: f.makeupOnAbsence, chargeAbsence: f.chargeAbsence } };
      if (o.status === 'pausado' && s.status !== 'pausado') o.pausedFrom = U.today();
      if (isNew) {
        const st_ = { id: U.uid('s'), ...o, slots: newSlots.map(x => ({ id: U.uid('sl'), dow: x.dow, time: x.time, duration: x.duration, from: o.start, to: '' })) };
        d.students.push(st_); Dom.log('Aluno cadastrado', `${o.name} · ${PLANS[o.plan]} · ${newSlots.length} horário(s)`);
      } else {
        const old = s.slots || [];
        if (f.scope === 'todas') { s.slots = newSlots.map(x => ({ id: x.id || U.uid('sl'), dow: x.dow, time: x.time, duration: x.duration, from: x.from || o.start, to: '' })); }
        else {
          const today = U.today(), yest = U.addDays(today, -1); const keep = [];
          old.forEach(ol => { if (ol.to && ol.to < today) { keep.push(ol); return; } const same = newSlots.find(n => n.id === ol.id && n.dow === ol.dow && n.time === ol.time); if (same) { ol.duration = same.duration; keep.push(ol); } else if ((ol.from || o.start) < today) keep.push({ ...ol, to: yest }); });
          newSlots.forEach(n => { if (!keep.find(k_ => k_.id === n.id && (!k_.to || k_.to >= today))) keep.push({ id: U.uid('sl'), dow: n.dow, time: n.time, duration: n.duration, from: today > o.start ? today : o.start, to: '' }); });
          s.slots = keep;
        }
        Object.assign(s, o); Dom.log('Aluno atualizado', `${o.name}${f.scope ? ` (horários: ${f.scope === 'todas' ? 'toda a recorrência' : 'a partir de hoje'})` : ''}`);
      }
      save('students', 'log'); UI.closeModal(); UI.toast(isNew ? 'Aluno cadastrado. A agenda e a previsão de receitas foram atualizadas.' : 'Aluno atualizado');
    };
  } });
}
