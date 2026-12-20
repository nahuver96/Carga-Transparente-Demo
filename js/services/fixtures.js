// Datos de demo. En producción esto desaparece: lo reemplaza la base de datos.
import { DEFAULT_RATES } from '../models/models.js';
const photo = kwh => ({ url: 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180"><rect width="320" height="180" fill="#1b2b30"/><rect x="40" y="55" width="240" height="60" rx="6" fill="#c9d8c5"/><text x="160" y="100" font-size="38" font-family="monospace" text-anchor="middle" fill="#12262B">${kwh}.0</text><text x="160" y="150" font-size="12" fill="#9fb8b0" text-anchor="middle">kWh · foto de ejemplo</text></svg>`), name: 'medidor.svg', size: 900, type: 'image/svg+xml' });
const T = '2026-12-02T10:00:00Z';
const PER = { x: 'per_x_202611', f: 'per_f_202611' };
// [org, code, label, vehicle, holder, previous, current|null, split, status, note]
const M = [
  ['x','201','Apto 201 · Cochera 12','Tesla Model 3','Familia Acosta',1240,1318,[.72,.20,.08],'aprobada',''],
  ['x','304','Apto 304 · Cochera 7','BYD Dolphin','M. Sosa',860,924,[.80,.15,.05],'pendiente',''],
  ['x','502','Apto 502 · Cochera 21','Renault Kangoo Z.E.','R. Techera',2105,2193,[.65,.25,.10],'aprobada',''],
  ['x','603','Apto 603 · Cochera 3','Nissan Leaf','L. Pereira',540,null,[.75,.18,.07],null,''],
  ['x','701','Apto 701 · Cochera 15','Chevrolet Bolt','Familia Rocha',1760,1992,[.40,.35,.25],'observada','Consumo atípico: verificar lectura con el titular.'],
  ['x','PH2','PH 2 · Cochera 30','Hyundai Kona Electric','D. Cabrera',980,1047,[.78,.16,.06],'borrador',''],
  ['f','R01','Reparto 01','Renault Kangoo Z.E.','J. Pereira',3100,3262,[.85,.12,.03],'aprobada',''],
  ['f','R02','Reparto 02','Renault Kangoo Z.E.','M. Techera',2870,3010,[.82,.14,.04],'pendiente',''],
  ['f','R03','Reparto 03','JAC E-JS1','L. Cabrera',1400,null,[.70,.22,.08],null,''],
  ['f','C04','Comercial 04','BYD Yuan Plus','A. Rocha',1950,2201,[.50,.30,.20],'observada','Consumo atípico: verificar lectura con el titular.'],
  ['f','C05','Comercial 05','Chevrolet Bolt EUV','S. Duarte',760,842,[.76,.17,.07],'aprobada',''],
];
export const fixtures = {
  organizations: [
    { id: 'org_x', type: 'building', name: 'Edificio "X" — Pocitos', address: 'Av. Brasil, Montevideo · Gastos comunes', currency: 'UYU', tariff: { type: 'triple', rates: { ...DEFAULT_RATES.triple } } },
    { id: 'org_f', type: 'fleet', name: 'Logística Río de la Plata S.A.', address: 'Flota de reparto · Reintegro a colaboradores', currency: 'UYU', tariff: { type: 'triple', rates: { ...DEFAULT_RATES.triple } } },
  ],
  periods: [
    { id: PER.x, orgId: 'org_x', label: '2026-11', title: 'Noviembre 2026', status: 'abierto', tariff: null, closedAt: null },
    { id: PER.f, orgId: 'org_f', label: '2026-11', title: 'Noviembre 2026', status: 'abierto', tariff: null, closedAt: null },
  ],
  meters: M.map(m => ({ id: 'm_' + m[1], orgId: 'org_' + m[0], code: m[1], label: m[2], vehicle: m[3], holder: m[4], previousReading: m[5], bandSplit: m[7] })),
  readings: M.filter(m => m[8]).map(m => ({
    id: 'r_' + m[1], meterId: 'm_' + m[1], periodId: PER[m[0]], previous: m[5], current: m[6], kwh: m[6] - m[5],
    photo: m[8] === 'borrador' ? null : photo(m[6]), status: m[8], note: m[9],
    submittedAt: m[8] === 'borrador' ? null : T, reviewedAt: ['aprobada', 'observada'].includes(m[8]) ? T : null })),
};
