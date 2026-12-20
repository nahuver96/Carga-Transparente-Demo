// REEMPLAZAR por: GET /organizations, GET /organizations/:id, PUT /organizations/:id/tariff
import { db, delay, ServiceError } from './mockStore.js';
import { requirePermission, assertTenant } from './auth.js';
import { PeriodStatus } from '../models/models.js';
export const organizations = {
  async list() { return delay(db().organizations); },
  async get(id) {
    const o = db().organizations.find(o => o.id === id);
    if (!o) throw new ServiceError('NOT_FOUND', 'Organización no encontrada.');
    return delay(o);
  },
  async updateTariff(orgId, { type, rates }) {
    requirePermission('tariff:update'); assertTenant(orgId);
    if (db().periods.find(p => p.orgId === orgId)?.status === PeriodStatus.CLOSED) throw new ServiceError('PERIOD_CLOSED', 'El período está cerrado: la tarifa no se puede modificar.');
    const o = db().organizations.find(o => o.id === orgId);
    o.tariff = { type, rates: { ...rates } };
    return delay(o);
  },
};
