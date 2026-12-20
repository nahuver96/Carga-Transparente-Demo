import { organizations, readings, billing } from '../services/index.js';
import { can, ReadingStatus as RS, PeriodStatus, TARIFF_GROUPS, TARIFF_LABELS, DEFAULT_RATES } from '../models/models.js';
import { esc, money, num, badge, loadingState, emptyState, errorState, errMsg, toast, openModal, closeModal } from '../ui/helpers.js';
import { downloadCsv, summaryRows, printMode } from '../ui/export.js';
import { showReceipt } from './receiptView.js';

export async function renderAdmin(root, session, rerender) {
  root.innerHTML = loadingState();
  try {
    const org = await organizations.get(session.orgId), period = await billing.getCurrentPeriod(org.id);
    draw(root, session, { org, period, sum: await billing.summary(org.id, period.id) }, rerender);
  } catch (e) { root.innerHTML = errorState(errMsg(e)); root.onclick = ev => ev.target.closest('[data-action=retry]') && rerender(); }
}

function draw(root, session, d, rerender) {
  const { org, period, sum } = d, closed = period.status === PeriodStatus.CLOSED, t = sum.totals, P = a => can(session.role, a);
  const kpi = (l, v, s) => `<div class="bg-white rounded-xl border border-slate-200 p-4"><div class="text-sm text-slate-600">${l}</div><div class="font-d text-2xl font-bold num mt-1">${v}</div><div class="text-xs text-slate-500 mt-1">${s}</div></div>`;
  const rows = sum.rows.map(({ meter: m, reading: r, charge: c }) => `<tr class="${r?.status === RS.FLAGGED ? 'bg-rose-50/60' : ''}">
    <td class="p-3"><div class="font-semibold">${esc(m.label)}</div><div class="text-xs text-slate-500">${esc(m.holder)}</div></td><td class="p-3 text-slate-600">${esc(m.vehicle)}</td>
    <td class="p-3 text-right num">${c ? num(c.kwh) : '—'}</td><td class="p-3 text-right num font-semibold">${c ? money(c.total) : '—'}</td>
    <td class="p-3">${badge(r?.status ?? 'sin lectura')}</td>
    <td class="p-3 text-right whitespace-nowrap noprint">${r && r.status !== RS.DRAFT && P('reading:review') ? `<button class="text-brand font-semibold hover:underline" data-action="review" data-id="${r.id}">${closed ? 'Ver' : 'Revisar'}</button>` : ''}
    ${r && r.status !== RS.DRAFT && P('receipt:any') ? `<button class="ml-3 btn-primary" data-action="receipt" data-id="${r.id}">Comprobante</button>` : ''}</td></tr>`).join('');
  const tariff = `<aside class="bg-white rounded-xl border border-slate-200 p-4 space-y-3 h-fit noprint"><h2 class="font-d font-bold text-lg">Tarifa del período</h2>
    <select id="tfType" class="inp" ${closed || !P('tariff:update') ? 'disabled' : ''}>${Object.entries(TARIFF_LABELS).map(([k, l]) => `<option value="${k}" ${k === org.tariff.type ? 'selected' : ''}>${l}</option>`).join('')}</select>
    ${TARIFF_GROUPS[org.tariff.type].map(([l, ks]) => `<label class="block text-sm">${esc(l)} ($/kWh)<input type="number" step="0.01" min="0" class="inp num mt-1" data-keys="${ks.join(',')}" value="${org.tariff.rates[ks[0]]}" ${closed || !P('tariff:update') ? 'disabled' : ''}></label>`).join('')}
    <p class="text-xs text-slate-500">${closed ? 'Tarifa congelada al cerrar el período.' : 'Valores ilustrativos. Se congelan al cerrar el período.'}</p></aside>`;
  root.innerHTML = `
  <div class="flex flex-wrap items-end justify-between gap-3"><div><h1 class="font-d text-2xl font-bold">${esc(org.name)}</h1><p class="text-slate-600">${esc(org.address)} · ${esc(period.title)} ${badge(period.status)}</p></div>
   <div class="flex flex-wrap gap-2 text-sm noprint">${P('export:summary') ? '<button class="btn" data-action="csv">Exportar CSV</button><button class="btn" data-action="print">Imprimir / PDF</button>' : ''}
   ${closed ? (P('period:reopen') ? '<button class="btn" data-action="reopen">Reabrir (solo demo)</button>' : '') : (P('period:close') ? '<button class="btn-primary" data-action="close">Cerrar período</button>' : '')}</div></div>
  ${closed ? `<div class="rounded-lg bg-slate-800 text-white p-3 text-sm">Período cerrado el ${new Date(period.closedAt).toLocaleDateString('es-UY')}. Lecturas y tarifa bloqueadas.</div>` : ''}
  <section class="grid grid-cols-2 lg:grid-cols-4 gap-3">${kpi('Total aprobado', money(t.approved), TARIFF_LABELS[sum.tariff.type])}${kpi('Energía aprobada', num(t.approvedKwh) + ' kWh', 'Lecturas aprobadas o cerradas')}${kpi('En revisión', t.inReview, 'Pendientes u observadas')}${kpi('Sin lectura', t.missing, 'Unidades sin enviar')}</section>
  <section class="grid lg:grid-cols-3 gap-6"><div class="lg:col-span-2 bg-white rounded-xl border border-slate-200 overflow-x-auto">
   ${sum.rows.length ? `<table class="w-full text-left text-sm"><thead class="bg-slate-50 text-slate-600"><tr><th class="p-3">Unidad</th><th class="p-3">Vehículo</th><th class="p-3 text-right">kWh</th><th class="p-3 text-right">Importe</th><th class="p-3">Estado</th><th class="p-3"></th></tr></thead><tbody class="divide-y divide-slate-100">${rows}</tbody></table>` : emptyState('Todavía no hay unidades', 'Agregá medidores para empezar a recibir lecturas.')}</div>${tariff}</section>`;

  const save = async tf => { try { await organizations.updateTariff(org.id, tf); rerender(); } catch (e) { toast(errMsg(e), 'error'); rerender(); } };
  root.onchange = ev => {
    const el = ev.target;
    if (el.id === 'tfType') return save({ type: el.value, rates: DEFAULT_RATES[el.value] });
    if (el.dataset.keys) { const rates = { ...org.tariff.rates }; el.dataset.keys.split(',').forEach(k => rates[k] = +el.value || 0); save({ type: org.tariff.type, rates }); }
  };
  root.onclick = async ev => {
    const b = ev.target.closest('[data-action]'); if (!b) return; const a = b.dataset.action;
    try {
      if (a === 'review') return openReview(sum.rows.find(r => r.reading?.id === b.dataset.id).reading, closed, rerender);
      if (a === 'receipt') return showReceipt(await billing.buildReceipt(b.dataset.id));
      if (a === 'csv') return downloadCsv(`liquidacion-${period.label}-${org.id}.csv`, summaryRows(org, period, sum));
      if (a === 'print') return printMode('summary');
      if (a === 'close' && confirm('¿Cerrar el período? Se congelan lecturas y tarifa.')) { await billing.closePeriod(period.id); toast('Período cerrado'); rerender(); }
      if (a === 'reopen') { await billing.reopenPeriod(period.id); toast('Período reabierto'); rerender(); }
    } catch (e) { toast(errMsg(e), 'error'); }
  };
}

