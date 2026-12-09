/* LIFE CONTROL — shell da aplicação: menu lateral, rotas, eventos e inicialização. */
'use strict';
const MENU = [
  ['visao', 'Visão geral', 'home'], ['financeiro', 'Financeiro', 'wallet'], ['contas', 'Contas bancárias', 'bank'], ['alunos', 'Meus alunos', 'users'],
  ['agenda-personal', 'Agenda Personal', 'dumbbell'], ['agenda-geral', 'Agenda Geral', 'calendar'], ['beat', 'The Beat', 'building'], ['metas', 'Metas e planejamento', 'target'],
  ['relatorios', 'Relatórios', 'report'], ['assistente', 'Assistente inteligente', 'spark'], ['notificacoes', 'Notificações', 'bell'], ['config', 'Configurações', 'gear'],
];
const App = (() => {
  const LSK = 'lifecontrol:ui:';
  const ls = { get: k => { try { return localStorage.getItem(LSK + k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(LSK + k, v); } catch {} } };
  let collapsed = ls.get('collapsed') === '1', mopen = false;
  const api = { sample: null };
  function theme() { return ls.get('theme') || 'dark'; }
  function applyTheme() { const t = theme(); if (t === 'system') document.documentElement.removeAttribute('data-lc'); else document.documentElement.setAttribute('data-lc', t); }
  function setTheme(t) { ls.set('theme', t); applyTheme(); render(); }

  function go(route) {
    const [r, t] = String(route).split(':'); if (t) S.tab[r] = t;
    if (!V[r]) return;
    S.route = r; mopen = false;
    if (location.hash !== '#' + r) { try { history.replaceState(null, '', '#' + r); } catch { location.hash = r; } }
    render(); window.scrollTo(0, 0);
  }
  function shell() {
    const d = Store.d; const notifs = Dom.notifications().filter(n => !n.read).length;
    const lateCount = Dom.studentsActive().filter(s => Dom.payStatus(s).status === 'atrasado').length;
    const pm = Dom.pendingMatches().length;
    const badge = id => id === 'notificacoes' && notifs ? notifs : id === 'alunos' && lateCount ? lateCount : id === 'financeiro' && pm ? pm : 0;
    const title = (MENU.find(m => m[0] === S.route) || MENU[0])[1];
    return `<div class="app ${collapsed ? 'collapsed' : ''} ${mopen ? 'mopen' : ''}" id="app">
      <aside class="side" aria-label="Menu principal">
        <div class="brand"><div class="mark"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 4v16h14"/><path d="M9 14l3-4 3 2 4-6"/></svg></div><span>LIFE CONTROL</span></div>
        <nav class="nav">${MENU.map(([id, l, ic]) => `<button data-act="go" data-go="${id}" ${S.route === id ? 'aria-current="page"' : ''} title="${e(l)}">${I(ic)}<span>${e(l)}</span>${badge(id) ? `<em class="badge">${badge(id)}</em>` : ''}</button>`).join('')}</nav>
        <div class="side-foot"><button class="env-pill ${d._env === 'real' ? 'real' : ''}" data-act="go" data-go="config" title="Ambiente"><span class="dot"></span><span class="lbl">${d._env === 'real' ? 'Dados reais' : 'Demonstração'}</span></button>
        <button class="btn ghost sm hide-m" data-act="collapse" style="justify-content:flex-start" aria-label="Recolher menu">${I('sidebar')}<span class="lbl">Recolher menu</span></button></div>
      </aside>
      <div class="scrim" data-act="closeMenu"></div>
      <main class="main">
        <header class="top"><button class="btn ghost icon only-m" data-act="openMenu" aria-label="Abrir menu">${I('menu')}</button><h1>${e(title)}</h1><div class="spacer"></div>
          <span class="save" id="saveState" data-state="${Store.st.saving ? 'saving' : Store.st.error ? 'error' : 'ok'}" title="${e(Store.st.error || '')}"><span class="hide-m">${Store.st.server ? 'Salvo no servidor' : Store.st.mode === 'cloud' ? 'Salvo na nuvem' : Store.st.mode === 'local' ? 'Salvo neste navegador' : 'Não salvo'}</span></span>
          <button class="btn ghost icon" data-act="go" data-go="notificacoes" aria-label="Notificações" style="position:relative">${I('bell')}${notifs ? `<span style="position:absolute;top:6px;right:7px;width:7px;height:7px;border-radius:50%;background:var(--neg)"></span>` : ''}</button>
          <button class="btn primary sm" data-act="quickAdd">${I('plus')}<span class="hide-m">Novo</span></button>
        </header>
        <div class="content" id="content">
          ${d._env === 'demo' ? `<div class="demo-banner"><b>Demonstração</b><span>Todos os dados exibidos são fictícios e servem apenas para mostrar o funcionamento.</span><span style="flex:1"></span><button class="btn sm" data-act="startReal">Usar com meus dados</button><button class="btn sm ghost" data-act="wipeDemo">Remover demonstração</button></div>` : ''}
          ${Store.st.error ? `<div class="warnbox">${e(Store.st.error)}</div>` : ''}
          ${V[S.route]()}
        </div>
      </main></div>`;
  }
  function render() {
    if (!Store.d) return;
    const ae = document.activeElement; const fid = ae && ae.id && document.getElementById('root').contains(ae) ? ae.id : null; const sel = fid && ae.selectionStart != null ? [ae.selectionStart, ae.selectionEnd] : null;
    const sideScroll = document.querySelector('.nav')?.scrollTop || 0;
    try { document.getElementById('root').innerHTML = shell(); }
    catch (err) { console.error(err); document.getElementById('content') ? null : (document.getElementById('root').innerHTML = `<div class="loading"><div>Ocorreu um erro ao exibir esta página.</div><button class="btn" data-act="go" data-go="visao">Voltar à visão geral</button></div>`); }
    const nav = document.querySelector('.nav'); if (nav) nav.scrollTop = sideScroll;
    if (fid) { const el = document.getElementById(fid); if (el) { el.focus(); if (sel && el.setSelectionRange) try { el.setSelectionRange(sel[0], sel[1]); } catch {} } }
  }

  /* Eventos delegados */
  function onClick(ev) {
    const el = ev.target.closest('[data-act]'); if (!el) return;
    const act = el.dataset.act;
    if (act === 'go') { ev.preventDefault(); UI.closeModal(); return go(el.dataset.go); }
    if (act === 'closeModal') return UI.closeModal();
    if (act === 'openMenu') { mopen = true; return render(); }
    if (act === 'closeMenu') { mopen = false; return render(); }
    if (act === 'collapse') { collapsed = !collapsed; ls.set('collapsed', collapsed ? '1' : '0'); return render(); }
    if (act === 'quickAdd') return quickAdd();
    const fn = ACT[act]; if (fn) { try { fn(el, ev); } catch (err) { console.error(err); UI.toast('Algo deu errado nesta ação. Tente novamente.'); } }
  }
  function onKey(ev) {
    if (ev.key === 'Escape') { UI.closeModal(); if (mopen) { mopen = false; render(); } }
    if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches('[data-act][role=button], .li.click, tr.click, .cal .d')) { ev.preventDefault(); ev.target.click(); }
    if (ev.key === 'Enter' && ev.target.id === 'askFree') ACT.askFree();
  }
  const rerenderSoon = U.debounce(() => render(), 250);
  const saveSettings = U.debounce(() => Store.touch('settings'), 500);
  function onInput(ev) {
    const t = ev.target;
    if (t.dataset.q) { const [g, k] = t.dataset.q.split('.'); S.q[g] = { ...(S.q[g] || {}), [k]: t.value }; if (t.tagName === 'INPUT' && t.type !== 'date') rerenderSoon(); else render(); return; }
  }
  function onChange(ev) {
    const t = ev.target, d = Store.d; if (!d) return;
    if (t.closest('.modal')) return;
    if (t.dataset.q && (t.tagName === 'SELECT' || t.type === 'date')) return; // tratado em input
    if (t.dataset.actChange && ACT[t.dataset.actChange]) return ACT[t.dataset.actChange](t);
    if (t.dataset.set) { const v = t.type === 'number' ? Number(t.value) || 0 : t.value; d.settings[t.dataset.set] = v; Store.st.data = d; saveSettings(); return; }
    if (t.dataset.notif) { d.settings.notif = { ...d.settings.notif, [t.dataset.notif]: t.checked }; return Store.touch('settings'); }
    if (t.dataset.hol) { const set = new Set(d.settings.disabledHolidays || []); t.checked ? set.delete(t.dataset.hol) : set.add(t.dataset.hol); d.settings.disabledHolidays = [...set]; return Store.touch('settings'); }
    if (t.name === 'skipNational' || t.name === 'skipOptional') { d.settings[t.name] = t.checked; return Store.touch('settings'); }
    if (t.id === 'f_autoRec') { d.settings.autoReconcile = t.checked; Dom.log('Regra de conciliação', t.checked ? 'Baixa automática ativada' : 'Baixa automática desativada'); return Store.touch('settings', 'log'); }
    if (t.id === 'autoTh') { d.settings.autoThreshold = Number(t.value); return Store.touch('settings'); }
    if (t.id === 'bkFile') { const f = t.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { try { const j = JSON.parse(r.result); if (j.app !== 'life-control' || !j.data) throw new Error(); UI.confirmBox('Restaurar backup', `Substituir os dados do ambiente atual pelo backup de ${U.fdate(String(j.exportedAt).slice(0, 10))}?`, 'Restaurar', async () => { await Store.replaceData(j.data); Dom.log('Backup restaurado', String(j.exportedAt)); Store.touch('log'); UI.toast('Backup restaurado'); }); } catch { UI.toast('Arquivo de backup inválido.'); } }; r.readAsText(f); t.value = ''; }
  }
  function quickAdd() {
    UI.modal({ title: 'Adicionar', body: `<div class="g g2">${[['newTx', 'wallet', 'Lançamento financeiro'], ['newStudent', 'users', 'Aluno'], ['newMakeup', 'dumbbell', 'Reposição ou aula extra'], ['newEvent', 'calendar', 'Compromisso'], ['newGoal', 'target', 'Meta financeira'], ['importOpen', 'upload', 'Importar extrato']].map(([a, ic, l]) => `<button class="btn" style="height:48px;justify-content:flex-start" data-act="${a}">${I(ic)} ${l}</button>`).join('')}</div>` });
  }
  async function init() {
    applyTheme();
    if (location.hash && V[location.hash.slice(1)]) S.route = location.hash.slice(1);
    document.addEventListener('click', onClick); document.addEventListener('keydown', onKey); document.addEventListener('input', onInput); document.addEventListener('change', onChange);
    window.addEventListener('error', ev => { console.error(ev.error || ev.message); UI.toast('Algo deu errado nesta ação. Recarregue a página e tente novamente.'); });
    window.addEventListener('hashchange', () => { const r = location.hash.slice(1); if (V[r] && r !== S.route) go(r); });
    let renderQueued = false;
    await Store.init(() => { if (renderQueued) return; renderQueued = true; requestAnimationFrame(() => { renderQueued = false; render(); }); });
    render();
    Exp.initDownloads();
    try { api.sample = window.claude && window.claude.use ? await window.claude.use('sample') : null; } catch { api.sample = null; }
    if (S.route === 'assistente') render();
  }
  return Object.assign(api, { go, render, init, theme, setTheme });
})();
App.init();
