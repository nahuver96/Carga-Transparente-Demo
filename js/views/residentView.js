import { meters, organizations, billing, readings } from '../services/index.js';
import { can, ReadingStatus as RS, PeriodStatus } from '../models/models.js';
import { esc, money, num, badge, loadingState, emptyState, errorState, errMsg, toast } from '../ui/helpers.js';
import { validatePhoto } from '../ui/photo.js';
import { showReceipt } from './receiptView.js';

const COPY = { borrador: 'Guardaste un borrador. Falta enviarlo a revisión.', pendiente: 'Enviada. El gestor la está revisando.', observada: 'El gestor te dejó una observación. Corregí y volvé a enviar.', aprobada: 'Lectura aprobada. Ya podés descargar tu comprobante.', cerrada: 'Período cerrado. Tu comprobante es definitivo.' };

export async function renderResident(root, session, rerender) {
  root.innerHTML = loadingState();
  if (!can(session.role, 'resident:view')) { root.innerHTML = emptyState('Sin acceso', 'Tu rol no puede ver esta pantalla.'); return; }
  if (!session.meterId) { root.innerHTML = emptyState('No tenés una unidad asignada', 'Pedile al gestor que te vincule a un medidor.'); return; }
  try {
    const meter = await meters.get(session.meterId), org = await organizations.get(meter.orgId), period = await billing.getCurrentPeriod(org.id);
    draw(root, { meter, org, period, reading: await readings.getForMeter(meter.id, period.id) }, rerender);
  } catch (e) { root.innerHTML = errorState(errMsg(e)); root.onclick = ev => ev.target.closest('[data-action=retry]') && rerender(); }
}

function draw(root, { meter, org, period, reading }, rerender) {
  const closed = period.status === PeriodStatus.CLOSED, st = reading?.status ?? 'sin lectura';
  const editable = !closed && (!reading || [RS.DRAFT, RS.FLAGGED].includes(reading.status));
  let photo = reading?.photo ?? null;
  root.innerHTML = `<div class="max-w-xl mx-auto space-y-4">
   <div><h1 class="font-d text-2xl font-bold">${esc(meter.label)}</h1><p class="text-slate-600">${esc(meter.vehicle)} · ${esc(org.name)} · ${esc(period.title)} ${badge(period.status)}</p></div>
   <div class="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
    <div class="flex items-center justify-between"><span class="font-semibold">Estado de tu lectura</span>${badge(st)}</div>
    <p class="text-sm text-slate-600">${closed && !reading ? 'El período se cerró sin tu lectura. Consultá con el gestor.' : COPY[st] ?? 'Todavía no cargaste la lectura de este mes.'}</p>
    ${reading?.note ? `<div class="text-sm rounded bg-rose-50 text-rose-800 p-2">Observación del gestor: ${esc(reading.note)}</div>` : ''}
    ${editable ? `<div class="grid grid-cols-2 gap-3"><div class="text-sm font-semibold">Lectura anterior<div class="mt-1 px-3 py-2 rounded-lg bg-slate-100 font-normal num">${meter.previousReading} kWh</div></div>
     <label class="text-sm font-semibold">Lectura actual (kWh)<input id="rdCur" type="number" step="0.1" class="inp num mt-1 font-normal" value="${reading?.current ?? ''}"></label></div>
     <label class="block text-sm font-semibold">Foto del medidor (JPG, PNG o WebP)<input id="rdFile" type="file" accept="image/jpeg,image/png,image/webp" class="mt-1 block w-full text-sm font-normal"></label>
     <img id="rdPrev" alt="Vista previa de la foto" class="${photo ? '' : 'hidden'} max-h-44 rounded border" src="${photo ? esc(photo.url) : ''}">
     <div id="rdMsg" class="text-sm rounded bg-teal-50 p-2" role="status">Ingresá la lectura para ver tu importe estimado.</div>
     <div class="flex justify-end gap-2"><button class="btn" data-action="draft">Guardar borrador</button><button class="btn-primary" data-action="send">Enviar a revisión</button></div>` : ''}
    ${reading && reading.status !== RS.DRAFT && !editable ? `<img src="${esc(reading.photo.url)}" alt="Foto enviada" class="max-h-44 rounded border"><div class="text-sm num">Lectura ${reading.previous} → ${reading.current} kWh (${num(reading.kwh)} kWh)</div>` : ''}
    ${reading && [RS.APPROVED, RS.CLOSED].includes(reading.status) && can('resident', 'receipt:own') ? `<button class="btn-primary" data-action="receipt">Ver comprobante</button>` : ''}</div></div>`;
  if (!editable) { root.onclick = async ev => { if (ev.target.closest('[data-action=receipt]')) try { showReceipt(await billing.buildReceipt(reading.id)); } catch (e) { toast(errMsg(e), 'error'); } }; return; }

  const cur = () => parseFloat(document.getElementById('rdCur').value), msg = t => document.getElementById('rdMsg').innerHTML = t;
  document.getElementById('rdCur').oninput = async () => {
    const c = await billing.estimate({ meterId: meter.id, current: cur() });
    msg(c ? `Consumo: <b class="num">${num(c.kwh)} kWh</b> · Importe estimado: <b class="num">${money(c.total)}</b>` : 'La lectura debe ser igual o mayor a la anterior.');
  };
  document.getElementById('rdFile').onchange = async ev => {
    const f = ev.target.files[0]; if (!f) return;
    const err = validatePhoto(f); if (err) { ev.target.value = ''; return toast(err, 'error'); }
    try { photo = await readings.attachPhoto(f); const i = document.getElementById('rdPrev'); i.src = photo.url; i.classList.remove('hidden'); } catch (e) { toast(errMsg(e), 'error'); }
  };
  root.onclick = async ev => {
    const a = ev.target.closest('[data-action]')?.dataset.action; if (!a) return;
    try { await readings.submit({ meterId: meter.id, periodId: period.id, current: cur(), photo, draft: a === 'draft' }); toast(a === 'draft' ? 'Borrador guardado' : 'Lectura enviada'); rerender(); }
    catch (e) { toast(errMsg(e), 'error'); }
  };
}
