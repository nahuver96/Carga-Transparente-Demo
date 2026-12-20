import { TARIFF_LABELS } from '../models/models.js';
export function printMode(mode) {
  document.body.dataset.print = mode;
  window.addEventListener('afterprint', () => delete document.body.dataset.print, { once: true });
  window.print();
}
export function summaryRows(org, period, sum) {
  const head = ['Unidad', 'Titular', 'Vehículo', 'Lectura anterior', 'Lectura actual', 'kWh', 'Importe (UYU)', 'Estado', 'Observación'];
  const body = sum.rows.map(({ meter: m, reading: r, charge: c }) => [m.label, m.holder, m.vehicle, r?.previous ?? m.previousReading, r?.current ?? '', c ? c.kwh.toFixed(1) : '', c ? c.total.toFixed(2) : '', r?.status ?? 'sin lectura', r?.note ?? '']);
  return [[org.name, period.title, TARIFF_LABELS[sum.tariff.type]], head, ...body];
}
export function downloadCsv(filename, rows) {
  const q = v => `"${String(v).replace(/"/g, '""')}"`;
  const blob = new Blob(['\ufeff' + rows.map(r => r.map(q).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: filename });
  a.click(); URL.revokeObjectURL(a.href);
}
