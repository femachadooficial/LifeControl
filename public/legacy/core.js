/* LIFE CONTROL — núcleo: utilidades, calendário brasileiro, armazenamento e regras de negócio.
   Módulos: U (utilidades), Cal (calendário/feriados), Store (persistência), Dom (regras de domínio). */
'use strict';

/* ───────────────────────── Utilidades ───────────────────────── */
const U = (() => {
  const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const brl0 = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
  const num = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
  const MONTHS = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
  const MONTHS_S = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
  const DOW = ['Domingo','Segunda-feira','Terça-feira','Quarta-feira','Quinta-feira','Sexta-feira','Sábado'];
  const DOW_S = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
  const today = () => iso(new Date());
  const ym = s => String(s).slice(0, 7);
  const curYM = () => ym(today());
  const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
  const addMonths = (k, n) => { const [y, m] = k.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
  const dim = k => { const [y, m] = k.split('-').map(Number); return new Date(y, m, 0).getDate(); };
  const diffDays = (a, b) => Math.round((parse(b) - parse(a)) / 86400000);
  const monthLabel = k => { const [y, m] = k.split('-').map(Number); return `${MONTHS[m - 1]} de ${y}`; };
  const monthShort = k => { const [y, m] = k.split('-').map(Number); return `${MONTHS_S[m - 1]}/${String(y).slice(2)}`; };
  const fdate = s => { if (!s) return '—'; const d = parse(s); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`; };
  const fdateS = s => { if (!s) return '—'; const d = parse(s); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`; };
  const money = v => brl.format(Number(v) || 0);
  const money0 = v => brl0.format(Number(v) || 0);
  const fnum = v => num.format(Number(v) || 0);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = (p = '') => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const toMin = t => { const [h, m] = String(t || '0:0').split(':').map(Number); return h * 60 + (m || 0); };
  const fromMin = m => `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`;
  const timeLabel = t => { const [h, m] = String(t).split(':'); return m === '00' ? `${Number(h)}h` : `${Number(h)}h${m}`; };
  const sum = (arr, f = x => x) => arr.reduce((a, x) => a + (Number(f(x)) || 0), 0);
  const parseMoney = v => {
    if (typeof v === 'number') return v;
    let s = String(v || '').replace(/[R$\s]/g, '');
    if (s.includes(',') && s.includes('.')) s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
    else if (s.includes(',')) s = s.replace(',', '.');
    const n = parseFloat(s); return isNaN(n) ? 0 : n;
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  const pct = v => `${num.format(v)}%`;
  const firstName = s => String(s || '').trim().split(/\s+/)[0] || '';
  return { MONTHS, MONTHS_S, DOW, DOW_S, pad, iso, parse, today, ym, curYM, addDays, addMonths, dim, diffDays, monthLabel, monthShort, fdate, fdateS, money, money0, fnum, esc, uid, norm, toMin, fromMin, timeLabel, sum, parseMoney, clamp, debounce, pct, firstName };
})();

/* ───────────────────────── Calendário brasileiro ───────────────────────── */
const Cal = (() => {
  function easter(y) {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
    return U.iso(new Date(y, month - 1, day));
  }
  const cache = {};
  function national(y) {
    if (cache[y]) return cache[y];
    const e = easter(y);
    const list = [
      [`${y}-01-01`, 'Confraternização Universal', 'nacional'],
      [U.addDays(e, -48), 'Carnaval (segunda)', 'facultativo'],
      [U.addDays(e, -47), 'Carnaval (terça)', 'facultativo'],
      [U.addDays(e, -2), 'Sexta-feira Santa', 'nacional'],
      [`${y}-04-21`, 'Tiradentes', 'nacional'],
      [`${y}-05-01`, 'Dia do Trabalho', 'nacional'],
      [U.addDays(e, 60), 'Corpus Christi', 'facultativo'],
      [`${y}-09-07`, 'Independência do Brasil', 'nacional'],
      [`${y}-10-12`, 'Nossa Senhora Aparecida', 'nacional'],
      [`${y}-11-02`, 'Finados', 'nacional'],
      [`${y}-11-15`, 'Proclamação da República', 'nacional'],
      [`${y}-11-20`, 'Dia da Consciência Negra', 'nacional'],
      [`${y}-12-25`, 'Natal', 'nacional'],
    ].map(([date, name, kind]) => ({ date, name, kind }));
    return (cache[y] = list);
  }
  /** Feriados aplicáveis (nacionais + personalizados), respeitando configurações. */
  function holidays(y, settings) {
    const s = settings || {};
    const list = national(y).filter(h => !(s.disabledHolidays || []).includes(h.name)).map(h => ({ ...h, skip: h.kind === 'nacional' ? s.skipNational !== false : !!s.skipOptional }));
    (s.customHolidays || []).forEach(h => { if (String(h.date).startsWith(y)) list.push({ date: h.date, name: h.name, kind: 'personalizado', skip: h.skip !== false }); });
    return list;
  }
  function holidayOn(date, settings) { return holidays(Number(date.slice(0, 4)), settings).find(h => h.date === date) || null; }
  return { easter, national, holidays, holidayOn };
})();

/* ───────────────────────── Persistência ─────────────────────────
   Dados por usuário em data/users/<id>/ (privado, nem o dono do artefato vê).
   Ambientes separados: "demo" e "real" (prefixo do documento).
   Lançamentos financeiros são fragmentados por mês para escalar. */
const TABLES = ['settings', 'accounts', 'categories', 'students', 'makeups', 'overrides', 'absences', 'events', 'beat', 'goals', 'recurrences', 'notifState', 'log', 'connections'];
const Store = (() => {
  const st = { env: 'demo', mode: 'memory', db: null, uid: null, user: null, data: null, ready: false, loaded: { demo: false, real: false }, cache: { demo: null, real: null }, saving: 0, error: null, listeners: [] };
  const queue = new Map(); const inflight = new Map();
  const LS = 'lifecontrol:v1:';
  const lsGet = k => { try { return JSON.parse(localStorage.getItem(LS + k)); } catch { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(LS + k, JSON.stringify(v)); } catch {} };

  function emptyData() {
    const d = { tx: [] }; TABLES.forEach(t => d[t] = defaults(t)); return d;
  }
  function defaults(t) {
    switch (t) {
      case 'settings': return Dom.defaultSettings();
      case 'categories': return Dom.defaultCategories();
      case 'overrides': case 'notifState': case 'beat': return t === 'beat' ? { tasks: [], shifts: [] } : {};
      default: return [];
    }
  }
  /** Adaptador para o servidor próprio (Next.js + PostgreSQL), com a mesma interface do banco do Artifact. */
  const ServerDB = {
    collection: () => ({
      async get() {
        const r = await fetch('/api/docs', { cache: 'no-store' });
        if (r.status === 401) { location.href = '/login'; throw new Error('sessão'); }
        if (!r.ok) throw new Error('falha ' + r.status);
        const j = await r.json();
        return { docs: j.docs.map(x => ({ id: x.id, data: () => x.body })) };
      },
      doc: id => ({
        async set(body) {
          const r = await fetch('/api/docs/' + encodeURIComponent(id), { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
          if (r.status === 401) { location.href = '/login'; }
          if (!r.ok) throw { code: r.status === 413 ? 'quota_exceeded' : 'unavailable' };
        },
        async delete() {
          const r = await fetch('/api/docs/' + encodeURIComponent(id), { method: 'DELETE' });
          if (!r.ok) throw { code: 'unavailable' };
        },
      }),
    }),
  };
  function docId(table) { return `${st.env}_${table}`; }
  function col() { return st.db.collection('data/users/' + st.uid); }

  async function init(onChange) {
    st.listeners.push(onChange);
    st.env = lsGet('env') || 'demo';
    let db = null, user = null;
    if (window.LC_BACKEND) { st.db = ServerDB; st.uid = 'me'; st.mode = 'cloud'; st.server = true; await loadEnv('real'); return; } // no app hospedado, sempre abre nos dados reais; a demonstração fica em Configurações
    try { if (window.claude && window.claude.use) { [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); } } catch { db = null; }
    st.user = user;
    if (db && user) {
      try { st.uid = await user.id(); } catch { st.uid = null; }
    }
    if (db && st.uid) { st.db = db; st.mode = 'cloud'; }
    else { st.mode = (() => { try { localStorage.setItem(LS + 't', '1'); return 'local'; } catch { return 'memory'; } })(); }
    await loadEnv(st.env);
  }

  async function loadEnv(env) {
    st.env = env; lsSet('env', env);
    if (st.cache[env]) { st.data = st.cache[env]; emit(); return; }
    let raw = null;
    if (st.mode === 'cloud') {
      try {
        const snap = await withTimeout(col().get(), 12000);
        raw = {}; snap.docs.forEach(d => { if (d.id.startsWith(env + '_')) raw[d.id.slice(env.length + 1)] = JSON.parse(JSON.stringify(d.data())); }); // cópia editável: os documentos entregues pelo banco são congelados
      } catch (e) { st.error = 'Não foi possível acessar o banco de dados agora. Os dados podem estar desatualizados.'; raw = null; }
    } else if (st.mode === 'local') {
      raw = lsGet('data:' + env);
    }
    const data = emptyData();
    let found = false;
    if (raw && Object.keys(raw).length) {
      found = true;
      if (st.mode === 'cloud') {
        TABLES.forEach(t => { if (raw[t] && raw[t].v !== undefined) data[t] = raw[t].v; });
        Object.keys(raw).filter(k => k.startsWith('tx_')).forEach(k => { data.tx.push(...(raw[k].items || [])); });
      } else { Object.assign(data, raw); }
    }
    data.settings = { ...Dom.defaultSettings(), ...(data.settings || {}) };
    if (!found && env === 'demo') { Object.assign(data, Demo.build()); data._unsaved = true; }
    data._env = env;
    st.data = data; st.cache[env] = data; st.loaded[env] = true; st.ready = true;
    emit();
  }
  function withTimeout(p, ms) { return Promise.race([p, new Promise((_, r) => setTimeout(() => r(new Error('timeout')), ms))]); }
  function emit() { st.listeners.forEach(f => { try { f(); } catch (e) { console.error(e); } }); }

  /** Marca tabelas alteradas para gravação (agrupada). */
  function touch(...tables) {
    const d = st.data; if (!d) return;
    if (d._unsaved) { d._unsaved = false; TABLES.forEach(t => schedule(t)); scheduleTxAll(); }
    tables.forEach(t => { if (t === 'tx') scheduleTxAll(); else if (t.startsWith('tx:')) schedule('tx_' + t.slice(3)); else schedule(t); });
    emit();
  }
  let txMonthsSaved = null;
  function scheduleTxAll() {
    const months = new Set(st.data.tx.map(t => U.ym(t.date)));
    (txMonthsSaved || []).forEach(m => months.add(m));
    months.forEach(m => schedule('tx_' + m));
  }
  const flush = U.debounce(() => { const keys = [...queue.keys()]; queue.clear(); keys.forEach(write); }, 600);
  function schedule(key) { queue.set(key, st.env); flush(); }

  async function write(key) {
    const env = st.env, d = st.cache[env]; if (!d) return;
    if (st.mode === 'local') { const copy = { ...d }; delete copy._env; delete copy._unsaved; lsSet('data:' + env, copy); return; }
    if (st.mode !== 'cloud') return;
    const id = `${env}_${key}`;
    if (inflight.get(id)) { inflight.set(id, 'again'); return; }
    inflight.set(id, true); st.saving++; emitSave();
    try {
      let body;
      if (key.startsWith('tx_')) { const m = key.slice(3); const items = d.tx.filter(t => U.ym(t.date) === m); body = { items, updatedAt: new Date().toISOString() }; if (!items.length) { await col().doc(id).delete(); body = null; } }
      else body = { v: d[key], updatedAt: new Date().toISOString() };
      if (body) await col().doc(id).set(JSON.parse(JSON.stringify(body)));
      st.error = null;
    } catch (e) {
      st.error = e && e.code === 'quota_exceeded' ? 'Limite de armazenamento atingido. Exporte um backup e remova dados antigos.' : 'Falha ao salvar. Tentaremos novamente na próxima alteração.';
      console.error(e);
    } finally {
      const again = inflight.get(id) === 'again'; inflight.delete(id); st.saving--; emitSave();
      if (again) write(key);
    }
  }
  function emitSave() { const el = document.getElementById('saveState'); if (el) el.dataset.state = st.saving ? 'saving' : (st.error ? 'error' : 'ok'); }

  async function switchEnv(env) { await loadEnv(env); }
  /** Apaga todos os documentos de um ambiente. */
  async function wipe(env) {
    if (st.mode === 'cloud') {
      try { const snap = await col().get(); for (const d of snap.docs) if (d.id.startsWith(env + '_')) await col().doc(d.id).delete(); } catch (e) { console.error(e); }
    } else if (st.mode === 'local') { try { localStorage.removeItem(LS + 'data:' + env); } catch {} }
    st.cache[env] = null;
  }
  async function replaceData(obj) {
    const d = emptyData(); Object.assign(d, obj); d.settings = { ...Dom.defaultSettings(), ...(d.settings || {}) }; d._env = st.env;
    await wipe(st.env); st.cache[st.env] = d; st.data = d; touch(...TABLES, 'tx');
  }
  return { st, init, touch, switchEnv, wipe, replaceData, get d() { return st.data; } };
})();

/* ───────────────────────── Regras de domínio ───────────────────────── */
const LESSON_STATUS = {
  agendada: { label: 'Agendada', tone: 'neutral' },
  realizada: { label: 'Realizada', tone: 'pos' },
  falta: { label: 'Falta do aluno', tone: 'neg' },
  cancelada_aluno: { label: 'Cancelada pelo aluno', tone: 'warn' },
  cancelada_prof: { label: 'Cancelada pelo professor', tone: 'warn' },
  reposicao_pendente: { label: 'Reposição pendente', tone: 'warn' },
  reposicao_realizada: { label: 'Reposição realizada', tone: 'pos' },
};
const PAY_STATUS = {
  pago: { label: 'Pago', tone: 'pos' }, pendente: { label: 'Pendente', tone: 'neutral' }, proximo: { label: 'Próximo do vencimento', tone: 'warn' },
  atrasado: { label: 'Atrasado', tone: 'neg' }, parcial: { label: 'Pagamento parcial', tone: 'warn' }, isento: { label: 'Sem cobrança', tone: 'neutral' },
};
const PLANS = { mensal: 'Mensalidade fixa', pacote: 'Pacote de aulas', avulsa: 'Pagamento por aula', online: 'Consultoria on-line' };
const EVENT_CATS = {
  personal: { label: 'Personal trainer', color: 'var(--c1)' }, beat: { label: 'The Beat', color: 'var(--c2)' }, pessoal: { label: 'Compromissos pessoais', color: 'var(--c3)' },
  reuniao: { label: 'Reuniões', color: 'var(--c4)' }, estudos: { label: 'Estudos', color: 'var(--c5)' }, treino: { label: 'Treinos pessoais', color: 'var(--c6)' }, financeiro: { label: 'Compromissos financeiros', color: 'var(--c7)' },
};
const ACC_TYPES = { corrente: 'Conta corrente', poupanca: 'Poupança', investimento: 'Investimentos', cartao: 'Cartão de crédito', carteira: 'Carteira / dinheiro' };

const Dom = (() => {
  const d = () => Store.d;
  function defaultSettings() {
    return {
      ownerName: '', beatSalary: 0, beatPayDay: 5, leadDays: 3, billLeadDays: 5, lessonLeadHours: 2,
      skipNational: true, skipOptional: false, customHolidays: [], disabledHolidays: [], vacations: [], blocks: [],
      autoReconcile: false, autoThreshold: 90, defaultDuration: 60, defaultLocation: '',
      notif: { vencimento: true, atraso: true, contas: true, aulas: true, conflitos: true, reposicoes: true, recebimentos: true, metas: true, orcamento: true, sync: true, agendas: true },
      message: 'Olá, [nome]! Tudo bem?\n\nSegue nossa programação de treinamentos para o mês de [mês]. Confira as datas e horários das nossas aulas para que possamos manter nossa organização e continuidade no planejamento.\n\nConto com você!',
      sentSchedules: {}, agendaCats: Object.keys(EVENT_CATS), workStart: '06:00', workEnd: '22:00',
    };
  }
  function defaultCategories() {
    const inc = [['inc_beat', 'Salário The Beat'], ['inc_personal', 'Personal trainer'], ['inc_online', 'Consultoria on-line'], ['inc_bonus', 'Bonificações'], ['inc_extra', 'Receitas extras'], ['inc_invest', 'Rendimentos de investimentos'], ['inc_other', 'Outras receitas']];
    const exp = [['exp_home', 'Moradia'], ['exp_loan', 'Financiamentos'], ['exp_car', 'Veículo'], ['exp_fuel', 'Combustível'], ['exp_food', 'Alimentação'], ['exp_health', 'Saúde'], ['exp_edu', 'Educação'], ['exp_fun', 'Lazer'], ['exp_subs', 'Assinaturas'], ['exp_card', 'Cartões de crédito'], ['exp_shop', 'Compras pessoais'], ['exp_other', 'Outras despesas']];
    return [...inc.map(([id, name]) => ({ id, name, kind: 'income', builtin: true, budget: 0 })), ...exp.map(([id, name]) => ({ id, name, kind: 'expense', builtin: true, budget: 0 }))];
  }
  const cat = id => d().categories.find(c => c.id === id);
  const catName = id => (cat(id) || {}).name || 'Sem categoria';
  const student = id => d().students.find(s => s.id === id);
  const account = id => d().accounts.find(a => a.id === id);

  function log(action, detail) {
    const l = d().log; l.unshift({ ts: new Date().toISOString(), action, detail });
    if (l.length > 400) l.length = 400;
  }

  /* ── Aulas ── */
  function slotActive(slot, date) { return (!slot.from || date >= slot.from) && (!slot.to || date <= slot.to); }
  function inVacation(date) { return (d().settings.vacations || []).find(v => date >= v.from && date <= v.to); }
  function studentAbsence(sid, date) { return d().absences.find(a => a.studentId === sid && date >= a.from && date <= a.to); }

  /** Gera todas as aulas de um mês a partir dos horários fixos, aplicando feriados, férias, ausências, alterações e reposições. */
  function monthLessons(k, opts = {}) {
    const out = [], skipped = [];
    const days = U.dim(k), s = d().settings;
    const studs = d().students.filter(x => (opts.studentId ? x.id === opts.studentId : true) && x.plan !== 'online');
    for (const st of studs) {
      if (st.status === 'inativo' && !st.end) continue;
      for (let i = 1; i <= days; i++) {
        const date = `${k}-${U.pad(i)}`; const dow = U.parse(date).getDay();
        if (st.start && date < st.start) continue;
        if (st.end && date > st.end) continue;
        if (st.status === 'pausado' && (!st.pausedFrom || date >= st.pausedFrom)) continue;
        if (st.status === 'inativo' && st.end && date > st.end) continue;
        for (const slot of st.slots || []) {
          if (Number(slot.dow) !== dow || !slotActive(slot, date)) continue;
          const key = `${st.id}|${date}|${slot.id}`;
          const hol = Cal.holidayOn(date, s);
          if (hol && hol.skip) { skipped.push({ studentId: st.id, date, time: slot.time, reason: `Feriado: ${hol.name}` }); continue; }
          const vac = inVacation(date); if (vac) { skipped.push({ studentId: st.id, date, time: slot.time, reason: `Férias: ${vac.label || 'professor'}` }); continue; }
          const ab = studentAbsence(st.id, date); if (ab) { skipped.push({ studentId: st.id, date, time: slot.time, reason: `Ausência programada: ${ab.reason || 'aluno'}` }); continue; }
          const ov = d().overrides[key] || {};
          const dt = ov.date || date;
          if (U.ym(dt) !== k && ov.date) continue; // movida para outro mês: aparece lá
          out.push({ key, studentId: st.id, date: dt, time: ov.time || slot.time, duration: Number(ov.duration || slot.duration || st.duration || 60), status: ov.status || 'agendada', kind: 'regular', origDate: date, moved: !!(ov.date || ov.time), note: ov.note || '', slotId: slot.id, location: st.location || '' });
        }
      }
    }
    // aulas movidas de outro mês para este
    Object.entries(d().overrides).forEach(([key, ov]) => {
      if (!ov.date || U.ym(ov.date) !== k) return;
      const [sid, orig, slotId] = key.split('|'); if (U.ym(orig) === k) return;
      if (opts.studentId && sid !== opts.studentId) return;
      const st = student(sid); if (!st) return; const slot = (st.slots || []).find(x => x.id === slotId); if (!slot) return;
      out.push({ key, studentId: sid, date: ov.date, time: ov.time || slot.time, duration: Number(ov.duration || slot.duration || st.duration || 60), status: ov.status || 'agendada', kind: 'regular', origDate: orig, moved: true, note: ov.note || '', slotId, location: st.location || '' });
    });
    d().makeups.filter(m => U.ym(m.date) === k && (!opts.studentId || m.studentId === opts.studentId)).forEach(m => {
      const st = student(m.studentId); if (!st) return;
      out.push({ key: 'mk|' + m.id, makeupId: m.id, studentId: m.studentId, date: m.date, time: m.time, duration: Number(m.duration || st.duration || 60), status: m.status || 'agendada', kind: m.type || 'reposicao', note: m.note || '', location: m.location || st.location || '' });
    });
    out.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    return opts.withSkipped ? { lessons: out, skipped } : out;
  }
  const isDone = l => l.status === 'realizada' || l.status === 'reposicao_realizada';
  const isCancelled = l => ['cancelada_aluno', 'cancelada_prof', 'falta', 'reposicao_pendente'].includes(l.status);
  function lessonsRange(from, to, opts) {
    const res = []; let k = U.ym(from); const end = U.ym(to);
    while (k <= end) { res.push(...monthLessons(k, opts)); k = U.addMonths(k, 1); }
    return res.filter(l => l.date >= from && l.date <= to);
  }
  /** Créditos de reposição: cancelamentos com direito − reposições já marcadas. */
  function makeupCredits(sid) {
    const st = student(sid); if (!st) return 0;
    const r = st.rules || {};
    const from = U.addMonths(U.curYM(), -5) + '-01', to = U.addMonths(U.curYM(), 1) + '-' + U.dim(U.addMonths(U.curYM(), 1));
    const ls = lessonsRange(from, to, { studentId: sid }).filter(l => l.kind === 'regular');
    let rights = 0;
    ls.forEach(l => {
      if (l.status === 'cancelada_prof' || l.status === 'reposicao_pendente') rights++;
      else if (l.status === 'cancelada_aluno' && r.makeupOnCancel !== false) rights++;
      else if (l.status === 'falta' && r.makeupOnAbsence) rights++;
    });
    const used = d().makeups.filter(m => m.studentId === sid && m.type !== 'extra' && m.date >= from).length;
    return Math.max(0, rights - used);
  }

  /** Detecta conflitos com outras aulas, turnos The Beat, bloqueios e eventos. */
  function conflicts(date, time, duration, ignoreKey, ignoreStudent) {
    const a = U.toMin(time), b = a + Number(duration || 60), res = [];
    const overlap = (s, e) => s < b && e > a;
    monthLessons(U.ym(date)).forEach(l => {
      if (l.date !== date || l.key === ignoreKey || isCancelled(l)) return;
      if (ignoreStudent && l.studentId === ignoreStudent && !ignoreKey) return;
      const s = U.toMin(l.time); if (overlap(s, s + l.duration)) res.push(`Aula com ${(student(l.studentId) || {}).name} às ${l.time}`);
    });
    const dow = U.parse(date).getDay();
    (d().beat.shifts || []).forEach(sh => { if (Number(sh.dow) === dow && overlap(U.toMin(sh.start), U.toMin(sh.end))) res.push(`Horário na The Beat (${sh.start}–${sh.end})`); });
    (d().settings.blocks || []).forEach(bl => { if ((bl.date ? bl.date === date : Number(bl.dow) === dow) && overlap(U.toMin(bl.start), U.toMin(bl.end))) res.push(`Bloqueio pessoal: ${bl.label || ''} (${bl.start}–${bl.end})`); });
    d().events.forEach(ev => { if (ev.date === date && !ev.allDay && ev.start && overlap(U.toMin(ev.start), U.toMin(ev.end || U.fromMin(U.toMin(ev.start) + 60)))) res.push(`Compromisso: ${ev.title} (${ev.start})`); });
    return res;
  }
  /** Verifica conflitos de um conjunto de horários semanais (cadastro de aluno). */
  function slotConflicts(slots, sid, duration) {
    const res = []; const k = U.curYM();
    slots.forEach(sl => {
      // primeira ocorrência futura do dia da semana
      let dt = U.today(); for (let i = 0; i < 7; i++) { if (U.parse(dt).getDay() === Number(sl.dow)) break; dt = U.addDays(dt, 1); }
      conflicts(dt, sl.time, sl.duration || duration, null, sid).forEach(c => res.push(`${U.DOW[sl.dow]} ${sl.time}: ${c}`));
    });
    return [...new Set(res)];
  }

  /* ── Financeiro ── */
  const confirmed = t => t.status !== 'previsto';
  function txMonth(k) { return d().tx.filter(t => U.ym(t.date) === k); }
  function monthTotals(k) {
    const list = txMonth(k).filter(confirmed);
    const inc = list.filter(t => t.kind === 'income'), exp = list.filter(t => t.kind === 'expense');
    const income = U.sum(inc, t => t.amount), expense = U.sum(exp, t => t.amount);
    const beat = U.sum(inc.filter(isBeat), t => t.amount);
    const personal = U.sum(inc.filter(t => t.categoryId === 'inc_personal' || t.categoryId === 'inc_online' || t.studentId), t => t.amount);
    return { income, expense, net: income - expense, beat, personal };
  }
  const isBeat = t => t.kind === 'income' && (t.categoryId === 'inc_beat' || t.beat);
  function accountBalance(acc, until) {
    let b = Number(acc.initialBalance) || 0;
    d().tx.forEach(t => {
      if (!confirmed(t) || t.accountId !== acc.id || (until && t.date > until)) return;
      if (t.kind === 'income') b += t.amount; else if (t.kind === 'expense') b -= t.amount;
      else if (t.kind === 'transfer') b += t.dir === 'in' ? t.amount : -t.amount;
    });
    return b;
  }
  function balances(until) {
    let cash = 0, cards = 0, invest = 0;
    d().accounts.filter(a => !a.archived).forEach(a => { const b = accountBalance(a, until); if (a.type === 'cartao') cards += b; else if (a.type === 'investimento') invest += b; else cash += b; });
    return { cash, cards, invest, total: cash + invest, netWorth: cash + invest + cards };
  }

  /* ── Mensalidades ── */
  function dueDate(st, k) { const day = U.clamp(Number(st.dueDay) || 10, 1, U.dim(k)); return `${k}-${U.pad(day)}`; }
  function studentExpected(st, k) {
    if (!st) return 0;
    const mEnd = `${k}-${U.pad(U.dim(k))}`, mStart = `${k}-01`;
    if (st.start && st.start > mEnd) return 0;
    if (st.end && st.end < mStart) return 0;
    if (st.status === 'pausado' || (st.status === 'inativo' && !st.end)) return 0;
    if (st.plan === 'avulsa') return monthLessons(k, { studentId: st.id }).filter(l => l.kind !== 'reposicao' && (isDone(l) || l.status === 'agendada' || (l.status === 'falta' && st.rules?.chargeAbsence))).length * (Number(st.perLesson) || 0);
    return Number(st.fee) || 0;
  }
  function studentPaid(sid, k) { return U.sum(d().tx.filter(t => t.kind === 'income' && t.studentId === sid && (t.refMonth || U.ym(t.date)) === k && confirmed(t)), t => t.amount); }
  function payStatus(st, k = U.curYM()) {
    const expected = studentExpected(st, k), paid = studentPaid(st.id, k);
    const due = dueDate(st, k), today = U.today(), lead = Number(d().settings.leadDays) || 3;
    let status;
    if (expected <= 0) status = paid > 0 ? 'pago' : 'isento';
    else if (paid >= expected - 0.009) status = 'pago';
    else if (paid > 0) status = today > due ? 'atrasado' : 'parcial';
    else if (today > due && k <= U.curYM()) status = 'atrasado';
    else if (U.diffDays(today, due) <= lead && k === U.curYM()) status = 'proximo';
    else status = 'pendente';
    if (paid > 0 && paid < expected - 0.009) status = 'parcial';
    return { expected, paid, remaining: Math.max(0, expected - paid), due, status, daysLate: today > due ? U.diffDays(due, today) : 0 };
  }
  function studentsActive() { return d().students.filter(s => s.status === 'ativo'); }

  /* ── Recorrências (contas fixas e receitas recorrentes) ── */
  function recurrenceDue(r, k) { if (r.active === false) return false; if (r.startMonth && k < r.startMonth) return false; if (r.endMonth && k > r.endMonth) return false; return true; }
  function recDate(r, k) { return `${k}-${U.pad(U.clamp(Number(r.day) || 1, 1, U.dim(k)))}`; }
  function recPaid(r, k) { const txId = (r.paid || {})[k]; return txId && d().tx.find(t => t.id === txId); }
  function upcomingBills(days) {
    const today = U.today(), until = U.addDays(today, days ?? (Number(d().settings.billLeadDays) || 5)), res = [];
    [U.addMonths(U.curYM(), -1), U.curYM(), U.addMonths(U.curYM(), 1)].forEach(k => {
      d().recurrences.filter(r => r.kind === 'expense' && recurrenceDue(r, k) && !recPaid(r, k)).forEach(r => { const dt = recDate(r, k); if (dt <= until && (dt >= U.addDays(today, -40))) res.push({ id: r.id, k, desc: r.desc, amount: Number(r.amount), date: dt, overdue: dt < today, type: 'rec' }); });
    });
    d().tx.filter(t => t.kind === 'expense' && t.status === 'previsto' && t.date <= until).forEach(t => res.push({ id: t.id, desc: t.desc, amount: t.amount, date: t.date, overdue: t.date < today, type: 'tx' }));
    return res.sort((a, b) => a.date.localeCompare(b.date));
  }

  /* ── Projeção ── */
  function projection(months = 12) {
    const res = []; let bal = balances().netWorth; const cur = U.curYM();
    const varAvg = (() => { const ks = [1, 2, 3].map(i => U.addMonths(cur, -i)); const vals = ks.map(k => U.sum(txMonth(k).filter(t => t.kind === 'expense' && confirmed(t) && !t.recId && !t.installment), t => t.amount)); const nz = vals.filter(v => v > 0); return nz.length ? U.sum(nz) / nz.length : 0; })();
    for (let i = 0; i <= months; i++) {
      const k = U.addMonths(cur, i);
      let income = 0, expense = 0, detail = {};
      const studs = d().students.filter(s => s.status === 'ativo');
      const stud = U.sum(studs, s => i === 0 ? payStatus(s, k).remaining : (s.plan === 'avulsa' ? U.sum((s.slots || []), () => 4.3) * (Number(s.perLesson) || 0) : studentExpected(s, k)));
      const beatCfg = Number(d().settings.beatSalary) || 0;
      const beatRec = i === 0 ? Math.max(0, beatCfg - monthTotals(k).beat) : beatCfg;
      const recInc = U.sum(d().recurrences.filter(r => r.kind === 'income' && recurrenceDue(r, k) && !(i === 0 && recPaid(r, k))), r => r.amount);
      const recExp = U.sum(d().recurrences.filter(r => r.kind === 'expense' && recurrenceDue(r, k) && !(i === 0 && recPaid(r, k))), r => r.amount);
      const planned = txMonth(k).filter(t => t.status === 'previsto');
      const plInc = U.sum(planned.filter(t => t.kind === 'income'), t => t.amount), plExp = U.sum(planned.filter(t => t.kind === 'expense'), t => t.amount);
      const variable = i === 0 ? Math.max(0, varAvg - U.sum(txMonth(k).filter(t => t.kind === 'expense' && confirmed(t) && !t.recId && !t.installment), t => t.amount)) : varAvg;
      income = stud + beatRec + recInc + plInc; expense = recExp + plExp + variable;
      detail = { stud, beat: beatRec, recInc, plInc, recExp, plExp, variable };
      bal += income - expense;
      res.push({ k, income, expense, net: income - expense, balance: bal, detail });
    }
    return res;
  }
  function netWorthHistory(n = 12) {
    const res = []; const cur = U.curYM();
    for (let i = n - 1; i >= 0; i--) { const k = U.addMonths(cur, -i); const end = i === 0 ? U.today() : `${k}-${U.dim(k)}`; res.push({ k, v: balances(end).netWorth }); }
    return res;
  }

  /* ── Conciliação inteligente ── */
  function scoreMatch(t, st) {
    if (st.status === 'inativo') return null;
    const text = U.norm(`${t.payer || ''} ${t.desc || ''}`);
    const names = [st.name, ...(st.aliases || [])].map(U.norm);
    let nameScore = 0, why = [];
    const freq = {}; d().students.forEach(o => new Set(U.norm(o.name).split(/\s+/)).forEach(w => freq[w] = (freq[w] || 0) + 1));
    names.forEach(n => { let toks = n.split(/\s+/).filter(x => x.length >= 3 && !['dos', 'das'].includes(x)); const uniq = toks.filter(x => (freq[x] || 0) <= 1); if (uniq.length) toks = uniq; if (!toks.length) return; const hit = toks.filter(x => text.includes(x)).length; const sc = hit === toks.length ? 50 : hit >= 2 ? 40 : hit === 1 ? (toks.length === 1 ? 45 : 22) : 0; nameScore = Math.max(nameScore, sc); });
    if (nameScore) why.push(nameScore >= 40 ? 'nome do pagador confere' : 'nome parcialmente compatível');
    const k = U.ym(t.date); const ps = payStatus(st, k); const prev = payStatus(st, U.addMonths(k, -1));
    let amt = 0; const v = t.amount;
    if (ps.remaining > 0 && Math.abs(v - ps.remaining) < 0.01) { amt = 30; why.push('valor igual ao saldo em aberto'); }
    else if (Math.abs(v - ps.expected) < 0.01) { amt = 25; why.push('valor igual à mensalidade'); }
    else if (prev.remaining > 0 && Math.abs(v - prev.remaining) < 0.01) { amt = 22; why.push('valor igual ao saldo do mês anterior'); }
    else if (st.plan === 'avulsa' && Number(st.perLesson) > 0 && Math.abs(v / st.perLesson - Math.round(v / st.perLesson)) < 0.001 && Math.round(v / st.perLesson) <= 30) { amt = 25; why.push(`valor de ${Math.round(v / st.perLesson)} aula(s) avulsa(s)`); }
    else if (ps.expected && Math.abs(v - ps.expected) / ps.expected <= 0.1) { amt = 10; why.push('valor próximo da mensalidade'); }
    let dt = 0; const dd = Math.abs(U.diffDays(t.date, ps.due)); if (dd <= 5) { dt = 10; why.push('data próxima do vencimento'); }
    let hist = 0; const past = d().tx.filter(x => x.studentId === st.id && x.id !== t.id && x.payer && U.norm(x.payer) === U.norm(t.payer)); if (past.length) { hist = 10; why.push('pagador já usado por este aluno'); }
    const score = Math.min(100, nameScore + amt + dt + hist);
    if (!nameScore && !hist && amt < 25) return null;
    return { studentId: st.id, score, why, refMonth: (prev.remaining > 0 && Math.abs(v - prev.remaining) < 0.01 && amt === 22) ? U.addMonths(k, -1) : k };
  }
  function suggestions(t) {
    if (t.kind !== 'income' || t.studentId || t.categoryId === 'inc_beat' || t.ignoreMatch) return [];
    const res = d().students.map(st => scoreMatch(t, st)).filter(Boolean).sort((a, b) => b.score - a.score).slice(0, 3);
    const txt = U.norm(`${t.payer} ${t.desc}`);
    if (/\bbeat\b/.test(txt)) res.unshift({ beat: true, score: /salario|folha|pagto|pagamento/.test(txt) ? 92 : 75, why: ['descrição menciona The Beat'] });
    return res;
  }
  function pendingMatches() { return d().tx.filter(t => t.kind === 'income' && confirmed(t) && !t.studentId && !t.ignoreMatch && t.categoryId !== 'inc_beat' && !t.beat && suggestions(t).length); }
  function applyMatch(t, sug, auto) {
    if (sug.beat) { t.categoryId = 'inc_beat'; t.beat = true; t.reconciled = { type: 'beat', auto: !!auto, at: new Date().toISOString() }; log(auto ? 'Conciliação automática' : 'Conciliação', `${U.money(t.amount)} em ${U.fdate(t.date)} associado à The Beat`); return; }
    const st = student(sug.studentId); if (!st) return;
    t.studentId = st.id; t.refMonth = sug.refMonth || U.ym(t.date); t.categoryId = st.plan === 'online' ? 'inc_online' : 'inc_personal';
    t.reconciled = { type: 'student', auto: !!auto, score: sug.score, at: new Date().toISOString() };
    if (t.payer && !(st.aliases || []).map(U.norm).includes(U.norm(t.payer)) && U.norm(t.payer) !== U.norm(st.name)) { st.aliases = [...(st.aliases || []), t.payer]; }
    log(auto ? 'Conciliação automática' : 'Conciliação', `${U.money(t.amount)} de ${t.payer || t.desc} → ${st.name} (${U.monthLabel(t.refMonth)}, confiança ${sug.score}%)`);
  }
  function undoMatch(t) {
    const who = t.studentId ? (student(t.studentId) || {}).name : 'The Beat';
    log('Conciliação desfeita', `${U.money(t.amount)} em ${U.fdate(t.date)} desvinculado de ${who}`);
    delete t.studentId; delete t.refMonth; delete t.reconciled; if (t.beat) { delete t.beat; } t.categoryId = 'inc_other';
  }
  function autoReconcile(list) {
    const s = d().settings; let n = 0; if (!s.autoReconcile) return 0;
    list.forEach(t => { const sg = suggestions(t); if (sg.length && sg[0].score >= (Number(s.autoThreshold) || 90) && (sg.length === 1 || sg[0].score - sg[1].score >= 20)) { applyMatch(t, sg[0], true); n++; } });
    return n;
  }

  /* ── Importação de extratos (OFX / CSV) ── */
  const KEYWORDS = [[/posto|shell|ipiranga|petrobras|combust/, 'exp_fuel'], [/ifood|restaur|padaria|mercado|supermerc|assai|carrefour|pao de acucar|lanch/, 'exp_food'], [/farmac|drogaria|drogasil|unimed|hospital|clinica|odonto/, 'exp_health'], [/netflix|spotify|prime|disney|youtube|icloud|google one|assinatura/, 'exp_subs'], [/aluguel|condominio|energia|enel|light|cemig|sabesp|agua|internet|vivo|claro|tim/, 'exp_home'], [/financiamento|emprestimo|parcela/, 'exp_loan'], [/uber|99 |estacionamento|ipva|seguro auto|oficina|pedagio|sem parar/, 'exp_car'], [/curso|faculdade|udemy|livro|escola/, 'exp_edu'], [/cinema|show|ingresso|bar |viagem|hotel|airbnb/, 'exp_fun'], [/rendimento|juros|dividendo|cdb|tesouro/, 'inc_invest'], [/\bbeat\b/, 'inc_beat']];
  function guessCategory(desc, kind) { const n = U.norm(desc); for (const [re, id] of KEYWORDS) if (re.test(n) && cat(id) && cat(id).kind === kind) return id; return kind === 'income' ? 'inc_other' : 'exp_other'; }
  function parseOFX(text) {
    const out = []; const blocks = text.split(/<STMTTRN>/i).slice(1);
    const tag = (b, t) => { const m = b.match(new RegExp('<' + t + '>([^<\\r\\n]*)', 'i')); return m ? m[1].trim() : ''; };
    blocks.forEach(b => { const amt = U.parseMoney(tag(b, 'TRNAMT').replace(',', '.')); const dt = tag(b, 'DTPOSTED'); if (!dt) return; out.push({ date: `${dt.slice(0, 4)}-${dt.slice(4, 6)}-${dt.slice(6, 8)}`, amount: amt, desc: tag(b, 'MEMO') || tag(b, 'NAME'), payer: tag(b, 'NAME') || '', fitid: tag(b, 'FITID') }); });
    return out;
  }
  function parseCSV(text) {
    const lines = text.replace(/\r/g, '').split('\n').filter(l => l.trim()); if (lines.length < 2) return [];
    const delim = (lines[0].match(/;/g) || []).length >= (lines[0].match(/,/g) || []).length ? ';' : ',';
    const split = l => { const r = []; let cur = '', q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === delim && !q) { r.push(cur); cur = ''; } else cur += ch; } r.push(cur); return r.map(x => x.trim()); };
    const head = split(lines[0]).map(U.norm);
    const find = re => head.findIndex(h => re.test(h));
    const iD = find(/^data|date/), iDesc = find(/desc|hist|lanc|memo|titulo/), iV = find(/^valor|amount|quantia/), iP = find(/pagador|nome|favorec|contraparte/), iC = find(/credito|entrada/), iDb = find(/debito|saida/);
    if (iD < 0 || (iV < 0 && iC < 0)) throw new Error('Não encontrei as colunas de data e valor. Use cabeçalhos como "Data;Descrição;Valor".');
    return lines.slice(1).map(l => { const c = split(l); let ds = c[iD] || ''; let date; if (/^\d{2}\/\d{2}\/\d{4}/.test(ds)) { const [dd, mm, yy] = ds.slice(0, 10).split('/'); date = `${yy}-${mm}-${dd}`; } else date = ds.slice(0, 10); let amount = iV >= 0 ? U.parseMoney(c[iV]) : U.parseMoney(c[iC]) - Math.abs(U.parseMoney(c[iDb])); return { date, amount, desc: iDesc >= 0 ? c[iDesc] : '', payer: iP >= 0 ? c[iP] : '' }; }).filter(r => /^\d{4}-\d{2}-\d{2}$/.test(r.date) && r.amount);
  }
  /** Importa linhas para uma conta: evita duplicidade, classifica, detecta transferências entre contas próprias e concilia. */
  function importRows(rows, accountId, source = 'import') {
    let added = 0, dup = 0, transfers = 0; const newTx = [];
    rows.forEach(r => {
      const exists = d().tx.find(t => t.accountId === accountId && ((r.fitid && t.fitid === r.fitid) || (t.date === r.date && Math.abs((t.kind === 'expense' || t.dir === 'out' ? -t.amount : t.amount) - r.amount) < 0.01 && U.norm(t.desc) === U.norm(r.desc))));
      if (exists) { dup++; return; }
      const kind = r.amount >= 0 ? 'income' : 'expense';
      const t = { id: U.uid('t'), date: r.date, desc: r.desc || (kind === 'income' ? 'Recebimento' : 'Pagamento'), payer: r.payer || '', amount: Math.abs(r.amount), kind, categoryId: guessCategory(`${r.desc} ${r.payer}`, kind), accountId, status: 'confirmado', source, fitid: r.fitid || undefined, pix: /pix/i.test(r.desc || '') };
      if (t.categoryId === 'inc_beat') t.beat = true;
      d().tx.push(t); newTx.push(t); added++;
    });
    // transferências entre contas próprias: mesmo valor, sinais opostos, contas diferentes, até 2 dias
    newTx.forEach(t => {
      if (t.kind === 'transfer') return;
      const pair = d().tx.find(o => o !== t && o.accountId !== t.accountId && o.kind !== 'transfer' && o.kind !== t.kind && Math.abs(o.amount - t.amount) < 0.01 && Math.abs(U.diffDays(o.date, t.date)) <= 2 && !o.studentId && (/transf|ted|doc|pix/i.test(o.desc + t.desc)) && d().accounts.find(a => a.id === o.accountId));
      if (pair) { const link = U.uid('l'); [t, pair].forEach(x => { x.dir = x.kind === 'income' ? 'in' : 'out'; x.kind = 'transfer'; x.linkId = link; x.categoryId = null; }); transfers++; }
    });
    const auto = autoReconcile(newTx.filter(t => t.kind === 'income'));
    log('Importação de extrato', `${added} lançamentos importados em ${(account(accountId) || {}).name || 'conta'} (${dup} duplicados ignorados, ${transfers} transferências internas, ${auto} conciliações automáticas)`);
    return { added, dup, transfers, auto };
  }

  /* ── Metas ── */
  function goalInfo(g) {
    const saved = Number(g.saved) || 0, target = Number(g.target) || 0, remain = Math.max(0, target - saved);
    const monthsLeft = g.deadline ? Math.max(1, (Number(g.deadline.slice(0, 4)) - Number(U.today().slice(0, 4))) * 12 + Number(g.deadline.slice(5, 7)) - Number(U.today().slice(5, 7))) : null;
    const need = monthsLeft ? remain / monthsLeft : 0;
    const contrib = (g.contributions || []).filter(c => c.date >= U.addDays(U.today(), -180));
    const avg = contrib.length ? U.sum(contrib, c => c.amount) / 6 : 0;
    const eta = remain <= 0 ? 'Concluída' : avg > 0 ? U.monthLabel(U.addMonths(U.curYM(), Math.ceil(remain / avg))) : 'Sem aportes recentes';
    return { saved, target, remain, pct: target ? U.clamp(saved / target * 100, 0, 100) : 0, monthsLeft, need, avg, eta, onTrack: avg >= need };
  }

  /* ── Notificações ── */
  function notifications() {
    const s = d().settings, n = s.notif || {}, res = [], today = U.today(), k = U.curYM();
    const add = (id, type, tone, title, body, route) => { if (n[type] !== false) res.push({ id, type, tone, title, body, route }); };
    studentsActive().forEach(st => {
      const p = payStatus(st, k);
      if (p.status === 'atrasado') add(`late-${st.id}-${k}`, 'atraso', 'neg', `${st.name}: pagamento atrasado`, `${U.money(p.remaining)} em aberto desde ${U.fdate(p.due)} (${p.daysLate} dias).`, 'alunos');
      else if (p.status === 'proximo') add(`due-${st.id}-${k}`, 'vencimento', 'warn', `${st.name}: vence em ${U.fdate(p.due)}`, `Mensalidade de ${U.money(p.remaining)}.`, 'alunos');
      const cr = makeupCredits(st.id); if (cr > 0) add(`mk-${st.id}-${cr}`, 'reposicoes', 'warn', `${st.name}: ${cr} reposição(ões) pendente(s)`, 'Agende a reposição na Agenda Personal.', 'agenda-personal');
    });
    upcomingBills().forEach(b => add(`bill-${b.id}-${b.date}`, 'contas', b.overdue ? 'neg' : 'warn', `${b.overdue ? 'Conta vencida' : 'Conta a vencer'}: ${b.desc}`, `${U.money(b.amount)} em ${U.fdate(b.date)}.`, 'financeiro'));
    const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
    monthLessons(k).filter(l => l.date === today && l.status === 'agendada' && U.toMin(l.time) >= nowMin && U.toMin(l.time) - nowMin <= (Number(s.lessonLeadHours) || 2) * 60).forEach(l => add(`ls-${l.key}`, 'aulas', 'neutral', `Aula às ${l.time}: ${(student(l.studentId) || {}).name}`, l.location || 'Local não informado', 'agenda-personal'));
    // conflitos no mês
    const ls = monthLessons(k).filter(l => !isCancelled(l) && l.date >= today); const seen = new Set();
    ls.forEach(l => { const c = conflicts(l.date, l.time, l.duration, l.key); if (c.length && !seen.has(l.date + l.time)) { seen.add(l.date + l.time); add(`cf-${l.key}`, 'conflitos', 'neg', `Conflito em ${U.fdate(l.date)} às ${l.time}`, `${(student(l.studentId) || {}).name}: ${c[0]}`, 'agenda-personal'); } });
    const pm = pendingMatches(); if (pm.length) add(`rc-${pm.length}-${pm[0].id}`, 'recebimentos', 'pos', `${pm.length} recebimento(s) identificado(s) para conciliar`, 'Confirme as associações sugeridas com alunos ou The Beat.', 'financeiro:conciliacao');
    d().goals.forEach(g => { const gi = goalInfo(g); if (gi.remain > 0 && gi.monthsLeft && !gi.onTrack) add(`gl-${g.id}-${k}`, 'metas', 'warn', `Meta "${g.name}" abaixo do ritmo`, `Aporte necessário: ${U.money(gi.need)}/mês. Média recente: ${U.money(gi.avg)}.`, 'metas'); if (gi.remain <= 0 && !g.doneNotified) add(`gld-${g.id}`, 'metas', 'pos', `Meta "${g.name}" concluída`, `Você alcançou ${U.money(gi.target)}.`, 'metas'); });
    const spent = {}; txMonth(k).filter(t => t.kind === 'expense' && confirmed(t)).forEach(t => spent[t.categoryId] = (spent[t.categoryId] || 0) + t.amount);
    d().categories.filter(c => c.kind === 'expense' && Number(c.budget) > 0 && spent[c.id] > Number(c.budget)).forEach(c => add(`bd-${c.id}-${k}`, 'orcamento', 'neg', `${c.name} acima do orçamento`, `${U.money(spent[c.id])} de ${U.money(c.budget)} no mês.`, 'financeiro'));
    d().connections.filter(c => c.status === 'erro').forEach(c => add(`sy-${c.id}`, 'sync', 'neg', `Falha de sincronização: ${c.institution}`, c.error || 'Verifique o consentimento no provedor.', 'contas'));
    const nk = U.addMonths(k, 1); const dleft = U.diffDays(today, `${nk}-01`);
    if (dleft <= 7 && !(s.sentSchedules || {})[nk]) add(`ag-${nk}`, 'agendas', 'neutral', `Gere as agendas de ${U.monthLabel(nk)}`, `Faltam ${dleft} dia(s) para o próximo mês.`, 'agenda-personal:agendas');
    const ns = d().notifState || {};
    return res.map(x => ({ ...x, read: !!ns[x.id] }));
  }

  return { defaultSettings, defaultCategories, cat, catName, student, account, log, monthLessons, lessonsRange, isDone, isCancelled, makeupCredits, conflicts, slotConflicts, txMonth, monthTotals, isBeat, accountBalance, balances, dueDate, studentExpected, studentPaid, payStatus, studentsActive, recurrenceDue, recDate, recPaid, upcomingBills, projection, netWorthHistory, suggestions, pendingMatches, applyMatch, undoMatch, autoReconcile, guessCategory, parseOFX, parseCSV, importRows, goalInfo, notifications, confirmed };
})();

/* ───────────────────────── Dados demonstrativos ─────────────────────────
   Gerados apenas no ambiente "Demonstração". Todos os nomes são fictícios. */
const Demo = (() => {
  function build() {
    const cur = U.curYM(), prev = U.addMonths(cur, -1), prev2 = U.addMonths(cur, -2), prev3 = U.addMonths(cur, -3);
    const s = Dom.defaultSettings(); s.ownerName = 'Fernando'; s.beatSalary = 3800; s.beatPayDay = 5; s.defaultLocation = 'Condomínio do aluno';
    s.blocks = [{ id: U.uid('b'), dow: 3, start: '12:00', end: '13:30', label: 'Almoço' }];
    const accounts = [
      { id: 'a1', name: 'Conta principal', institution: 'Banco (exemplo)', type: 'corrente', initialBalance: 4200, origin: 'manual' },
      { id: 'a2', name: 'Reserva', institution: 'Banco digital (exemplo)', type: 'investimento', initialBalance: 12500, origin: 'manual' },
      { id: 'a3', name: 'Cartão de crédito', institution: 'Banco (exemplo)', type: 'cartao', initialBalance: 0, origin: 'manual', limit: 6000, closingDay: 28, dueDay: 7 },
    ];
    const start = `${prev3}-01`;
    const mk = (name, plan, fee, due, slots, extra = {}) => ({ id: U.uid('s'), name, phone: '', whatsapp: '', email: '', start, end: '', status: 'ativo', plan, fee, perLesson: extra.perLesson || 0, packageLessons: extra.packageLessons || 0, dueDay: due, duration: 60, location: extra.location || 'Condomínio do aluno', slots: slots.map(([dow, time]) => ({ id: U.uid('sl'), dow, time, duration: 60, from: start, to: '' })), notes: '', rules: { makeupOnCancel: true, makeupOnAbsence: false, cancelNoticeHours: 12, chargeAbsence: false }, aliases: [], demo: true });
    const students = [
      mk('Carlos Mendes (demo)', 'mensal', 960, 5, [[1, '07:00'], [3, '07:00'], [5, '07:00']]),
      mk('Juliana Prado (demo)', 'mensal', 720, 10, [[2, '16:00'], [4, '16:00']]),
      mk('Ricardo Alves (demo)', 'pacote', 1100, 15, [[1, '18:00'], [3, '18:00']], { packageLessons: 8, location: 'The Beat' }),
      mk('Beatriz Lima (demo)', 'avulsa', 0, 28, [[6, '09:00']], { perLesson: 130 }),
      mk('Marcos Teixeira (demo)', 'online', 290, 20, []),
    ];
    const [A, B, C, D, E] = students;
    const tx = []; const add = (o) => tx.push({ id: U.uid('t'), status: 'confirmado', source: 'manual', accountId: 'a1', demo: true, ...o });
    [prev3, prev2, prev].forEach((k, i) => {
      add({ date: `${k}-05`, desc: 'Salário The Beat', amount: 3800, kind: 'income', categoryId: 'inc_beat', beat: true });
      add({ date: `${k}-05`, desc: 'Pix recebido', payer: A.name.toUpperCase(), amount: 960, kind: 'income', categoryId: 'inc_personal', studentId: A.id, refMonth: k, pix: true });
      add({ date: `${k}-09`, desc: 'Pix recebido', payer: B.name, amount: 720, kind: 'income', categoryId: 'inc_personal', studentId: B.id, refMonth: k, pix: true });
      add({ date: `${k}-14`, desc: 'TED recebida', payer: C.name, amount: 1100, kind: 'income', categoryId: 'inc_personal', studentId: C.id, refMonth: k });
      add({ date: `${k}-20`, desc: 'Pix recebido', payer: E.name, amount: 290, kind: 'income', categoryId: 'inc_online', studentId: E.id, refMonth: k, pix: true });
      add({ date: `${k}-28`, desc: 'Pix recebido', payer: D.name, amount: 520, kind: 'income', categoryId: 'inc_personal', studentId: D.id, refMonth: k, pix: true });
      add({ date: `${k}-08`, desc: 'Supermercado', amount: 640 + i * 35, kind: 'expense', categoryId: 'exp_food', accountId: 'a3' });
      add({ date: `${k}-12`, desc: 'Posto de combustível', amount: 380 + i * 20, kind: 'expense', categoryId: 'exp_fuel', accountId: 'a3' });
      add({ date: `${k}-18`, desc: 'Restaurantes', amount: 310, kind: 'expense', categoryId: 'exp_food', accountId: 'a3' });
      add({ date: `${k}-22`, desc: 'Lazer', amount: 240, kind: 'expense', categoryId: 'exp_fun', accountId: 'a3' });
      add({ date: `${k}-07`, desc: 'Pagamento fatura cartão', amount: 1500, kind: 'transfer', dir: 'out', linkId: 'lf' + i, accountId: 'a1' });
      add({ date: `${k}-07`, desc: 'Pagamento fatura cartão', amount: 1500, kind: 'transfer', dir: 'in', linkId: 'lf' + i, accountId: 'a3' });
      add({ date: `${k}-25`, desc: 'Aporte reserva', amount: 600, kind: 'transfer', dir: 'out', linkId: 'lr' + i, accountId: 'a1' });
      add({ date: `${k}-25`, desc: 'Aporte reserva', amount: 600, kind: 'transfer', dir: 'in', linkId: 'lr' + i, accountId: 'a2' });
      add({ date: `${k}-28`, desc: 'Rendimento', amount: 105 + i * 4, kind: 'income', categoryId: 'inc_invest', accountId: 'a2' });
    });
    const today = U.today(), day = Number(today.slice(8, 10));
    const at = n => `${cur}-${U.pad(Math.min(n, day))}`;
    add({ date: at(5), desc: 'Salário The Beat', amount: 3800, kind: 'income', categoryId: 'inc_beat', beat: true });
    add({ date: at(4), desc: 'Pix recebido', payer: A.name.toUpperCase(), amount: 960, kind: 'income', categoryId: 'inc_personal', studentId: A.id, refMonth: cur, pix: true });
    add({ date: at(9), desc: 'Pix recebido', payer: 'JULIANA P PRADO', amount: 720, kind: 'income', categoryId: 'inc_other', pix: true, source: 'import' });
    add({ date: at(14), desc: 'Pix recebido', payer: C.name, amount: 500, kind: 'income', categoryId: 'inc_personal', studentId: C.id, refMonth: cur, pix: true });
    add({ date: at(2), desc: 'Supermercado', amount: 410, kind: 'expense', categoryId: 'exp_food', accountId: 'a3' });
    add({ date: at(6), desc: 'Posto de combustível', amount: 290, kind: 'expense', categoryId: 'exp_fuel', accountId: 'a3' });
    add({ date: at(12), desc: 'Curso de atualização (1/6)', amount: 250, kind: 'expense', categoryId: 'exp_edu', accountId: 'a3', installment: { n: 1, total: 6, group: 'g1' } });
    for (let i = 2; i <= 6; i++) add({ date: `${U.addMonths(cur, i - 1)}-12`, desc: `Curso de atualização (${i}/6)`, amount: 250, kind: 'expense', categoryId: 'exp_edu', accountId: 'a3', status: 'previsto', installment: { n: i, total: 6, group: 'g1' } });
    const recurrences = [
      { id: 'r1', desc: 'Aluguel', amount: 2100, day: 10, kind: 'expense', categoryId: 'exp_home', accountId: 'a1', active: true, paid: {} },
      { id: 'r2', desc: 'Parcela do carro', amount: 890, day: 15, kind: 'expense', categoryId: 'exp_loan', accountId: 'a1', active: true, paid: {}, endMonth: U.addMonths(cur, 14) },
      { id: 'r3', desc: 'Streaming e apps', amount: 89.9, day: 3, kind: 'expense', categoryId: 'exp_subs', accountId: 'a3', active: true, paid: {} },
      { id: 'r4', desc: 'Plano de saúde', amount: 420, day: ((day + 1) % 28) + 1, kind: 'expense', categoryId: 'exp_health', accountId: 'a1', active: true, paid: {} },
      { id: 'r5', desc: 'Internet e celular', amount: 180, day: ((day + 5) % 28) + 1, kind: 'expense', categoryId: 'exp_home', accountId: 'a1', active: true, paid: {} },
    ];
    // Contas fixas pagas em dia até hoje (demonstração)
    [prev3, prev2, prev, cur].forEach(k => recurrences.forEach(r => { const dt = `${k}-${U.pad(Math.min(r.day, U.dim(k)))}`; if (dt > today) return; const id = U.uid('t'); tx.push({ id, date: dt, desc: r.desc, amount: r.amount, kind: 'expense', categoryId: r.categoryId, accountId: r.accountId, recId: r.id, status: 'confirmado', source: 'manual', demo: true }); r.paid[k] = id; }));
    // Presenças dos meses anteriores e do mês atual até ontem
    const overrides = {};
    const tmp = { ...Store.st.data }; // não usado
    const fakeD = { students, overrides: {}, makeups: [], absences: [], settings: s };
    const prevD = Store.st.data; Store.st.data = { ...Dom.defaultSettings, ...fakeD, tx: [], events: [], beat: { shifts: [] }, categories: [], accounts, recurrences, goals: [], log: [], connections: [], notifState: {} };
    let idx = 0;
    [prev3, prev2, prev, cur].forEach(k => Dom.monthLessons(k).forEach(l => { if (l.date < today) { idx++; overrides[l.key] = { status: idx % 17 === 0 ? 'falta' : idx % 23 === 0 ? 'cancelada_aluno' : 'realizada' }; } }));
    Store.st.data = prevD;
    const ev = (o) => ({ id: U.uid('e'), demo: true, allDay: false, ...o });
    const events = [
      ev({ title: 'Reunião de equipe The Beat', category: 'reuniao', date: U.addDays(today, 2), start: '14:00', end: '15:00' }),
      ev({ title: 'Treino pessoal', category: 'treino', date: U.addDays(today, 1), start: '06:00', end: '07:00' }),
      ev({ title: 'Curso de atualização', category: 'estudos', date: U.addDays(today, 3), start: '20:00', end: '22:00' }),
      ev({ title: 'Consulta médica', category: 'pessoal', date: U.addDays(today, 5), start: '11:00', end: '12:00' }),
    ];
    const beat = {
      shifts: [{ id: 'sh1', dow: 1, start: '09:00', end: '13:00' }, { id: 'sh2', dow: 3, start: '09:00', end: '12:00' }, { id: 'sh3', dow: 5, start: '09:00', end: '13:00' }],
      tasks: [
        { id: U.uid('k'), title: 'Montar grade de aulas de dezembro', kind: 'demanda', due: U.addDays(today, 4), status: 'andamento', progress: 40 },
        { id: U.uid('k'), title: 'Bater meta de avaliações físicas do mês', kind: 'meta', due: `${cur}-${U.dim(cur)}`, status: 'andamento', progress: 65 },
        { id: U.uid('k'), title: 'Projeto: desafio de verão', kind: 'projeto', due: U.addDays(today, 30), status: 'andamento', progress: 20 },
        { id: U.uid('k'), title: 'Enviar relatório de frequência', kind: 'tarefa', due: U.addDays(today, -1), status: 'aberta', progress: 0 },
      ],
    };
    const goals = [
      { id: U.uid('g'), name: 'Reserva de emergência', type: 'reserva', target: 30000, saved: 14300, deadline: `${U.addMonths(cur, 18)}-01`, contributions: [prev3, prev2, prev].map(k => ({ date: `${k}-25`, amount: 600 })) },
      { id: U.uid('g'), name: 'Viagem de férias', type: 'viagem', target: 8000, saved: 2100, deadline: `${U.addMonths(cur, 8)}-01`, contributions: [{ date: `${prev}-20`, amount: 300 }] },
      { id: U.uid('g'), name: 'Quitação do financiamento', type: 'quitacao', target: 12460, saved: 0, deadline: `${U.addMonths(cur, 14)}-01`, contributions: [] },
    ];
    const makeups = [];
    return { settings: s, accounts, students, tx, recurrences, overrides, makeups, absences: [], events, beat, goals, categories: Dom.defaultCategories(), notifState: {}, log: [{ ts: new Date().toISOString(), action: 'Ambiente de demonstração criado', detail: 'Dados fictícios gerados para apresentar o funcionamento.' }], connections: [] };
  }
  return { build };
})();
