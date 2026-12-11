// Verificar rol
if (getRolActual() !== 'ADMIN') {
  alert('Solo administradores pueden acceder a la auditoría');
  window.location.href = '/dashboard.html';
}

document.getElementById('header').innerHTML = renderTopbar('auditoria.html');

let paginaActual = 1;
let ultimaData = [];

// ═══════════════════════════════════════════
// Colores por acción
// ═══════════════════════════════════════════
const COLOR_ACCION = {
  LOGIN:            '#667eea',
  CREATE_PRODUCTO:  '#10b981',
  UPDATE_PRODUCTO:  '#f59e0b',
  DELETE_PRODUCTO:  '#ef4444',
  CREATE_ENTRADA:   '#10b981',
  UPDATE_ENTRADA:   '#f59e0b',
  DELETE_ENTRADA:   '#ef4444',
  CREATE_SALIDA:    '#10b981',
  UPDATE_SALIDA:    '#f59e0b',
  DELETE_SALIDA:    '#ef4444',
  CREATE_USUARIO:   '#667eea',
  UPDATE_ROL:       '#8b5cf6',
  RESET_CLAVE:      '#06b6d4',
  DELETE_USUARIO:   '#ef4444',
};

function badgeAccion(action) {
  const color = COLOR_ACCION[action] || '#6b7280';
  return `<span style="background:${color};color:white;padding:3px 10px;
    border-radius:10px;font-size:11px;font-weight:600;white-space:nowrap;">
    ${action}</span>`;
}

function badgeRecurso(resource) {
  return `<span style="background:#f3f4f6;color:#374151;padding:3px 10px;
    border-radius:10px;font-size:11px;font-weight:500;">
    ${resource}</span>`;
}

// ═══════════════════════════════════════════
// Cargar opciones de los selects
// ═══════════════════════════════════════════
async function cargarOpciones() {
  try {
    const json = await apiFetch('/api/auditoria/opciones');
    const { acciones, recursos } = json.data;

    const selAction = document.getElementById('filtro-action');
    acciones.forEach(a => {
      const opt = document.createElement('option');
      opt.value = a;
      opt.textContent = a;
      selAction.appendChild(opt);
    });

    const selResource = document.getElementById('filtro-resource');
    recursos.forEach(r => {
      const opt = document.createElement('option');
      opt.value = r;
      opt.textContent = r;
      selResource.appendChild(opt);
    });
  } catch (e) {
    console.error('Error al cargar opciones:', e);
  }
}

// ═══════════════════════════════════════════
// Cargar registros
// ═══════════════════════════════════════════
async function cargar(pagina = 1) {
  const tbody = document.getElementById('tbody');
  tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:20px;color:#6b7280;">Cargando…</td></tr>';

  const fd = new FormData(document.getElementById('form-filtros'));
  const params = new URLSearchParams();
  params.set('page', pagina);
  params.set('limit', '20');

  for (const [k, v] of fd.entries()) {
    if (v) params.set(k, v);
  }

  try {
    const json = await apiFetch(`/api/auditoria?${params.toString()}`);
    const { data, pagination } = json;
    ultimaData = data;
    paginaActual = pagination.page;

    const resumen = document.getElementById('resumen');
    resumen.innerHTML = `Mostrando <strong>${data.length}</strong> de <strong>${pagination.total}</strong> registros · Página <strong>${pagination.page}</strong> de <strong>${pagination.totalPages}</strong>`;

    if (data.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:20px;color:#6b7280;">Sin registros con esos filtros</td></tr>';
      document.getElementById('paginacion').innerHTML = '';
      return;
    }

    tbody.innerHTML = data.map(r => `
      <tr>
        <td style="white-space:nowrap;font-size:12px;">${new Date(r.createdAt).toLocaleString('es-NI')}</td>
        <td><strong>${r.actorId || '—'}</strong></td>
        <td>${badgeAccion(r.action)}</td>
        <td>${badgeRecurso(r.resource)}</td>
        <td style="font-size:12px;color:#6b7280;">${r.targetId || '—'}</td>
        <td style="font-size:11px;color:#9ca3af;">${r.ip || '—'}</td>
        <td style="white-space:nowrap;">
          <button data-action="detalle" data-id="${r.id}"
            style="width:auto;padding:4px 10px;font-size:12px;background:#667eea;">
            👁️ Ver
          </button>
        </td>
      </tr>
    `).join('');

    tbody.querySelectorAll('button[data-action="detalle"]').forEach(b =>
      b.addEventListener('click', () => verDetalle(b.dataset.id)));

    const pag = {
      items: data,
      total: pagination.total,
      totalPaginas: pagination.totalPages,
      paginaActual: pagination.page,
      desde: (pagination.page - 1) * pagination.limit + 1,
      hasta: Math.min((pagination.page - 1) * pagination.limit + data.length, pagination.total),
    };
    document.getElementById('paginacion').innerHTML = renderPaginacion(pag);

  } catch (e) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:20px;color:#ef4444;">${e.message}</td></tr>`;
  }
}

