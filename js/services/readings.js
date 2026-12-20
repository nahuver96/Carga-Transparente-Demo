// REEMPLAZAR por: GET /periods/:id/readings, GET /meters/:id/readings?period=, POST /readings, POST /readings/:id/review, POST /uploads
import { db, delay, uid, ServiceError } from './mockStore.js';
import { auth, requirePermission, assertTenant, assertOwnMeter } from './auth.js';
import { ReadingStatus as RS, PeriodStatus, ANOMALY_KWH } from '../models/models.js';
const find = (meterId, periodId) => db().readings.find(r => r.meterId === meterId && r.periodId === periodId);
export const readings = {
  async getForMeter(meterId, periodId) { assertOwnMeter(meterId); return delay(find(meterId, periodId) ?? null); },
  /** Sube la foto y devuelve {url,name,size,type}. En producción: subir a storage y devolver la URL. */
  async attachPhoto(file) {
    const url = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(new ServiceError('UPLOAD', 'No se pudo leer la imagen.')); r.readAsDataURL(file); });
    return { url, name: file.name, size: file.size, type: file.type };
  },
  async submit({ meterId, periodId, current, photo, draft = false }) {
    requirePermission('reading:submit:own'); assertOwnMeter(meterId);
    const period = db().periods.find(p => p.id === periodId), meter = db().meters.find(m => m.id === meterId);
    if (period.status === PeriodStatus.CLOSED) throw new ServiceError('PERIOD_CLOSED', 'El período está cerrado.');
    if (!Number.isFinite(current) || current < meter.previousReading) throw new ServiceError('VALIDATION', `La lectura debe ser un número igual o mayor a ${meter.previousReading} kWh.`);
    if (!draft && !photo) throw new ServiceError('VALIDATION', 'Adjuntá la foto del medidor para enviar.');
    let r = find(meterId, periodId);
    if (r && ![RS.DRAFT, RS.FLAGGED].includes(r.status)) throw new ServiceError('LOCKED', 'La lectura ya está en revisión o aprobada.');
    if (!r) { r = { id: uid('r'), meterId, periodId, previous: meter.previousReading, reviewedAt: null }; db().readings.push(r); }
    const kwh = current - r.previous, flagged = !draft && kwh > ANOMALY_KWH;
    Object.assign(r, { current, kwh, photo: photo ?? null, status: draft ? RS.DRAFT : flagged ? RS.FLAGGED : RS.PENDING,
      note: flagged ? 'Consumo atípico: verificar lectura con el titular.' : '', submittedAt: draft ? null : new Date().toISOString() });
    return delay(r);
  },
  async review(readingId, { decision, note = '' }) {
    requirePermission('reading:review');
    const r = db().readings.find(r => r.id === readingId), m = db().meters.find(m => m.id === r.meterId);
    assertTenant(m.orgId);
    if (db().periods.find(p => p.id === r.periodId).status === PeriodStatus.CLOSED) throw new ServiceError('PERIOD_CLOSED', 'El período está cerrado.');
    if (![RS.APPROVED, RS.FLAGGED].includes(decision)) throw new ServiceError('VALIDATION', 'Decisión inválida.');
    if (decision === RS.FLAGGED && !note.trim()) throw new ServiceError('VALIDATION', 'Indicá el motivo de la observación.');
    Object.assign(r, { status: decision, note: note.trim(), reviewedAt: new Date().toISOString() });
    return delay(r);
  },
};
