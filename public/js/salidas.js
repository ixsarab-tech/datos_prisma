document.getElementById('header').innerHTML = renderTopbar('salidas.html');

// AUDITOR no puede registrar salidas
if (esAuditor()) {
  const formCards = document.querySelectorAll('.form-card');
  if (formCards[0]) formCards[0].style.display = 'none';   // solo oculta el form de crear
}

let productos = [];
let usuarios = [];
let salidas = [];
let paginaActual = 1;

// ─────────────────────────────────────────────
// Cargar productos
// ─────────────────────────────────────────────
async function cargarProductos() {
  try {
    const json = await apiFetch('/api/productos');
    productos = json.data;

    const sel = document.getElementById('sel-producto');
    const actual = sel.value;
    sel.innerHTML = '<option value="">— Selecciona —</option>' +
      productos.map(p =>
        `<option value="${p.codigo}">${p.codigo} · ${p.nombre_producto} (stock: ${p.inven_actual})</option>`
      ).join('');
    if (actual) sel.value = actual;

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
// Cargar usuarios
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
// Cargar salidas (con filtros)
// ─────────────────────────────────────────────
async function cargarSalidas(filtros = {}) {
  const params = new URLSearchParams();
  if (filtros.desde)         params.set('desde', filtros.desde);
  if (filtros.hasta)         params.set('hasta', filtros.hasta);
  if (filtros.codigo)        params.set('codigo', filtros.codigo);
  if (filtros.usuarioCodigo) params.set('usuarioCodigo', filtros.usuarioCodigo);

  const url = `/api/salidas${params.toString() ? '?' + params.toString() : ''}`;
  const json = await apiFetch(url);
  salidas = json.data;
  paginaActual = 1;
  renderSalidas();
}

// ─────────────────────────────────────────────
// Render tabla + paginación
// ─────────────────────────────────────────────
function renderSalidas() {
  const tbody = document.getElementById('tbody');
  const contP = document.getElementById('paginacion');
  const resumen = document.getElementById('resumen');

  if (salidas.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;padding:20px;color:#6b7280;">Sin salidas registradas</td></tr>';
    contP.innerHTML = '';
    resumen.innerHTML = '';
    return;
  }

  const pag = paginar(salidas, paginaActual);
  paginaActual = pag.paginaActual;

  resumen.innerHTML = `Mostrando <strong>${pag.desde}-${pag.hasta}</strong> de <strong>${pag.total}</strong> salidas · Página <strong>${pag.paginaActual}</strong> de <strong>${pag.totalPaginas}</strong>`;

  tbody.innerHTML = pag.items.map(s => `
    <tr>
      <td>${s.id}</td>
      <td><strong>${s.codigo}</strong></td>
      <td>${s.nombre_producto}</td>
      <td><span class="badge danger">−${s.cantidad_salida}</span></td>
      <td>${fmtC$(s.precio_unitario)}</td>
      <td>${new Date(s.fecha).toLocaleDateString()}</td>
      <td>${s.usuario?.nombre || s.usuarioCodigo || '—'}</td>
      <td style="white-space:nowrap;">
        ${esAdmin() ? `
          <button data-action="edit" data-id="${s.id}"
            style="width:auto;padding:4px 10px;font-size:12px;background:#667eea;margin-right:4px;">
            ✏️
          </button>
          <button data-action="delete" data-id="${s.id}"
            style="width:auto;padding:4px 10px;font-size:12px;background:#ef4444;">
            🗑️
          </button>
        ` : `<span style="color:#9ca3af;font-size:12px;">—</span>`}
      </td>
    </tr>
  `).join('');

  contP.innerHTML = renderPaginacion(pag);

  tbody.querySelectorAll('button[data-action="edit"]').forEach(b =>
    b.addEventListener('click', () => editarSalida(Number(b.dataset.id))));
  tbody.querySelectorAll('button[data-action="delete"]').forEach(b =>
    b.addEventListener('click', () => eliminarSalida(Number(b.dataset.id))));
}

// ─────────────────────────────────────────────
// Info del producto + validación stock
// ─────────────────────────────────────────────
document.getElementById('sel-producto').addEventListener('change', (e) => {
  const p = productos.find(x => x.codigo === e.target.value);
  const info  = document.getElementById('stock-info');
  const input = document.getElementById('input-cantidad');

  if (!p) {
    info.style.display = 'none';
    info.innerHTML = '';
    if (input) input.removeAttribute('max');
    validarCantidad();
    return;
  }

  info.style.display = 'block';
  info.innerHTML = `
    <strong>${p.nombre_producto}</strong><br>
    Stock disponible: <strong style="color:#10b981;font-size:16px;">${p.inven_actual}</strong> unidades
    &nbsp;·&nbsp; Precio ref: <strong>${fmtC$(p.precio_unitario)}</strong>
  `;
  document.getElementById('form-salida').precio_unitario.value = Number(p.precio_unitario).toFixed(2);

  if (input) {
    input.max = p.inven_actual;
    input.value = '';
  }
  validarCantidad();
});

function validarCantidad() {
  const sel    = document.getElementById('sel-producto');
  const input  = document.getElementById('input-cantidad');
  const errBox = document.getElementById('error-cantidad');
  const btn    = document.getElementById('btn-crear');
  if (!input || !errBox || !btn) return;

  const p = productos.find(x => x.codigo === sel.value);
  const cantidad = parseInt(input.value, 10);
  const stock = p ? p.inven_actual : 0;

  errBox.style.display = 'none';
  errBox.textContent = '';
  errBox.style.color = '#ef4444';
  input.style.borderColor = '';
  input.style.backgroundColor = '';

  if (!p) { btn.disabled = false; return; }
  if (input.value === '') { btn.disabled = false; return; }

  if (isNaN(cantidad) || cantidad <= 0) {
    errBox.style.display = 'block';
    errBox.textContent = 'La cantidad debe ser un número mayor a 0';
    input.style.borderColor = '#ef4444';
    input.style.backgroundColor = '#fef2f2';
    btn.disabled = true;
    return;
  }

  if (cantidad > stock) {
    errBox.style.display = 'block';
    errBox.textContent = `⚠️ Solo hay ${stock} unidades disponibles. Intentas sacar ${cantidad}.`;
    input.style.borderColor = '#ef4444';
    input.style.backgroundColor = '#fef2f2';
    btn.disabled = true;
    return;
  }

  btn.disabled = false;
  if (stock > 0 && cantidad === stock) {
    errBox.style.display = 'block';
    errBox.style.color = '#f59e0b';
    errBox.textContent = '⚠️ Esta es la última unidad disponible. Quedarás en 0.';
    input.style.borderColor = '#f59e0b';
  }
}

const inputCantidad = document.getElementById('input-cantidad');
if (inputCantidad) inputCantidad.addEventListener('input', validarCantidad);

// ─────────────────────────────────────────────
// Submit (crear salida)
// ─────────────────────────────────────────────
document.getElementById('form-salida').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  const fd = new FormData(form);
  const codigo = fd.get('codigo');
  const p = productos.find(x => x.codigo === codigo);
  if (!p) { toast('Selecciona un producto', 'error'); return; }

  const cantidad = parseInt(fd.get('cantidad_salida'), 10);
  if (isNaN(cantidad) || cantidad < 1) {
    toast('Cantidad inválida. Debe ser un número mayor a 0.', 'error');
    document.getElementById('input-cantidad').focus();
    return;
  }
  if (cantidad > p.inven_actual) {
    const errBox = document.getElementById('error-cantidad');
    errBox.style.display = 'block';
    errBox.style.color = '#ef4444';
    errBox.textContent = `⚠️ No se puede registrar: solo hay ${p.inven_actual} unidades de ${p.nombre_producto}.`;
    toast(`Stock insuficiente (${p.inven_actual} disponibles)`, 'error');
    document.getElementById('input-cantidad').focus();
    return;
  }

  const body = {
    codigo:          p.codigo,
    nombre_producto: p.nombre_producto,
    cantidad_salida: cantidad,
    precio_unitario: parseFloat(fd.get('precio_unitario')),
    fecha:           String(fd.get('fecha')),
  };

  const btn = document.getElementById('btn-crear');
  btn.disabled = true;
  btn.textContent = 'Guardando…';

  try {
    await apiFetch('/api/salidas', { method: 'POST', body: JSON.stringify(body) });
    toast('✅ Salida registrada');
    form.reset();
    document.getElementById('stock-info').style.display = 'none';
    document.getElementById('stock-info').innerHTML = '';
    const errBox = document.getElementById('error-cantidad');
    if (errBox) { errBox.style.display = 'none'; errBox.textContent = ''; }
    const input = document.getElementById('input-cantidad');
    if (input) { input.style.borderColor = ''; input.style.backgroundColor = ''; }
    await cargarProductos();
    await cargarSalidas();
  } catch (err) {
    const errBox = document.getElementById('error-cantidad');
    if (errBox && /stock/i.test(err.message)) {
      errBox.style.display = 'block';
      errBox.style.color = '#ef4444';
      errBox.textContent = `⚠️ ${err.message}`;
    }
    toast(err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Registrar salida';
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
    await cargarSalidas(filtros);
  } catch (err) {
    toast(err.message, 'error');
  }
});

document.getElementById('btn-limpiar').addEventListener('click', async () => {
  document.getElementById('form-filtros').reset();
  try {
    await cargarSalidas();
  } catch (err) {
    toast(err.message, 'error');
  }
});

// ─────────────────────────────────────────────
// Editar (solo ADMIN)
// ─────────────────────────────────────────────
async function editarSalida(id) {
  const s = salidas.find(x => x.id === id);
  if (!s) return;

  const prod = productos.find(x => x.codigo === s.codigo);
  const stockActual = prod ? prod.inven_actual : 0;
  const stockDisponible = stockActual + s.cantidad_salida;

  const nuevaCant = prompt(
    `Editar salida #${id} — ${s.nombre_producto}\n\nCantidad actual: ${s.cantidad_salida}\nStock actual del producto: ${stockActual}\nStock máximo permitido para esta salida: ${stockDisponible}\n\nNueva cantidad:`,
    s.cantidad_salida
  );
  if (nuevaCant === null) return;

  const cantidad = parseInt(nuevaCant, 10);
  if (isNaN(cantidad) || cantidad <= 0) {
    toast('Cantidad inválida. Debe ser mayor a 0.', 'error');
    return;
  }
  if (cantidad > stockDisponible) {
    toast(`Stock insuficiente. Máximo permitido: ${stockDisponible}`, 'error');
    return;
  }

  const nuevoPrecio = prompt(`Precio actual: ${s.precio_unitario}\n\nNuevo precio:`, s.precio_unitario);
  if (nuevoPrecio === null) return;

  const precio = parseFloat(nuevoPrecio);
  if (isNaN(precio) || precio <= 0) {
    toast('Precio inválido', 'error');
    return;
  }

  try {
    await apiFetch(`/api/salidas/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ cantidad_salida: cantidad, precio_unitario: precio }),
    });
    toast('✅ Salida actualizada');
    await cargarProductos();
    await cargarSalidas();
  } catch (err) { toast(err.message, 'error'); }
}

// ─────────────────────────────────────────────
// Eliminar (solo ADMIN)
// ─────────────────────────────────────────────
async function eliminarSalida(id) {
  const s = salidas.find(x => x.id === id);
  if (!s) return;

  if (!confirm(
    `¿Eliminar la salida #${id}?\n\nProducto: ${s.nombre_producto}\nCantidad: ${s.cantidad_salida}\n\nEl stock se incrementará en ${s.cantidad_salida} unidades.`
  )) return;

  try {
    await apiFetch(`/api/salidas/${id}`, { method: 'DELETE' });
    toast('🗑️ Salida eliminada');
    await cargarProductos();
    await cargarSalidas();
  } catch (err) { toast(err.message, 'error'); }
}

// ─────────────────────────────────────────────
// Paginación
// ─────────────────────────────────────────────
document.getElementById('paginacion').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-page]');
  if (!btn || btn.disabled) return;
  paginaActual = parseInt(btn.dataset.page, 10);
  renderSalidas();
  document.querySelector('.table-wrap').scrollIntoView({ behavior: 'smooth', block: 'start' });
});

// ─────────────────────────────────────────────
// Inicio
// ─────────────────────────────────────────────
(async () => {
  try {
    await cargarProductos();
    await cargarUsuarios();
    await cargarSalidas();
  } catch (e) {
    toast(e.message, 'error');
  }
})();