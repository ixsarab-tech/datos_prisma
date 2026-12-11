// ═════════════════════════════════════════════
// INVENTARIO — CRUD + búsqueda + paginación + roles
// ═════════════════════════════════════════════
document.getElementById('header').innerHTML = renderTopbar('inventario.html');

let productos = [];
let paginaActual = 1;

// ─────────────────────────────────────────────
// Roles: ocultar formulario de creación si no es ADMIN
// ─────────────────────────────────────────────
if (!esAdmin()) {
  const formCard = document.querySelector('.form-card');
  if (formCard) formCard.style.display = 'none';
}

// ─────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────
function badgeStock(n) {
  if (n === 0) return `<span class="badge danger">0</span>`;
  if (n < 20)  return `<span class="badge danger">${n}</span>`;
  if (n < 50)  return `<span class="badge warn">${n}</span>`;
  return `<span class="badge ok">${n}</span>`;
}

function fechaISO(d) {
  return new Date(d).toISOString().split('T')[0];
}

// ─────────────────────────────────────────────
// Render tabla + paginación
// ─────────────────────────────────────────────
function render() {
  const q = document.getElementById('buscar').value.toLowerCase().trim();
  const filtrados = q
    ? productos.filter(p =>
        p.codigo.toLowerCase().includes(q) ||
        p.nombre_producto.toLowerCase().includes(q))
    : productos;

  const tbody = document.getElementById('tbody');
  const contP = document.getElementById('paginacion');

  if (filtrados.length === 0) {
    tbody.innerHTML = '<tr><td colspan="9" style="text-align:center;padding:20px;color:#6b7280;">Sin resultados</td></tr>';
    contP.innerHTML = '';
    return;
  }

  const pag = paginar(filtrados, paginaActual);
  paginaActual = pag.paginaActual;

  tbody.innerHTML = pag.items.map(p => `
    <tr>
      <td><strong>${p.codigo}</strong></td>
      <td>${p.nombre_producto}</td>
      <td>${p.cantidad_inicial}</td>
      <td>${p.entrada_producto}</td>
      <td>${p.salida_producto}</td>
      <td>${badgeStock(p.inven_actual)}</td>
      <td>${fmtC$(p.precio_unitario)}</td>
      <td>${new Date(p.fecha).toLocaleDateString()}</td>
      <td style="white-space:nowrap;">
        ${esAdmin() ? `
          <button data-action="edit" data-codigo="${p.codigo}"
            style="width:auto;padding:4px 10px;font-size:12px;background:#667eea;margin-right:4px;">
            ✏️ Editar
          </button>
          <button data-action="delete" data-codigo="${p.codigo}"
            style="width:auto;padding:4px 10px;font-size:12px;background:#ef4444;">
            🗑️ Eliminar
          </button>
        ` : `<span style="color:#9ca3af;font-size:12px;">Solo lectura</span>`}
      </td>
    </tr>
  `).join('');

  contP.innerHTML = renderPaginacion(pag);

  // Handlers (solo se registran si los botones existen)
  tbody.querySelectorAll('button[data-action="edit"]').forEach(b =>
    b.addEventListener('click', () => abrirEditar(b.dataset.codigo)));
  tbody.querySelectorAll('button[data-action="delete"]').forEach(b =>
    b.addEventListener('click', () => eliminar(b.dataset.codigo)));
}

// ─────────────────────────────────────────────
// Cargar
// ─────────────────────────────────────────────
async function cargar() {
  try {
    const json = await apiFetch('/api/productos');
    productos = json.data;
    render();
  } catch (e) {
    toast(e.message, 'error');
  }
}

// ─────────────────────────────────────────────
// Crear (solo ADMIN — el form está oculto si no)
// ─────────────────────────────────────────────
document.getElementById('form-producto').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  const fd = new FormData(form);

  const body = {
    codigo:          String(fd.get('codigo')).trim(),
    nombre_producto: String(fd.get('nombre_producto')).trim(),
    precio_unitario: parseFloat(fd.get('precio_unitario')),
    fecha:           String(fd.get('fecha')),
  };

  if (body.codigo.length !== 10) {
    toast('El código debe tener exactamente 10 caracteres', 'error');
    return;
  }
  if (isNaN(body.precio_unitario) || body.precio_unitario <= 0) {
    toast('Precio unitario inválido', 'error');
    return;
  }
  if (!body.fecha) {
    toast('Selecciona una fecha', 'error');
    return;
  }

  const btn = document.getElementById('btn-crear');
  btn.disabled = true;
  btn.textContent = 'Guardando…';

  try {
    await apiFetch('/api/productos', { method: 'POST', body: JSON.stringify(body) });
    toast('✅ Producto creado correctamente');
    form.reset();
    paginaActual = 1;
    await cargar();
  } catch (err) {
    toast(err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Crear producto';
  }
});

// ─────────────────────────────────────────────
// Editar (solo ADMIN)
// ─────────────────────────────────────────────
function abrirEditar(codigo) {
  if (!esAdmin()) return;
  const p = productos.find(x => x.codigo === codigo);
  if (!p) return;
  const modal = document.getElementById('modal-editar');
  const form  = document.getElementById('form-editar');
  form.codigo.value = p.codigo;
  form.nombre_producto.value = p.nombre_producto;
  form.precio_unitario.value = Number(p.precio_unitario).toFixed(2);
  form.fecha.value = fechaISO(p.fecha);
  modal.style.display = 'flex';
}

function cerrarModal() {
  document.getElementById('modal-editar').style.display = 'none';
}

document.getElementById('btn-cancelar').addEventListener('click', cerrarModal);

document.getElementById('form-editar').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  const fd = new FormData(form);
  const codigo = fd.get('codigo');

  const body = {
    nombre_producto: String(fd.get('nombre_producto')).trim(),
    precio_unitario: parseFloat(fd.get('precio_unitario')),
    fecha:           String(fd.get('fecha')),
  };

  try {
    await apiFetch(`/api/productos/${codigo}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
    toast('✅ Producto actualizado');
    cerrarModal();
    await cargar();
  } catch (err) {
    toast(err.message, 'error');
  }
});

// ─────────────────────────────────────────────
// Eliminar (solo ADMIN)
// ─────────────────────────────────────────────
async function eliminar(codigo) {
  if (!esAdmin()) return;
  const p = productos.find(x => x.codigo === codigo);
  if (!p) return;

  const ok = confirm(
    `¿Eliminar el producto "${p.nombre_producto}" (${p.codigo})?\n\n` +
    `Nota: solo se puede eliminar si no tiene entradas ni salidas registradas.`
  );
  if (!ok) return;

  try {
    await apiFetch(`/api/productos/${codigo}`, { method: 'DELETE' });
    toast('🗑️ Producto eliminado');
    await cargar();
  } catch (err) {
    toast(err.message, 'error');
  }
}

// ─────────────────────────────────────────────
// Buscador
// ─────────────────────────────────────────────
document.getElementById('buscar').addEventListener('input', () => {
  paginaActual = 1;
  render();
});

// ─────────────────────────────────────────────
// Paginación
// ─────────────────────────────────────────────
document.getElementById('paginacion').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-page]');
  if (!btn || btn.disabled) return;
  paginaActual = parseInt(btn.dataset.page, 10);
  render();
  document.querySelector('.table-wrap').scrollIntoView({ behavior: 'smooth', block: 'start' });
});

// ─────────────────────────────────────────────
// Inicio
// ─────────────────────────────────────────────
cargar();