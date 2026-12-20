import { auth, organizations, meters } from './services/index.js';
import { resetDemo } from './services/mockStore.js'; // SOLO DEMO
import { can, Role } from './models/models.js';
import { $, errMsg, errorState, emptyState } from './ui/helpers.js';
import { renderAdmin } from './views/adminView.js';
import { renderResident } from './views/residentView.js';

let orgs = [], meterCache = {};

async function boot() {
  try {
    orgs = await organizations.list();
    for (const o of orgs) { await auth.devSignIn({ role: Role.ADMIN, orgId: o.id }); meterCache[o.id] = await meters.listByOrg(o.id); }
    await auth.devSignIn({ role: Role.ADMIN, orgId: orgs[0].id });
    await render();
  } catch (e) { $('#app').innerHTML = errorState(errMsg(e)); }
}

async function signAs(role, orgId, meterId) {
  await auth.devSignIn({ role, orgId, meterId: role === Role.RESIDENT ? (meterId ?? meterCache[orgId][0]?.id ?? null) : null });
  render();
}

function drawBar(s) {
  const seg = (on, attrs, label) => `<button ${attrs} class="px-3 py-1.5 rounded-md ${on ? 'bg-white text-ink font-semibold' : 'text-white/80'}">${label}</button>`;
  $('#demoBar').innerHTML = `<div class="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center gap-3 justify-between">
   <div class="font-d text-lg font-bold">Carga Transparente</div>
   <div class="flex flex-wrap items-center gap-2">
    <span class="text-white/60">Rol:</span><div class="flex rounded-lg bg-white/10 p-1">${seg(s.role === 'admin', 'data-role="admin"', 'Admin')}${seg(s.role === 'resident', 'data-role="resident"', 'Residente / Chofer')}</div>
    <div class="flex rounded-lg bg-white/10 p-1">${orgs.map(o => seg(o.id === s.orgId, `data-org="${o.id}"`, o.type === 'building' ? 'Edificio' : 'Flota')).join('')}</div>
    ${s.role === 'resident' ? `<select data-meter class="bg-white/10 rounded-lg px-2 py-2">${meterCache[s.orgId].map(m => `<option class="text-ink" value="${m.id}" ${m.id === s.meterId ? 'selected' : ''}>${m.label}</option>`).join('')}</select>` : ''}
    <button data-reset class="text-xs underline text-white/60 ml-2">Restablecer datos de demo</button></div></div>`;
}

$('#demoBar').addEventListener('click', async e => {
  const s = auth.getSession(), b = e.target.closest('button'); if (!b) return;
  if (b.dataset.role) await signAs(b.dataset.role, s.orgId);
  else if (b.dataset.org) await signAs(s.role, b.dataset.org);
  else if ('reset' in b.dataset) { resetDemo(); render(); }
});
$('#demoBar').addEventListener('change', e => e.target.dataset.meter !== undefined && signAs(Role.RESIDENT, auth.getSession().orgId, e.target.value));

async function render() {
  const s = auth.getSession(), app = $('#app'); drawBar(s);
  if (can(s.role, 'admin:view')) return renderAdmin(app, s, render);
  if (can(s.role, 'resident:view')) return renderResident(app, s, render);
  app.innerHTML = emptyState('Sin acceso', 'Tu rol no tiene vistas habilitadas.');
}
boot();