function openReview(r, closed, rerender) {
  openModal(`<div class="bg-white rounded-xl p-5 space-y-3"><div class="flex justify-between"><h2 class="font-d text-xl font-bold">Revisar lectura</h2>${badge(r.status)}</div>
   <div class="text-sm num">Anterior ${r.previous} kWh → Actual <b>${r.current} kWh</b> (${num(r.kwh)} kWh)</div>
   ${r.photo ? `<img src="${esc(r.photo.url)}" alt="Foto del medidor" class="max-h-56 rounded border">` : '<div class="text-sm text-slate-500">Sin foto adjunta.</div>'}
   <label class="block text-sm font-semibold">Observación<textarea id="rvNote" class="inp mt-1 font-normal" rows="2" ${closed ? 'disabled' : ''}>${esc(r.note)}</textarea></label>
   <div class="flex justify-end gap-2"><button class="btn" id="rvClose">Cerrar</button>${closed ? '' : '<button class="btn" id="rvFlag">Marcar observada</button><button class="btn-primary" id="rvOk">Aprobar</button>'}</div></div>`);
  const go = decision => async () => { try { await readings.review(r.id, { decision, note: document.getElementById('rvNote').value }); closeModal(); toast('Lectura ' + decision); rerender(); } catch (e) { toast(errMsg(e), 'error'); } };
  document.getElementById('rvClose').onclick = closeModal;
  if (!closed) { document.getElementById('rvOk').onclick = go(RS.APPROVED); document.getElementById('rvFlag').onclick = go(RS.FLAGGED); }
}
