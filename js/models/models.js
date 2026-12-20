/**
 * CONTRATOS DE DATOS (multi-tenant: todo cuelga de una Organization.id)
 * @typedef {'plana'|'doble'|'triple'} TariffType
 * @typedef {{valle:number,llano:number,punta:number}} Rates  $ por kWh
 * @typedef {{type:TariffType, rates:Rates}} Tariff
 * @typedef {Tariff & {capturedAt:string}} TariffSnapshot  copia inmutable usada al cerrar el período
 * @typedef {{id:string,type:'building'|'fleet',name:string,address:string,currency:'UYU',tariff:Tariff}} Organization
 * @typedef {{id:string,orgId:string,code:string,label:string,vehicle:string,holder:string,previousReading:number,bandSplit:number[]}} Meter
 *   bandSplit = reparto estimado [valle,llano,punta]; en producción sale de la lectura por franja.
 * @typedef {{url:string,name:string,size:number,type:string}} Photo
 * @typedef {{id:string,meterId:string,periodId:string,previous:number,current:number,kwh:number,photo:Photo|null,
 *   status:'borrador'|'pendiente'|'observada'|'aprobada'|'cerrada',note:string,submittedAt:string|null,reviewedAt:string|null}} Reading
 * @typedef {{id:string,orgId:string,label:string,title:string,status:'abierto'|'cerrado',tariff:TariffSnapshot|null,closedAt:string|null}} BillingPeriod
 * @typedef {{number:string,orgId:string,orgName:string,kind:string,periodId:string,periodTitle:string,meterId:string,readingId:string,
 *   meterLabel:string,vehicle:string,previous:number,current:number,kwh:number,lines:{label:string,kwh:number,rate:number,amount:number}[],
 *   total:number,tariff:TariffSnapshot,photo:Photo|null,provisional:boolean,issuedAt:string}} Receipt  (derivado, no se persiste)
 */
export const Role = { ADMIN: 'admin', RESIDENT: 'resident' };
export const ReadingStatus = { DRAFT: 'borrador', PENDING: 'pendiente', FLAGGED: 'observada', APPROVED: 'aprobada', CLOSED: 'cerrada' };
export const PeriodStatus = { OPEN: 'abierto', CLOSED: 'cerrado' };
export const BANDS = ['valle', 'llano', 'punta'];
export const ANOMALY_KWH = 180;
export const TARIFF_LABELS = { plana: 'Plana', doble: 'Doble horario', triple: 'Triple horario' };
export const DEFAULT_RATES = {
  triple: { valle: 2.10, llano: 4.60, punta: 8.20 },
  doble: { valle: 3.20, llano: 3.20, punta: 6.80 },
  plana: { valle: 4.90, llano: 4.90, punta: 4.90 },
};
export const TARIFF_GROUPS = {
  triple: [['Valle (00–07 h)', ['valle']], ['Llano', ['llano']], ['Punta (17–23 h)', ['punta']]],
  doble: [['Fuera de punta', ['valle', 'llano']], ['Punta (17–23 h)', ['punta']]],
  plana: [['Consumo total', ['valle', 'llano', 'punta']]],
};
const PERMS = {
  admin: ['admin:view', 'tariff:update', 'reading:review', 'period:close', 'period:reopen', 'export:summary', 'receipt:any'],
  resident: ['resident:view', 'reading:submit:own', 'receipt:own'],
};
export const can = (role, action) => !!PERMS[role]?.includes(action);

/** Cálculo puro del cargo. Sin I/O: se puede reutilizar igual en el backend. */
export function computeCharge(kwh, split, tariff) {
  const byBand = Object.fromEntries(BANDS.map((b, i) => [b, kwh * split[i]]));
  const lines = TARIFF_GROUPS[tariff.type].map(([label, keys]) => {
    const q = keys.reduce((a, k) => a + byBand[k], 0), rate = tariff.rates[keys[0]];
    return { label, kwh: q, rate, amount: q * rate };
  });
  return { kwh, lines, total: lines.reduce((a, l) => a + l.amount, 0) };
}
