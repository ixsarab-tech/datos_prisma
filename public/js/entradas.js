document.getElementById('header').innerHTML = renderTopbar('entradas.html');

// AUDITOR no puede registrar entradas
if (esAuditor()) {
  const formCards = document.querySelectorAll('.form-card');
  if (formCards[0]) formCards[0].style.display = 'none';   // solo oculta el form de crear
}

let productos = [];
let usuarios = [];
let entradas = [];
let paginaActual = 1;

// ─────────────────────────────────────────────
// Cargar productos (dropdown crear + filtro)
// ─────────────────────────────────────────────
async function cargarProductos() {
  try {
    const json = await apiFetch('/api/productos');
    productos = json.data;

    // Dropdown crear
    const sel = document.getElementById('sel-producto');
    const actual = sel.value;
    sel.innerHTML = '<option value="">— Selecciona —</option>' +
      productos.map(p =>
        `<option value="${p.codigo}">${p.codigo} · ${p.nombre_producto} (stock: ${p.inven_actual})</option>`
      ).join('');
    if (actual) sel.value = actual;

    // Dropdown filtro
    const fprod = document.getElementById('filtro-producto');
    const actFiltro = fprod.value;
    fprod.innerHTML = '<option value="">Todos</option>' +
      productos.map(p =>
        `<option value="${p.codigo}">${p.codigo} · ${p.nombre_producto}</option>`
      ).join('');
    if (actFiltro) fprod.value = actFiltro;
  } catch (e) {
    toast(e.message, 'error');
  }
}

// ─────────────────────────────────────────────
// Cargar usuarios (dropdown filtro)
// ─────────────────────────────────────────────
async function cargarUsuarios() {
  try {
    const json = await apiFetch('/api/usuarios/lista');
    usuarios = json.data;

    const fusu = document.getElementById('filtro-usuario');
    const act = fusu.value;
    fusu.innerHTML = '<option value="">Todos</option>' +
      usuarios.map(u =>
        `<option value="${u.codigo_usuario}">${u.codigo_usuario} · ${u.nombre}</option>`
      ).join('');
    if (act) fusu.value = act;
  } catch (e) {
    console.warn('No se pudo cargar usuarios para filtro:', e);
  }
}

// ─────────────────────────────────────────────
// Cargar entradas (con filtros opcionales)
// ─────────────────────────────────────────────
async function cargarEntradas(filtros = {}) {
  const params = new URLSearchParams();
  if (filtros.desde)         params.set('desde', filtros.desde);
  if (filtros.hasta)         params.set('hasta', filtros.hasta);
  if (filtros.codigo)        params.set('codigo', filtros.codigo);
  if (filtros.usuarioCodigo) params.set('usuarioCodigo', filtros.usuarioCodigo);

  const url = `/api/entradas${params.toString() ? '?' + params.toString() : ''}`;
  const json = await apiFetch(url);
  entradas = json.data;
  paginaActual = 1;
  renderEntradas();
}

// ─────────────────────────────────────────────
// Render tabla + paginación
// ─────────────────────────────────────────────
function renderEntradas() {
  const tbody = document.getElementById('tbody');
  const contP = document.getElementById('paginacion');
  const resumen = document.getElementById('resumen');

  if (entradas.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;padding:20px;color:#6b7280;">Sin entradas registradas</td></tr>';
    contP.innerHTML = '';
    resumen.innerHTML = '';
    return;
  }

  const pag = paginar(entradas, paginaActual);
  paginaActual = pag.paginaActual;

  resumen.innerHTML = `Mostrando <strong>${pag.desde}-${pag.hasta}</strong> de <strong>${pag.total}</strong> entradas · Página <strong>${pag.paginaActual}</strong> de <strong>${pag.totalPaginas}</strong>`;

  tbody.innerHTML = pag.items.map(e => `
    <tr>
      <td>${e.id}</td>
      <td><strong>${e.codigo}</strong></td>
      <td>${e.nombre_producto}</td>
      <td><span class="badge ok">+${e.cantidad_entrada}</span></td>
      <td>${fmtC$(e.precio_unitario)}</td>
      <td>${new Date(e.fecha).toLocaleDateString()}</td>
      <td>${e.usuario?.nombre || e.usuarioCodigo || '—'}</td>
      <td style="white-space:nowrap;">
        ${esAdmin() ? `
          <button data-action="edit" data-id="${e.id}"
            style="width:auto;padding:4px 10px;font-size:12px;background:#667eea;margin-right:4px;">
            ✏️
          </button>
          <button data-action="delete" data-id="${e.id}"
            style="width:auto;padding:4px 10px;font-size:12px;background:#ef4444;">
            🗑️
          </button>
        ` : `<span style="color:#9ca3af;font-size:12px;">—</span>`}
      </td>
    </tr>
  `).join('');

  contP.innerHTML = renderPaginacion(pag);

  tbody.querySelectorAll('button[data-action="edit"]').forEach(b =>
    b.addEventListener('click', () => editarEntrada(Number(b.dataset.id))));
  tbody.querySelectorAll('button[data-action="delete"]').forEach(b =>
    b.addEventListener('click', () => eliminarEntrada(Number(b.dataset.id))));
}

