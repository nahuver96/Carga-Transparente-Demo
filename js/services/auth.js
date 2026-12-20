// SESIÓN / AUTH. Hoy: login de demo. Mañana: reemplazar signIn/getSession/signOut por el proveedor real (JWT, cookie, OIDC...).
import { can } from '../models/models.js';
import { ServiceError } from './mockStore.js';
/** @type {{userId:string,name:string,role:'admin'|'resident',orgId:string,meterId:string|null}|null} */
let session = null;
export const auth = {
  getSession: () => session,
  /** TODO(auth real): validar credenciales contra el backend y devolver la sesión. */
  async signIn(_credentials) { throw new ServiceError('NOT_IMPLEMENTED', 'Login real todavía no disponible.'); },
  /** SOLO DEMO: entra como cualquier rol sin credenciales. Eliminar al conectar auth. */
  async devSignIn({ role, orgId, meterId = null }) {
    session = { userId: `demo-${role}-${meterId || orgId}`, name: role === 'admin' ? 'Gestor (demo)' : 'Residente (demo)', role, orgId, meterId };
    return structuredClone(session);
  },
  async signOut() { session = null; },
};
export function requirePermission(action) {
  if (!session) throw new ServiceError('UNAUTHENTICATED', 'Iniciá sesión para continuar.');
  if (!can(session.role, action)) throw new ServiceError('FORBIDDEN', 'Tu rol no puede realizar esta acción.');
}
export function assertTenant(orgId) {
  if (!session || session.orgId !== orgId) throw new ServiceError('FORBIDDEN', 'No tenés acceso a esta organización.');
}
export function assertOwnMeter(meterId) {
  if (session?.role === 'resident' && session.meterId !== meterId) throw new ServiceError('FORBIDDEN', 'No tenés acceso a esta unidad.');
}
