/* LIFE CONTROL — camada de interface: ícones, componentes, modais, avisos e gráficos SVG. */
'use strict';
const I = (() => {
  const P = {
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    wallet: '<path d="M3 7a2 2 0 0 1 2-2h13v4"/><path d="M3 7v11a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2"/><circle cx="16" cy="14.5" r="1.2"/>',
    bank: '<path d="M3 10h18L12 4z"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',
    dumbbell: '<path d="M6 7v10M3 9.5v5M18 7v10M21 9.5v5M6 12h12"/>',
    calendar: '<rect x="3" y="4.5" width="18" height="16" rx="2"/><path d="M3 9.5h18M8 3v3M16 3v3"/>',
    building: '<rect x="4" y="3" width="16" height="18" rx="1.5"/><path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2M10 21v-3h4v3"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>',
    report: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 17v-3M12.5 17v-6M16 17v-4"/>',
    spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2.5 12h3M18.5 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', sidebar: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',
    left: '<path d="m15 6-6 6 6 6"/>', right: '<path d="m9 6 6 6-6 6"/>', search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4-4"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>', trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>', download: '<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    share: '<path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>',
    msg: '<path d="M4 5h16v11H8l-4 4z"/>', mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>',
    swap: '<path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>', undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', alert: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>',
    lock: '<rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5"/>', refresh: '<path d="M20 11a8 8 0 0 0-14.5-4.5L3 9M4 13a8 8 0 0 0 14.5 4.5L21 15"/><path d="M3 4v5h5M21 20v-5h-5"/>',
    card: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M2.5 10h19M6 15h4"/>', image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
    file: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5"/>', send: '<path d="m4 12 16-8-6 16-2.5-6.5z"/>', eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12"/><circle cx="12" cy="12" r="3"/>',
  };
  return (n, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ''}</svg>`;
})();

const UI = (() => {
  const e = U.esc;
  const pill = (tone, label) => `<span class="pill ${tone === 'neutral' ? '' : tone}">${e(label)}</span>`;
  const payPill = st => pill(PAY_STATUS[st].tone, PAY_STATUS[st].label);
  const lessonPill = st => pill(LESSON_STATUS[st].tone, LESSON_STATUS[st].label);
  const initials = n => String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join('').toUpperCase();
  const avatar = (s, lg) => `<div class="av ${lg ? 'lg' : ''}">${s && s.photo && /^data:image\//.test(s.photo) ? `<img src="${e(s.photo)}" alt="">` : e(initials(s && s.name))}</div>`;
  const empty = (msg, btn) => `<div class="empty">${e(msg)}${btn || ''}</div>`;
  const money = (v, tone) => `<span class="num ${tone || ''}">${U.money(v)}</span>`;
  const opts = (list, sel) => list.map(([v, l]) => `<option value="${e(v)}" ${String(v) === String(sel) ? 'selected' : ''}>${e(l)}</option>`).join('');
  const field = (label, html, cls = '') => `<div class="field ${cls}"><label>${e(label)}</label>${html}</div>`;
  const inp = (name, val, attrs = '') => `<input class="inp" id="f_${name}" name="${name}" value="${e(val ?? '')}" ${attrs}>`;
  const sel = (name, list, val, attrs = '') => `<select class="inp" id="f_${name}" name="${name}" ${attrs}>${opts(list, val)}</select>`;
  const area = (name, val, attrs = '') => `<textarea class="inp" id="f_${name}" name="${name}" ${attrs}>${e(val ?? '')}</textarea>`;
  const chk = (name, on, label) => `<label class="chk"><input type="checkbox" id="f_${name}" name="${name}" ${on ? 'checked' : ''}> ${e(label)}</label>`;
  const extTag = '<span class="tag ext">Requer integração externa</span>';

  /* Modal */
  let modalCleanup = null;
  function modal({ title, body, foot, wide, onMount, onClose }) {
    closeModal();
    const bg = document.createElement('div'); bg.className = 'modal-bg'; bg.id = 'modalBg';
    bg.innerHTML = `<div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-label="${e(title)}"><div class="modal-h"><h2>${e(title)}</h2><button class="btn ghost icon sm" data-act="closeModal" aria-label="Fechar">${I('x')}</button></div><div class="modal-b">${body}</div>${foot ? `<div class="modal-f">${foot}</div>` : ''}</div>`;
    bg.addEventListener('mousedown', ev => { if (ev.target === bg) closeModal(); });
    document.body.appendChild(bg);
    modalCleanup = onClose || null;
    const m = bg.querySelector('.modal');
    if (onMount) onMount(m);
    const f = m.querySelector('input:not([type=hidden]):not([type=checkbox]), select, textarea'); if (f && !('ontouchstart' in window)) setTimeout(() => f.focus(), 30);
    return m;
  }
  function closeModal() { const b = document.getElementById('modalBg'); if (b) b.remove(); if (modalCleanup) { const c = modalCleanup; modalCleanup = null; c(); } }
  /** Confirmação dentro da página (o visualizador não exibe confirm()). */
  function confirmBox(title, text, okLabel, onOk, danger = true) {
    modal({ title, body: `<p style="margin:0" class="fg2">${e(text)}</p>`, foot: `<button class="btn" data-act="closeModal">Cancelar</button><button class="btn ${danger ? 'danger' : 'primary'}" id="cOk">${e(okLabel)}</button>`, onMount: m => m.querySelector('#cOk').onclick = () => { closeModal(); onOk(); } });
  }
  function toast(msg, action) {
    const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = `<span>${e(msg)}</span>`;
    if (action) { const b = document.createElement('button'); b.textContent = action.label; b.onclick = () => { action.fn(); t.remove(); }; t.appendChild(b); }
    document.getElementById('toasts').appendChild(t); setTimeout(() => t.remove(), action ? 7000 : 3200);
  }
  function form(m) { const f = {}; m.querySelectorAll('[name]').forEach(el => { if (el.type === 'checkbox') f[el.name] = el.checked; else f[el.name] = el.value.trim(); }); return f; }
  async function copy(text, el) {
    try { await navigator.clipboard.writeText(text); toast('Copiado para a área de transferência'); }
    catch { if (el) { el.focus(); el.select && el.select(); } toast('Selecione o texto e copie manualmente'); }
  }

  /* Tooltip para gráficos */
  let tipEl;
  function tipOn(ev) { const t = ev.target.closest('[data-tip]'); if (!t) { if (tipEl) tipEl.hidden = true; return; } if (!tipEl) { tipEl = document.createElement('div'); tipEl.className = 'tip'; document.body.appendChild(tipEl); } tipEl.hidden = false; tipEl.textContent = t.dataset.tip; const x = Math.min(ev.clientX + 12, innerWidth - tipEl.offsetWidth - 8); tipEl.style.left = x + 'px'; tipEl.style.top = (ev.clientY - 34) + 'px'; }
  document.addEventListener('mousemove', tipOn); document.addEventListener('touchstart', ev => tipOn(ev.touches[0] ? Object.assign({ target: ev.target, clientX: ev.touches[0].clientX, clientY: ev.touches[0].clientY }) : ev), { passive: true });

  /* Gráficos SVG em escala real */
  function niceMax(v) { if (v <= 0) return 1; const p = Math.pow(10, Math.floor(Math.log10(v))); const n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p; }
  const short = v => Math.abs(v) >= 1000 ? `${U.fnum(v / 1000)}k` : U.fnum(v);
  /** Barras agrupadas: series = [{name, color, values[]}] */
  function bars(labels, series, h = 210) {
    const W = innerWidth < 600 ? 380 : 640, H = h, L = 44, R = 8, T = 10, B = 24;
    const all = series.flatMap(s => s.values); const mx = niceMax(Math.max(1, ...all)); const mn = Math.min(0, ...all) < 0 ? -niceMax(-Math.min(...all)) : 0;
    const y = v => T + (H - T - B) * (1 - (v - mn) / (mx - mn));
    const gw = (W - L - R) / labels.length, bw = Math.min(22, (gw * .7) / series.length);
    let g = ''; for (let i = 0; i <= 4; i++) { const v = mn + (mx - mn) * i / 4; g += `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 6}" y="${y(v) + 3}" text-anchor="end">${short(v)}</text>`; }
    let b = '';
    labels.forEach((lb, i) => {
      const x0 = L + gw * i + (gw - bw * series.length - 3 * (series.length - 1)) / 2;
      series.forEach((s, j) => { const v = s.values[i] || 0; const yy = Math.min(y(v), y(0)), hh = Math.max(1, Math.abs(y(v) - y(0))); b += `<rect x="${x0 + j * (bw + 3)}" y="${yy}" width="${bw}" height="${hh}" rx="2" fill="${s.color}" data-tip="${e(lb)} · ${e(s.name)}: ${U.money(v)}"/>`; });
      b += `<text x="${L + gw * i + gw / 2}" y="${H - 6}" text-anchor="middle">${e(lb)}</text>`;
    });
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img">${g}<line x1="${L}" x2="${W - R}" y1="${y(0)}" y2="${y(0)}" stroke="var(--line-2)"/>${b}</svg>`;
  }
  /** Linha com área: points = [{label, v}], dashedFrom = índice a partir do qual a linha é projeção */
  function line(points, { h = 200, color = 'var(--fg)', dashedFrom = -1 } = {}) {
    const W = innerWidth < 600 ? 380 : 640, H = h, L = 50, R = 12, T = 12, B = 24;
    const vs = points.map(p => p.v); const mx0 = Math.max(...vs), mn0 = Math.min(...vs);
    const pad = (mx0 - mn0) * .15 || Math.abs(mx0) * .1 || 1; const mx = mx0 + pad, mn = Math.min(mn0 - pad, mn0 >= 0 && mn0 - pad < 0 ? 0 : mn0 - pad);
    const x = i => L + (W - L - R) * (points.length === 1 ? .5 : i / (points.length - 1)); const y = v => T + (H - T - B) * (1 - (v - mn) / (mx - mn || 1));
    let g = ''; for (let i = 0; i <= 4; i++) { const v = mn + (mx - mn) * i / 4; g += `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 6}" y="${y(v) + 3}" text-anchor="end">${short(v)}</text>`; }
    const pts = points.map((p, i) => `${x(i)},${y(p.v)}`);
    const solidEnd = dashedFrom >= 0 ? dashedFrom : points.length - 1;
    const solid = pts.slice(0, solidEnd + 1).join(' '), dashed = dashedFrom >= 0 ? pts.slice(dashedFrom).join(' ') : '';
    const area = `M${x(0)},${y(mn)} L${pts.slice(0, solidEnd + 1).join(' L')} L${x(solidEnd)},${y(mn)} Z`;
    const step = Math.ceil(points.length / 8);
    const lbl = points.map((p, i) => (i % step === 0 || i === points.length - 1) ? `<text x="${x(i)}" y="${H - 6}" text-anchor="middle">${e(p.label)}</text>` : '').join('');
    const dots = points.map((p, i) => `<circle cx="${x(i)}" cy="${y(p.v)}" r="${i === solidEnd ? 3.5 : 2.2}" fill="${i > solidEnd ? 'var(--surface)' : color}" stroke="${color}" stroke-width="1.5" data-tip="${e(p.label)}: ${U.money(p.v)}"/>`).join('');
    const gid = 'g' + Math.random().toString(36).slice(2, 7);
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img"><defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".16"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>${g}<path d="${area}" fill="url(#${gid})"/><polyline points="${solid}" fill="none" stroke="${color}" stroke-width="1.8"/>${dashed ? `<polyline points="${dashed}" fill="none" stroke="${color}" stroke-width="1.6" stroke-dasharray="4 4" opacity=".75"/>` : ''}${dots}${lbl}</svg>`;
  }
  /** Distribuição horizontal (barras ordenadas) */
  function hbars(items, total) {
    if (!items.length) return empty('Sem despesas no período.');
    const mx = Math.max(...items.map(i => i.v));
    return `<div class="list">${items.map(i => `<div style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 10px;padding:6px 0" data-tip="${e(i.label)}: ${U.money(i.v)}"><span class="fg2" style="font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${e(i.label)}</span><span class="num" style="font-size:12.5px">${U.money(i.v)} <span class="muted">${total ? U.pct(i.v / total * 100) : ''}</span></span><div class="bar" style="grid-column:1/-1"><i style="width:${(i.v / mx * 100).toFixed(1)}%;background:${i.color || 'var(--fg-2)'}"></i></div></div>`).join('')}</div>`;
  }
  return { pill, payPill, lessonPill, avatar, initials, empty, money, opts, field, inp, sel, area, chk, extTag, modal, closeModal, confirmBox, toast, form, copy, bars, line, hbars };
})();
