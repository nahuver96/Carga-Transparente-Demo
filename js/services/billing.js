// REEMPLAZAR por: GET /organizations/:id/period/current, GET /periods/:id/summary, POST /periods/:id/close, GET /readings/:id/receipt
import { db, delay, ServiceError } from './mockStore.js';
import { auth, requirePermission, assertTenant, assertOwnMeter } from './auth.js';
import { ReadingStatus as RS, PeriodStatus, computeCharge } from '../models/models.js';
const tariffFor = (org, period) => period.status === PeriodStatus.CLOSED && period.tariff ? period.tariff : { ...org.tariff, capturedAt: new Date().toISOString() };
const ctx = periodId => { const period = db().periods.find(p => p.id === periodId); return { period, org: db().organizations.find(o => o.id === period.orgId) }; };
const billable = r => r && [RS.APPROVED, RS.CLOSED].includes(r.status);
export const billing = {
  async getCurrentPeriod(orgId) {
    const p = db().periods.find(p => p.orgId === orgId);
    if (!p) throw new ServiceError('NOT_FOUND', 'No hay período abierto para esta organización.');
    return delay(p);
  },
  async summary(orgId, periodId) {
    requirePermission('export:summary'); assertTenant(orgId);
    const { period, org } = ctx(periodId), tariff = tariffFor(org, period);
    const rows = db().meters.filter(m => m.orgId === orgId).map(meter => {
      const reading = db().readings.find(r => r.meterId === meter.id && r.periodId === periodId) ?? null;
      return { meter, reading, charge: reading?.current != null ? computeCharge(reading.kwh, meter.bandSplit, tariff) : null };
    });
    const ok = rows.filter(r => billable(r.reading));
    return delay({ rows, tariff, totals: {
      approved: ok.reduce((a, r) => a + r.charge.total, 0), approvedKwh: ok.reduce((a, r) => a + r.charge.kwh, 0),
      inReview: rows.filter(r => [RS.PENDING, RS.FLAGGED].includes(r.reading?.status)).length,
      missing: rows.filter(r => !r.reading).length } });
  },
  /** Estimación en vivo para el formulario (no guarda nada). */
  async estimate({ meterId, current }) {
    assertOwnMeter(meterId);
    const meter = db().meters.find(m => m.id === meterId), org = db().organizations.find(o => o.id === meter.orgId);
    const kwh = current - meter.previousReading;
    return delay(Number.isFinite(kwh) && kwh >= 0 ? computeCharge(kwh, meter.bandSplit, org.tariff) : null, 80);
  },
  async buildReceipt(readingId) {
    const r = db().readings.find(r => r.id === readingId), meter = db().meters.find(m => m.id === r.meterId);
    if (auth.getSession()?.role === 'resident') { requirePermission('receipt:own'); assertOwnMeter(meter.id); } else { requirePermission('receipt:any'); assertTenant(meter.orgId); }
    const { period, org } = ctx(r.periodId), tariff = tariffFor(org, period), c = computeCharge(r.kwh, meter.bandSplit, tariff);
    return delay({ number: `CT-${period.label.replace('-', '')}-${meter.code}`, orgId: org.id, orgName: org.name, kind: org.type, periodId: period.id, periodTitle: period.title,
      meterId: meter.id, readingId: r.id, meterLabel: meter.label, vehicle: meter.vehicle, previous: r.previous, current: r.current, kwh: r.kwh,
      lines: c.lines, total: c.total, tariff, photo: r.photo, provisional: !billable(r), issuedAt: new Date().toISOString() });
  },
  async closePeriod(periodId) {
    requirePermission('period:close');
    const { period, org } = ctx(periodId); assertTenant(org.id);
    const rs = db().readings.filter(r => r.periodId === periodId), open = rs.filter(r => [RS.PENDING, RS.FLAGGED].includes(r.status)).length;
    if (open) throw new ServiceError('UNREVIEWED', `Hay ${open} lectura(s) pendientes u observadas. Apruebalas antes de cerrar.`);
    rs.filter(r => r.status === RS.APPROVED).forEach(r => { r.status = RS.CLOSED; db().meters.find(m => m.id === r.meterId).previousReading = r.current; });
    Object.assign(period, { status: PeriodStatus.CLOSED, tariff: { ...org.tariff, capturedAt: new Date().toISOString() }, closedAt: new Date().toISOString() });
    return delay(period);
  },
  /** Solo para la demo. En producción un período cerrado no se reabre desde el cliente. */
  async reopenPeriod(periodId) {
    requirePermission('period:reopen');
    const { period, org } = ctx(periodId); assertTenant(org.id);
    db().readings.filter(r => r.periodId === periodId && r.status === RS.CLOSED).forEach(r => { r.status = RS.APPROVED; db().meters.find(m => m.id === r.meterId).previousReading = r.previous; });
    Object.assign(period, { status: PeriodStatus.OPEN, tariff: null, closedAt: null });
    return delay(period);
  },
};
