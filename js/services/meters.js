// REEMPLAZAR por: GET /organizations/:id/meters, GET /meters/:id
import { db, delay, ServiceError } from './mockStore.js';
import { requirePermission, assertTenant, assertOwnMeter } from './auth.js';
export const meters = {
  async listByOrg(orgId) { requirePermission('admin:view'); assertTenant(orgId); return delay(db().meters.filter(m => m.orgId === orgId)); },
  async get(id) {
    assertOwnMeter(id);
    const m = db().meters.find(m => m.id === id);
    if (!m) throw new ServiceError('NOT_FOUND', 'Unidad no encontrada.');
    return delay(m);
  },
};