// ═══════════════════════════════════════════
// Helpers de renderizado para el modal
// ═══════════════════════════════════════════
function renderJSONBlock(val) {
  if (!val) return '<em style="color:#9ca3af;">Sin datos</em>';
  try {
    const obj = typeof val === 'string' ? JSON.parse(val) : val;
    return `<pre style="background:#f9fafb;padding:12px;border-radius:6px;
      overflow-x:auto;font-size:12px;line-height:1.5;margin:0;">${JSON.stringify(obj, null, 2)}</pre>`;
  } catch {
    return `<pre style="background:#f9fafb;padding:12px;border-radius:6px;
      overflow-x:auto;font-size:12px;margin:0;">${val}</pre>`;
  }
}

function formatearValor(v) {
  if (v === undefined) return '<em style="color:#9ca3af;">—</em>';
  if (v === null) return '<em style="color:#9ca3af;">null</em>';
  if (typeof v === 'object') return `<code style="font-size:11px;">${JSON.stringify(v)}</code>`;
  return String(v);
}

/**
 * Tabla de diferencias (Antes vs Después) para UPDATE_*
 */
function renderDiff(oldValues, newValues) {
  const oldObj = oldValues || {};
  const newObj = newValues || {};

  const IGNORE = ['id', 'createdAt', 'updatedAt'];
  const allKeys = new Set([...Object.keys(oldObj), ...Object.keys(newObj)]);
  const keys = [...allKeys].filter(k => !IGNORE.includes(k));

  if (keys.length === 0) {
    return '<p style="color:#6b7280;font-size:13px;">Sin campos para comparar</p>';
  }

  const filas = keys.map(k => {
    const oldV = oldObj[k];
    const newV = newObj[k];
    const changed = JSON.stringify(oldV) !== JSON.stringify(newV);

    return `
      <tr style="background:${changed ? '#fef2f2' : 'white'};">
        <td style="padding:6px 10px; border:1px solid #e5e7eb; font-weight:600; font-size:12px;">${k}</td>
        <td style="padding:6px 10px; border:1px solid #e5e7eb; font-size:12px;
                   ${changed ? 'color:#ef4444; font-weight:600;' : 'color:#6b7280;'}">
          ${formatearValor(oldV)}
        </td>
        <td style="padding:6px 10px; border:1px solid #e5e7eb; font-size:12px;
                   ${changed ? 'color:#10b981; font-weight:600;' : 'color:#6b7280;'}">
          ${formatearValor(newV)}
        </td>
      </tr>
    `;
  }).join('');

  return `
    <table style="width:100%; border-collapse:collapse;">
      <thead>
        <tr style="background:#f9fafb;">
          <th style="padding:8px 10px; text-align:left; border:1px solid #e5e7eb; font-size:12px;">Campo</th>
          <th style="padding:8px 10px; text-align:left; border:1px solid #e5e7eb; font-size:12px;">🔴 Antes</th>
          <th style="padding:8px 10px; text-align:left; border:1px solid #e5e7eb; font-size:12px;">🟢 Después</th>
        </tr>
      </thead>
      <tbody>${filas}</tbody>
    </table>
  `;
}

