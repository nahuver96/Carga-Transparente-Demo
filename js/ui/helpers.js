export const $ = (s, r = document) => r.querySelector(s);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const money = n => '$ ' + n.toLocaleString('es-UY', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const num = n => n.toLocaleString('es-UY', { maximumFractionDigits: 1 });
export const errMsg = e => e?.message || 'Ocurrió un error inesperado.';
const BADGE = { borrador: 'bg-slate-100 text-slate-700', pendiente: 'bg-amber-100 text-amber-800', observada: 'bg-rose-100 text-rose-800',
  aprobada: 'bg-emerald-100 text-emerald-800', cerrada: 'bg-slate-800 text-white', abierto: 'bg-emerald-100 text-emerald-800', cerrado: 'bg-slate-800 text-white', 'sin lectura': 'bg-slate-100 text-slate-500' };
export const badge = s => `<span class="px-2 py-1 rounded-full text-xs font-semibold ${BADGE[s]}">${esc(s)}</span>`;
export const loadingState = () => `<div class="py-16 text-center text-slate-500" role="status">Cargando…</div>`;
export const emptyState = (t, s = '') => `<div class="py-12 text-center"><div class="font-semibold">${esc(t)}</div><div class="text-sm text-slate-500">${esc(s)}</div></div>`;
export const errorState = m => `<div class="py-12 text-center" role="alert"><div class="font-semibold text-rose-700">${esc(m)}</div><button class="btn mt-3" data-action="retry">Reintentar</button></div>`;
export function toast(msg, kind = 'ok') {
  const t = $('#toast'); t.innerHTML = `<div class="px-4 py-2 rounded-lg text-white shadow-lg ${kind === 'error' ? 'bg-rose-700' : 'bg-ink'}">${esc(msg)}</div>`;
  clearTimeout(toast.t); toast.t = setTimeout(() => t.innerHTML = '', 3500);
}
export function openModal(html) { $('#modalBody').innerHTML = html; $('#modal').classList.remove('hidden'); }
export function closeModal() { $('#modal').classList.add('hidden'); }
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
