/* LIFE CONTROL — exportações: agenda mensal (imagem/PDF/ICS/Google Agenda/WhatsApp/e-mail) e relatórios (PDF/Excel/CSV). */
'use strict';
const Exp = (() => {
  let dl = null; let dlTried = false;
  async function initDownloads() { if (dlTried) return; dlTried = true; try { dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null; } catch { dl = null; } }
  async function save(filename, data, mime) {
    try {
      if (dl) { await dl.save({ filename, data }); return true; }
      const blob = data instanceof Blob ? data : new Blob([data], { type: mime || 'application/octet-stream' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000); return true;
    } catch (err) {
      if (err && err.code === 'declined') return false;
      UI.toast(err && err.code === 'host_unavailable' ? 'Este aplicativo não salva arquivos. Abra no navegador ou computador.' : 'Não foi possível salvar o arquivo.'); return false;
    }
  }

  /* ── Agenda mensal do aluno ── */
  function scheduleData(sid, k) {
    const st = Dom.student(sid);
    const { lessons, skipped } = Dom.monthLessons(k, { studentId: sid, withSkipped: true });
    const valid = lessons.filter(l => !['cancelada_aluno', 'cancelada_prof'].includes(l.status));
    const hol = Cal.holidays(Number(k.slice(0, 4)), Store.d.settings).filter(h => U.ym(h.date) === k);
    return { st, k, lessons: valid, skipped, holidays: hol, makeups: valid.filter(l => l.kind === 'reposicao'), total: valid.length };
  }
  function messageFor(st, k) {
    return (Store.d.settings.message || '').replace(/\[nome\]/gi, U.firstName(st.name)).replace(/\[m[eê]s\]/gi, U.MONTHS[Number(k.slice(5, 7)) - 1]).replace(/\[ano\]/gi, k.slice(0, 4)).replace(/\[total\]/gi, '');
  }
  /** Desenha a agenda em canvas (base para imagem e PDF). */
  function drawSchedule(sd) {
    const { st, k, lessons, skipped, holidays } = sd; const s = Store.d.settings;
    const W = 1080, rowH = 58, head = 300, notesH = 60 + (skipped.length ? 28 + Math.min(skipped.length, 8) * 26 : 0) + (holidays.length ? 0 : 0);
    const H = head + 54 + Math.max(1, lessons.length) * rowH + notesH + 150;
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    const F = (w, sz) => `${w} ${sz}px Geist, -apple-system, "Segoe UI", Roboto, sans-serif`;
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#0b0b0d'; g.fillRect(0, 0, W, 210);
    g.fillStyle = '#9a9aa3'; g.font = F(600, 20); g.fillText('PROGRAMAÇÃO DE TREINAMENTOS', 72, 76);
    g.fillStyle = '#ffffff'; g.font = F(600, 54); g.fillText(cap(U.monthLabel(k)), 72, 146);
    g.fillStyle = '#9a9aa3'; g.font = F(500, 22); g.fillText(s.ownerName ? `${s.ownerName} · Personal Trainer` : 'Personal Trainer', 72, 184);
    g.fillStyle = '#0b0b0d'; g.font = F(600, 34); g.fillText(st.name, 72, 266);
    g.fillStyle = '#6b6b74'; g.font = F(500, 22); g.textAlign = 'right'; g.fillText(`${sd.total} aula${sd.total === 1 ? '' : 's'} no mês`, W - 72, 266); g.textAlign = 'left';
    let y = head + 10;
    g.fillStyle = '#8a8a93'; g.font = F(600, 17); ['DATA', 'DIA DA SEMANA', 'HORÁRIO', 'OBSERVAÇÃO'].forEach((t, i) => g.fillText(t, [72, 250, 560, 740][i], y)); y += 22;
    g.fillStyle = '#e6e6ea'; g.fillRect(72, y, W - 144, 2); y += 4;
    if (!lessons.length) { g.fillStyle = '#6b6b74'; g.font = F(500, 22); g.fillText('Nenhuma aula programada neste mês.', 72, y + 40); y += rowH; }
    lessons.forEach((l, i) => {
      if (i % 2 === 0) { g.fillStyle = '#f6f6f7'; g.fillRect(72, y, W - 144, rowH); }
      g.fillStyle = '#0b0b0d'; g.font = F(600, 24); g.fillText(U.fdateS(l.date), 92, y + 37);
      g.font = F(500, 22); g.fillStyle = '#2b2b30'; g.fillText(U.DOW[U.parse(l.date).getDay()], 250, y + 37);
      g.font = F(600, 22); g.fillText(`${l.time} – ${U.fromMin(U.toMin(l.time) + l.duration)}`, 560, y + 37);
      g.font = F(500, 19); g.fillStyle = l.kind === 'reposicao' ? '#0f7a4d' : '#6b6b74'; g.fillText(l.kind === 'reposicao' ? 'Reposição' : l.moved ? 'Horário alterado' : (l.location || ''), 740, y + 37);
      y += rowH;
    });
    y += 26;
    if (skipped.length) { g.fillStyle = '#0b0b0d'; g.font = F(600, 19); g.fillText('Sem aula nas seguintes datas', 72, y); y += 30; g.font = F(500, 18); g.fillStyle = '#6b6b74'; skipped.slice(0, 8).forEach(x => { g.fillText(`${U.fdateS(x.date)} (${U.DOW_S[U.parse(x.date).getDay()]}) · ${x.reason}`, 72, y); y += 26; }); y += 8; }
    const otherHol = holidays.filter(h => !skipped.find(x => x.date === h.date));
    if (otherHol.length) { g.fillStyle = '#6b6b74'; g.font = F(500, 17); g.fillText('Feriados do mês: ' + otherHol.map(h => `${U.fdateS(h.date)} ${h.name}`).join(' · ').slice(0, 110), 72, y); y += 30; }
    g.fillStyle = '#e6e6ea'; g.fillRect(72, H - 90, W - 144, 2);
    g.fillStyle = '#8a8a93'; g.font = F(500, 17); g.fillText('Em caso de imprevisto, avise com antecedência para reagendarmos.', 72, H - 52);
    g.textAlign = 'right'; g.fillText('LIFE CONTROL', W - 72, H - 52); g.textAlign = 'left';
    return c;
  }
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const fileBase = (st, k) => `agenda-${U.norm(st.name).replace(/[^a-z0-9]+/g, '-')}-${k}`;
  function canvasBlob(c) { return new Promise(r => c.toBlob(r, 'image/png')); }
  async function schedulePNG(sid, k) { const sd = scheduleData(sid, k); const blob = await canvasBlob(drawSchedule(sd)); return save(fileBase(sd.st, k) + '.png', blob, 'image/png'); }
  function pdfFromCanvases(canvases) {
    const { jsPDF } = window.jspdf || {}; if (!jsPDF) { UI.toast('Gerador de PDF não carregou. Verifique a conexão.'); return null; }
    const pdf = new jsPDF({ unit: 'pt', format: 'a4' }); const pw = pdf.internal.pageSize.getWidth(), ph = pdf.internal.pageSize.getHeight();
    canvases.forEach((c, i) => { if (i) pdf.addPage(); const r = Math.min(pw / c.width, ph / c.height); const w = c.width * r, h = c.height * r; pdf.addImage(c.toDataURL('image/png'), 'PNG', (pw - w) / 2, 0, w, h); });
    return pdf.output('blob');
  }
  async function schedulePDF(sids, k) {
    const cs = sids.map(id => drawSchedule(scheduleData(id, k))); const blob = pdfFromCanvases(cs); if (!blob) return false;
    const name = sids.length === 1 ? fileBase(Dom.student(sids[0]), k) + '.pdf' : `agendas-${k}.pdf`; return save(name, blob, 'application/pdf');
  }
  /* ICS (RFC 5545) */
  function icsEsc(s) { return String(s || '').replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n'); }
  function icsFor(lessons, titleFn) {
    const dt = (d, t) => d.replace(/-/g, '') + 'T' + t.replace(':', '') + '00';
    const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
    const ev = lessons.map(l => ['BEGIN:VEVENT', `UID:${l.key.replace(/\|/g, '-')}@lifecontrol`, `DTSTAMP:${stamp}`, `DTSTART;TZID=America/Sao_Paulo:${dt(l.date, l.time)}`, `DTEND;TZID=America/Sao_Paulo:${dt(l.date, U.fromMin(U.toMin(l.time) + l.duration))}`, `SUMMARY:${icsEsc(titleFn(l))}`, l.location ? `LOCATION:${icsEsc(l.location)}` : '', 'END:VEVENT'].filter(Boolean).join('\r\n'));
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Life Control//PT-BR', 'CALSCALE:GREGORIAN', 'X-WR-TIMEZONE:America/Sao_Paulo', ...ev, 'END:VCALENDAR'].join('\r\n');
  }
  async function scheduleICS(sid, k) { const sd = scheduleData(sid, k); return save(fileBase(sd.st, k) + '.ics', icsFor(sd.lessons, l => l.kind === 'reposicao' ? 'Treino (reposição)' : 'Treino com personal'), 'text/calendar'); }
  /** Link do Google Agenda para cada horário fixo, com recorrência até o fim do mês. */
  function googleLinks(sid, k) {
    const sd = scheduleData(sid, k); const seen = {}; const res = [];
    sd.lessons.forEach(l => { const key = U.parse(l.date).getDay() + l.time; if (seen[key]) return; seen[key] = 1; const until = `${k}-${U.dim(k)}`.replace(/-/g, '') + 'T235959Z'; const dts = l.date.replace(/-/g, '') + 'T' + l.time.replace(':', '') + '00'; const dte = l.date.replace(/-/g, '') + 'T' + U.fromMin(U.toMin(l.time) + l.duration).replace(':', '') + '00'; const p = new URLSearchParams({ action: 'TEMPLATE', text: 'Treino com personal', dates: `${dts}/${dte}`, ctz: 'America/Sao_Paulo', location: l.location || '', recur: l.kind === 'regular' ? `RRULE:FREQ=WEEKLY;UNTIL=${until}` : '' }); res.push({ label: `${U.DOW_S[U.parse(l.date).getDay()]} ${l.time}${l.kind === 'reposicao' ? ' (reposição)' : ''}`, url: 'https://calendar.google.com/calendar/render?' + p.toString() }); });
    return res;
  }
  const waNumber = p => { let n = String(p || '').replace(/\D/g, ''); if (n && n.length <= 11) n = '55' + n; return n; };
  const waLink = (phone, text) => `https://wa.me/${waNumber(phone)}?text=${encodeURIComponent(text)}`;
  function scheduleText(sid, k) { const sd = scheduleData(sid, k); const lines = sd.lessons.map(l => `• ${U.fdateS(l.date)} (${U.DOW_S[U.parse(l.date).getDay()]}) às ${U.timeLabel(l.time)}${l.kind === 'reposicao' ? ' — reposição' : ''}`); const sk = sd.skipped.map(x => `• ${U.fdateS(x.date)}: sem aula (${x.reason})`); return `${messageFor(sd.st, k)}\n\n${cap(U.monthLabel(k))} · ${sd.total} aulas\n${lines.join('\n')}${sk.length ? '\n\nObservações:\n' + sk.join('\n') : ''}`; }

  /* ── Relatórios ── */
  function csv(rows) { return '﻿' + rows.map(r => r.map(v => { const s = String(v ?? ''); return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(';')).join('\r\n'); }
  function xls(title, rows) {
    const x = s => String(s ?? '').replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
    const body = rows.map((r, i) => `<Row>${r.map(v => typeof v === 'number' ? `<Cell${i === 0 ? ' ss:StyleID="h"' : ''}><Data ss:Type="Number">${v}</Data></Cell>` : `<Cell${i === 0 ? ' ss:StyleID="h"' : ''}><Data ss:Type="String">${x(v)}</Data></Cell>`).join('')}</Row>`).join('');
    return `<?xml version="1.0" encoding="UTF-8"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Styles><Style ss:ID="h"><Font ss:Bold="1"/></Style></Styles><Worksheet ss:Name="${x(title.slice(0, 30))}"><Table>${body}</Table></Worksheet></Workbook>`;
  }
  function reportPDF(title, subtitle, rows) {
    const { jsPDF } = window.jspdf || {}; if (!jsPDF) { UI.toast('Gerador de PDF não carregou.'); return null; }
    const pdf = new jsPDF({ unit: 'pt', format: 'a4', orientation: rows[0] && rows[0].length > 5 ? 'landscape' : 'portrait' });
    const pw = pdf.internal.pageSize.getWidth(), ph = pdf.internal.pageSize.getHeight(), m = 40;
    pdf.setFillColor(11, 11, 13); pdf.rect(0, 0, pw, 70, 'F'); pdf.setTextColor(255); pdf.setFontSize(16); pdf.text(title, m, 38); pdf.setFontSize(9); pdf.setTextColor(160); pdf.text(`${subtitle} · gerado em ${U.fdate(U.today())} · LIFE CONTROL`, m, 56);
    const cols = rows[0].length, cw = (pw - m * 2) / cols; let y = 96; pdf.setFontSize(8.5);
    rows.forEach((r, i) => {
      if (y > ph - 40) { pdf.addPage(); y = 50; }
      if (i === 0) { pdf.setTextColor(110); pdf.setFont(undefined, 'bold'); } else { pdf.setTextColor(20); pdf.setFont(undefined, 'normal'); }
      if (i > 0 && i % 2 === 0) { pdf.setFillColor(245, 245, 247); pdf.rect(m - 4, y - 11, pw - m * 2 + 8, 16, 'F'); }
      r.forEach((v, j) => { const s = typeof v === 'number' ? U.money(v) : String(v ?? ''); const t = pdf.splitTextToSize(s, cw - 6)[0] || ''; if (typeof v === 'number') pdf.text(t, m + cw * (j + 1) - 6, y, { align: 'right' }); else pdf.text(t, m + cw * j, y); });
      y += i === 0 ? 20 : 16;
    });
    return pdf.output('blob');
  }
  async function report(fmt, name, title, subtitle, rows) {
    const base = `${name}-${U.today()}`;
    if (fmt === 'csv') return save(base + '.csv', csv(rows.map(r => r.map(v => typeof v === 'number' ? v.toFixed(2).replace('.', ',') : v))), 'text/csv');
    if (fmt === 'xls') return save(base + '.xls', xls(title, rows), 'application/vnd.ms-excel');
    const b = reportPDF(title, subtitle, rows); return b ? save(base + '.pdf', b, 'application/pdf') : false;
  }
  return { initDownloads, save, scheduleData, messageFor, drawSchedule, schedulePNG, schedulePDF, scheduleICS, googleLinks, waLink, scheduleText, icsFor, report, canvasBlob };
})();