// ─────────────────────────────────────────────
// Info del producto al seleccionar
// ─────────────────────────────────────────────
document.getElementById('sel-producto').addEventListener('change', (e) => {
  const p = productos.find(x => x.codigo === e.target.value);
  const info = document.getElementById('stock-info');
  if (!p) { info.textContent = ''; return; }
  info.textContent = `Producto: ${p.nombre_producto} · Stock actual: ${p.inven_actual} · Precio ref: ${fmtC$(p.precio_unitario)}`;
  document.getElementById('form-entrada').precio_unitario.value = Number(p.precio_unitario).toFixed(2);
});

// ─────────────────────────────────────────────
// Submit (crear)
// ─────────────────────────────────────────────
document.getElementById('form-entrada').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  const fd = new FormData(form);
  const codigo = fd.get('codigo');
  const p = productos.find(x => x.codigo === codigo);
  if (!p) { toast('Selecciona un producto', 'error'); return; }

  const cantidad = parseInt(fd.get('cantidad_entrada'), 10);
  if (isNaN(cantidad) || cantidad < 1) {
    toast('Cantidad inválida', 'error');
    return;
  }

  const body = {
    codigo:           p.codigo,
    nombre_producto:  p.nombre_producto,
    cantidad_entrada: cantidad,
    precio_unitario:  parseFloat(fd.get('precio_unitario')),
    fecha:            String(fd.get('fecha')),
  };

  const btn = document.getElementById('btn-crear');
  btn.disabled = true;
  btn.textContent = 'Guardando…';

  try {
    await apiFetch('/api/entradas', { method: 'POST', body: JSON.stringify(body) });
    toast('✅ Entrada registrada');
    form.reset();
    document.getElementById('stock-info').textContent = '';
    await cargarProductos();
    await cargarEntradas();
  } catch (err) {
    toast(err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Registrar entrada';
  }
});

// ─────────────────────────────────────────────
// Filtros
// ─────────────────────────────────────────────
document.getElementById('form-filtros').addEventListener('submit', async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const filtros = {
    desde:         fd.get('desde') || undefined,
    hasta:         fd.get('hasta') || undefined,
    codigo:        fd.get('codigo') || undefined,
    usuarioCodigo: fd.get('usuarioCodigo') || undefined,
  };
  try {
    await cargarEntradas(filtros);
  } catch (err) {
    toast(err.message, 'error');
  }
});

document.getElementById('btn-limpiar').addEventListener('click', async () => {
  document.getElementById('form-filtros').reset();
  try {
    await cargarEntradas();
  } catch (err) {
    toast(err.message, 'error');
  }
});

// ─────────────────────────────────────────────
// Editar (solo ADMIN)
// ─────────────────────────────────────────────
async function editarEntrada(id) {
  const e = entradas.find(x => x.id === id);
  if (!e) return;

  const nuevaCant = prompt(
    `Editar entrada #${id} — ${e.nombre_producto}\n\nCantidad actual: ${e.cantidad_entrada}\n\nNueva cantidad:`,
    e.cantidad_entrada
  );
  if (nuevaCant === null) return;
  const cantidad = parseInt(nuevaCant, 10);
  if (isNaN(cantidad) || cantidad <= 0) {
    toast('Cantidad inválida', 'error');
    return;
  }

  const nuevoPrecio = prompt(`Precio actual: ${e.precio_unitario}\n\nNuevo precio:`, e.precio_unitario);
  if (nuevoPrecio === null) return;
  const precio = parseFloat(nuevoPrecio);
  if (isNaN(precio) || precio <= 0) {
    toast('Precio inválido', 'error');
    return;
  }

  try {
    await apiFetch(`/api/entradas/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ cantidad_entrada: cantidad, precio_unitario: precio }),
    });
    toast('✅ Entrada actualizada');
    await cargarProductos();
    await cargarEntradas();
  } catch (err) { toast(err.message, 'error'); }
}

// ─────────────────────────────────────────────
// Eliminar (solo ADMIN)
// ─────────────────────────────────────────────
async function eliminarEntrada(id) {
  const e = entradas.find(x => x.id === id);
  if (!e) return;

  if (!confirm(
    `¿Eliminar la entrada #${id}?\n\nProducto: ${e.nombre_producto}\nCantidad: ${e.cantidad_entrada}\n\nEl stock se reducirá en ${e.cantidad_entrada} unidades.`
  )) return;

  try {
    await apiFetch(`/api/entradas/${id}`, { method: 'DELETE' });
    toast('🗑️ Entrada eliminada');
    await cargarProductos();
    await cargarEntradas();
  } catch (err) { toast(err.message, 'error'); }
}

// ─────────────────────────────────────────────
// Paginación
// ─────────────────────────────────────────────
document.getElementById('paginacion').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-page]');
  if (!btn || btn.disabled) return;
  paginaActual = parseInt(btn.dataset.page, 10);
  renderEntradas();
  document.querySelector('.table-wrap').scrollIntoView({ behavior: 'smooth', block: 'start' });
});

// ─────────────────────────────────────────────
// Inicio
// ─────────────────────────────────────────────
(async () => {
  try {
    await cargarProductos();
    await cargarUsuarios();
    await cargarEntradas();
  } catch (e) {
    toast(e.message, 'error');
  }
})();