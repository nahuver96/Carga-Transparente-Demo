import { openModal, esc, money, num } from '../ui/helpers.js';
import { printMode } from '../ui/export.js';
import { TARIFF_LABELS } from '../models/models.js';
/** @param {import('../models/models.js').Receipt} r */
export function showReceipt(r) {
  openModal(`<div class="noprint flex justify-end gap-2 mb-3"><button id="rcPrint" class="btn">Imprimir / Guardar PDF</button><button class="btn" onclick="document.getElementById('modal').classList.add('hidden')">Cerrar</button></div>
  <div id="receiptBox" class="bg-white rounded-xl p-8 shadow-xl">
   <div class="flex justify-between border-b-2 border-ink pb-4"><div><div class="font-d text-2xl font-bold">Carga Transparente</div><div class="text-sm text-slate-600">Liquidación de carga de vehículo eléctrico</div></div>
    <div class="text-right text-sm"><div class="font-semibold">N.º ${esc(r.number)}</div><div>Período: ${esc(r.periodTitle)}</div><div>Emitido: ${new Date(r.issuedAt).toLocaleDateString('es-UY')}</div></div></div>
   ${r.provisional ? '<div class="mt-3 text-sm font-semibold text-amber-800 bg-amber-50 rounded p-2">Provisorio: la lectura todavía no fue aprobada.</div>' : ''}
   <div class="grid sm:grid-cols-2 gap-4 py-4 text-sm">
    <div><div class="text-slate-500">Organización</div><div class="font-semibold">${esc(r.orgName)}</div></div>
    <div><div class="text-slate-500">${r.kind === 'fleet' ? 'Vehículo' : 'Unidad / Vehículo'}</div><div class="font-semibold">${esc(r.meterLabel)}</div><div>${esc(r.vehicle)}</div></div>
    <div><div class="text-slate-500">Lecturas</div><div class="num">${r.previous} → ${r.current} kWh</div></div>
    <div><div class="text-slate-500">Tarifa aplicada</div><div class="font-semibold">${TARIFF_LABELS[r.tariff.type]}</div></div></div>
   <table class="w-full text-sm"><thead><tr class="border-y border-slate-300 text-left"><th class="py-2">Franja</th><th class="py-2 text-right">kWh</th><th class="py-2 text-right">$ / kWh</th><th class="py-2 text-right">Importe</th></tr></thead>
   <tbody>${r.lines.map(l => `<tr class="border-b border-slate-100"><td class="py-2">${esc(l.label)}</td><td class="py-2 text-right num">${num(l.kwh)}</td><td class="py-2 text-right num">${l.rate.toFixed(2)}</td><td class="py-2 text-right num">${money(l.amount)}</td></tr>`).join('')}</tbody>
   <tfoot><tr class="font-bold text-lg"><td class="py-3" colspan="3">Total (${num(r.kwh)} kWh)</td><td class="py-3 text-right num">${money(r.total)}</td></tr></tfoot></table>
   ${r.photo ? `<div class="mt-4"><div class="text-sm text-slate-500 mb-1">Foto de respaldo de la lectura</div><img src="${esc(r.photo.url)}" alt="Foto del medidor" class="max-h-48 rounded border"></div>` : ''}
   <p class="mt-6 text-xs text-slate-500">Documento generado por Carga Transparente. Tarifas de demostración, no oficiales.</p></div>`);
  document.getElementById('rcPrint').onclick = () => printMode('receipt');
}