// ═══════════════════════════════════════════
// Ver detalle en modal
// ═══════════════════════════════════════════
function verDetalle(id) {
  const r = ultimaData.find(x => x.id === id);
  if (!r) return;

  document.getElementById('modal-titulo').textContent = `${r.action} · ${r.resource}`;

  const esUpdate = r.action.startsWith('UPDATE_') || r.action === 'RESET_CLAVE';
  const esDelete = r.action.startsWith('DELETE_');
  const esCreate = r.action.startsWith('CREATE_') || r.action === 'LOGIN' || r.action === 'SEED_DATA';

  let seccion = '';

  if (esUpdate) {
    seccion = `
      <div style="margin-top:20px;">
        <h4 style="font-size:14px;color:#374151;margin-bottom:10px;">
          🔄 Cambios realizados
        </h4>
        ${renderDiff(r.oldValues, r.newValues)}
      </div>
    `;
  } else if (esDelete) {
    seccion = `
      <div style="margin-top:20px;">
        <h4 style="font-size:14px;color:#ef4444;margin-bottom:10px;">
          🗑️ Registro eliminado — estado anterior
        </h4>
        ${renderJSONBlock(r.oldValues)}
      </div>
    `;
  } else if (esCreate) {
    seccion = `
      <div style="margin-top:20px;">
        <h4 style="font-size:14px;color:#10b981;margin-bottom:10px;">
          ✨ Datos registrados
        </h4>
        ${renderJSONBlock(r.newValues)}
      </div>
    `;
  }

  document.getElementById('modal-body').innerHTML = `
    <div style="display:grid;grid-template-columns:120px 1fr;gap:8px 16px;font-size:14px;">
      <div style="color:#6b7280;">ID:</div>
      <div style="font-family:monospace;font-size:12px;word-break:break-all;">${r.id}</div>

      <div style="color:#6b7280;">Fecha:</div>
      <div>${new Date(r.createdAt).toLocaleString('es-NI')}</div>

      <div style="color:#6b7280;">Actor:</div>
      <div><strong>${r.actorId || '—'}</strong></div>

      <div style="color:#6b7280;">Acción:</div>
      <div>${badgeAccion(r.action)}</div>

      <div style="color:#6b7280;">Recurso:</div>
      <div>${badgeRecurso(r.resource)}</div>

      <div style="color:#6b7280;">Target:</div>
      <div><strong>${r.targetId || '—'}</strong></div>

      <div style="color:#6b7280;">IP:</div>
      <div style="font-family:monospace;font-size:12px;">${r.ip || '—'}</div>

      <div style="color:#6b7280;">User Agent:</div>
      <div style="font-size:11px;color:#6b7280;word-break:break-all;">${r.userAgent || '—'}</div>
    </div>

    ${seccion}
  `;

  document.getElementById('modal-detalle').style.display = 'flex';
}

// ═══════════════════════════════════════════
// Cerrar modal
// ═══════════════════════════════════════════
document.getElementById('btn-cerrar-modal').addEventListener('click', () => {
  document.getElementById('modal-detalle').style.display = 'none';
});

document.getElementById('modal-detalle').addEventListener('click', (e) => {
  if (e.target.id === 'modal-detalle') {
    document.getElementById('modal-detalle').style.display = 'none';
  }
});

// ═══════════════════════════════════════════
// Filtros
// ═══════════════════════════════════════════
document.getElementById('form-filtros').addEventListener('submit', (e) => {
  e.preventDefault();
  cargar(1);
});

document.getElementById('btn-limpiar').addEventListener('click', () => {
  document.getElementById('form-filtros').reset();
  cargar(1);
});

// ═══════════════════════════════════════════
// Paginación
// ═══════════════════════════════════════════
document.getElementById('paginacion').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-page]');
  if (!btn || btn.disabled) return;
  cargar(parseInt(btn.dataset.page, 10));
  document.querySelector('.table-wrap').scrollIntoView({ behavior: 'smooth', block: 'start' });
});

// ═══════════════════════════════════════════
// Inicio
// ═══════════════════════════════════════════
(async () => {
  await cargarOpciones();
  await cargar(1);
})();