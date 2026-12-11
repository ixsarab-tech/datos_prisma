document.getElementById('header').innerHTML = renderTopbar('reportes.html');

// Estado por pestaña
const state = {
  inv:  { datos: [], pagina: 1 },
  ent:  { datos: [], pagina: 1 },
  sal:  { datos: [], pagina: 1 },
  bajo: { datos: [], pagina: 1 },
};

// ═══════════════════════════════════════════
// Tabs
// ═══════════════════════════════════════════
document.querySelectorAll('.tabs button').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tabs button').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    ['inv', 'mov', 'bajo'].forEach(t => {
      document.getElementById(`tab-${t}`).style.display =
        t === btn.dataset.tab ? 'block' : 'none';
    });
    if (btn.dataset.tab === 'inv')  cargarInventario();
    if (btn.dataset.tab === 'bajo') cargarBajoStock();
  });
});

// ═══════════════════════════════════════════
// TAB 1: INVENTARIO
// ═══════════════════════════════════════════
async function cargarInventario() {
  try {
    const json = await apiFetch('/api/reportes/inventario');
    state.inv.datos = json.data;
    state.inv.pagina = 1;
    renderInventario();
  } catch (e) {
    document.getElementById('inv-result').innerHTML =
      `<div class="error show">${e.message}</div>`;
  }
}

function renderInventario() {
  const rows  = state.inv.datos;
  const el    = document.getElementById('inv-result');
  const kpis  = document.getElementById('inv-kpis');
  const contP = document.getElementById('pag-inv');

  if (rows.length === 0) {
    el.innerHTML = '<p style="padding:20px;text-align:center;color:#6b7280;">Sin productos</p>';
    kpis.innerHTML = '';
    contP.innerHTML = '';
    return;
  }

  const totalUnidades = rows.reduce((s, p) => s + p.inven_actual, 0);
  const totalValor    = rows.reduce((s, p) => s + p.inven_actual * Number(p.precio_unitario), 0);

  kpis.innerHTML = `
    <div class="card"><div class="label">Total productos</div><div class="value">${rows.length}</div></div>
    <div class="card"><div class="label">Unidades en stock</div><div class="value">${totalUnidades.toLocaleString()}</div></div>
    <div class="card"><div class="label">Valor del inventario</div>
      <div class="value">${fmtC$(totalValor)}</div>
    </div>
  `;

  const pag = paginar(rows, state.inv.pagina);
  state.inv.pagina = pag.paginaActual;

  el.innerHTML = `
    <div class="table-wrap">
      <table>
        <thead><tr>
          <th>Código</th><th>Nombre</th><th>Inicial</th><th>Entradas</th>
          <th>Salidas</th><th>Stock</th><th>Valor</th>
        </tr></thead>
        <tbody>
          ${pag.items.map(p => `
            <tr>
              <td><strong>${p.codigo}</strong></td>
              <td>${p.nombre_producto}</td>
              <td>${p.cantidad_inicial}</td>
              <td>${p.entrada_producto}</td>
              <td>${p.salida_producto}</td>
              <td>${p.inven_actual}</td>
              <td>${fmtC$(p.inven_actual * Number(p.precio_unitario))}</td>
            </tr>`).join('')}
        </tbody>
      </table>
    </div>`;

  contP.innerHTML = renderPaginacion(pag);
}

document.getElementById('pag-inv').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-page]');
  if (!btn || btn.disabled) return;
  state.inv.pagina = parseInt(btn.dataset.page, 10);
  renderInventario();
  document.getElementById('tab-inv').scrollIntoView({ behavior: 'smooth' });
});

// ═══════════════════════════════════════════
// TAB 2: MOVIMIENTOS
// ═══════════════════════════════════════════
document.getElementById('form-mov').addEventListener('submit', async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const desde = fd.get('desde');
  const hasta = fd.get('hasta');

  try {
    const json = await apiFetch(`/api/reportes/movimientos?desde=${desde}&hasta=${hasta}`);
    state.ent.datos = json.data.entradas;
    state.sal.datos = json.data.salidas;
    state.ent.pagina = 1;
    state.sal.pagina = 1;
    renderMovimientos();
  } catch (err) {
    document.getElementById('mov-entradas').innerHTML =
      `<div class="error show">${err.message}</div>`;
  }
});

function renderMovimientos() {
  renderTablaEntradas();
  renderTablaSalidas();
}

function renderTablaEntradas() {
  const rows = state.ent.datos;
  const el = document.getElementById('mov-entradas');
  document.getElementById('mov-titulo-ent').textContent = `📥 Entradas (${rows.length})`;

  if (rows.length === 0) {
    el.innerHTML = '<p style="color:#6b7280;padding:12px;">Sin registros.</p>';
    document.getElementById('pag-ent').innerHTML = '';
    return;
  }

  const pag = paginar(rows, state.ent.pagina);
  state.ent.pagina = pag.paginaActual;

  el.innerHTML = `
    <div class="table-wrap"><table>
      <thead><tr><th>#</th><th>Código</th><th>Producto</th><th>Cantidad</th><th>Precio</th><th>Fecha</th></tr></thead>
      <tbody>${pag.items.map(x => `
        <tr>
          <td>${x.id}</td><td><strong>${x.codigo}</strong></td>
          <td>${x.nombre_producto}</td>
          <td><span class="badge ok">+${x.cantidad_entrada}</span></td>
          <td>${fmtC$(x.precio_unitario)}</td>
          <td>${new Date(x.fecha).toLocaleDateString()}</td>
        </tr>`).join('')}
      </tbody></table></div>`;

  document.getElementById('pag-ent').innerHTML = renderPaginacion(pag);
}

function renderTablaSalidas() {
  const rows = state.sal.datos;
  const el = document.getElementById('mov-salidas');
  document.getElementById('mov-titulo-sal').textContent = `📤 Salidas (${rows.length})`;

  if (rows.length === 0) {
    el.innerHTML = '<p style="color:#6b7280;padding:12px;">Sin registros.</p>';
    document.getElementById('pag-sal').innerHTML = '';
    return;
  }

  const pag = paginar(rows, state.sal.pagina);
  state.sal.pagina = pag.paginaActual;

  el.innerHTML = `
    <div class="table-wrap"><table>
      <thead><tr><th>#</th><th>Código</th><th>Producto</th><th>Cantidad</th><th>Precio</th><th>Fecha</th></tr></thead>
      <tbody>${pag.items.map(x => `
        <tr>
          <td>${x.id}</td><td><strong>${x.codigo}</strong></td>
          <td>${x.nombre_producto}</td>
          <td><span class="badge danger">−${x.cantidad_salida}</span></td>
          <td>${fmtC$(x.precio_unitario)}</td>
          <td>${new Date(x.fecha).toLocaleDateString()}</td>
        </tr>`).join('')}
      </tbody></table></div>`;

  document.getElementById('pag-sal').innerHTML = renderPaginacion(pag);
}

document.getElementById('pag-ent').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-page]');
  if (!btn || btn.disabled) return;
  state.ent.pagina = parseInt(btn.dataset.page, 10);
  renderTablaEntradas();
  document.getElementById('mov-titulo-ent').scrollIntoView({ behavior: 'smooth' });
});

document.getElementById('pag-sal').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-page]');
  if (!btn || btn.disabled) return;
  state.sal.pagina = parseInt(btn.dataset.page, 10);
  renderTablaSalidas();
  document.getElementById('mov-titulo-sal').scrollIntoView({ behavior: 'smooth' });
});

// ═══════════════════════════════════════════
// TAB 3: BAJO STOCK
// ═══════════════════════════════════════════
async function cargarBajoStock() {
  const el = document.getElementById('bajo-result');
  el.innerHTML = 'Cargando…';
  const umbral = document.getElementById('umbral').value || 20;

  try {
    const json = await apiFetch(`/api/reportes/bajo-stock?umbral=${umbral}`);
    state.bajo.datos = json.data;
    state.bajo.pagina = 1;
    renderBajoStock();
  } catch (e) {
    el.innerHTML = `<div class="error show">${e.message}</div>`;
  }
}

function renderBajoStock() {
  const rows = state.bajo.datos;
  const el = document.getElementById('bajo-result');
  const contP = document.getElementById('pag-bajo');

  if (rows.length === 0) {
    el.innerHTML = '<p style="padding:20px;text-align:center;color:#10b981;font-weight:600;">✅ Ningún producto por debajo del umbral</p>';
    contP.innerHTML = '';
    return;
  }

  const pag = paginar(rows, state.bajo.pagina);
  state.bajo.pagina = pag.paginaActual;

  el.innerHTML = `
    <div class="table-wrap"><table>
      <thead><tr><th>Código</th><th>Producto</th><th>Stock actual</th><th>Estado</th></tr></thead>
      <tbody>${pag.items.map(p => `
        <tr>
          <td><strong>${p.codigo}</strong></td>
          <td>${p.nombre_producto}</td>
          <td>${p.inven_actual}</td>
          <td>${p.inven_actual === 0
            ? '<span class="badge danger">AGOTADO</span>'
            : '<span class="badge warn">BAJO</span>'}</td>
        </tr>`).join('')}
      </tbody></table></div>`;

  contP.innerHTML = renderPaginacion(pag);
}

document.getElementById('btn-bajo').addEventListener('click', (e) => {
  e.preventDefault();
  cargarBajoStock();
});

document.getElementById('pag-bajo').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-page]');
  if (!btn || btn.disabled) return;
  state.bajo.pagina = parseInt(btn.dataset.page, 10);
  renderBajoStock();
  document.getElementById('tab-bajo').scrollIntoView({ behavior: 'smooth' });
});

// ═══════════════════════════════════════════
// Descarga de CSV
// ═══════════════════════════════════════════
function separadorCSV() {
  const lang = (navigator.language || 'es-NI').toLowerCase();
  const usarPuntoYComa = lang.startsWith('es') ||
                         lang.startsWith('fr') ||
                         lang.startsWith('de') ||
                         lang.startsWith('it') ||
                         lang.startsWith('pt');
  return usarPuntoYComa ? ';' : ',';
}

async function descargarCSV(url, filename) {
  try {
    const sep = separadorCSV();
    const urlFinal = `${url}${url.includes('?') ? '&' : '?'}sep=${encodeURIComponent(sep)}`;

    const res = await fetch(urlFinal, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
    });

    if (res.status === 401) {
      localStorage.clear();
      window.location.href = '/index.html';
      return;
    }

    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      throw new Error(json.error || `Error ${res.status}`);
    }

    const blob = await res.blob();
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(link.href);

    toast(`✅ CSV descargado (separador "${sep}")`);
  } catch (err) {
    toast(err.message || 'Error al descargar', 'error');
  }
}

function hoyISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

document.getElementById('btn-csv-inv').addEventListener('click', () => {
  descargarCSV('/api/reportes/inventario.csv', `inventario_${hoyISO()}.csv`);
});

document.getElementById('btn-csv-mov').addEventListener('click', () => {
  const form = document.getElementById('form-mov');
  const fd = new FormData(form);
  const desde = fd.get('desde');
  const hasta = fd.get('hasta');
  if (!desde || !hasta) {
    toast('Selecciona un rango de fechas primero', 'error');
    return;
  }
  descargarCSV(
    `/api/reportes/movimientos.csv?desde=${desde}&hasta=${hasta}`,
    `movimientos_${desde}_a_${hasta}.csv`
  );
});

document.getElementById('btn-csv-bajo').addEventListener('click', () => {
  const umbral = document.getElementById('umbral').value || 20;
  descargarCSV(
    `/api/reportes/bajo-stock.csv?umbral=${umbral}`,
    `bajo_stock_umbral_${umbral}_${hoyISO()}.csv`
  );
});

// ═══════════════════════════════════════════
// Descarga de XLSX (Excel nativo)
// ═══════════════════════════════════════════
async function descargarXLSX(url, filename) {
  try {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
    });

    if (res.status === 401) {
      localStorage.clear();
      window.location.href = '/index.html';
      return;
    }

    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      throw new Error(json.error || `Error ${res.status}`);
    }

    const blob = await res.blob();
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(link.href);

    toast('✅ Excel descargado');
  } catch (err) {
    toast(err.message || 'Error al descargar', 'error');
  }
}

document.getElementById('btn-xlsx-inv').addEventListener('click', () => {
  descargarXLSX('/api/reportes/inventario.xlsx', `inventario_${hoyISO()}.xlsx`);
});

document.getElementById('btn-xlsx-mov').addEventListener('click', () => {
  const form = document.getElementById('form-mov');
  const fd = new FormData(form);
  const desde = fd.get('desde');
  const hasta = fd.get('hasta');
  if (!desde || !hasta) {
    toast('Selecciona un rango de fechas primero', 'error');
    return;
  }
  descargarXLSX(
    `/api/reportes/movimientos.xlsx?desde=${desde}&hasta=${hasta}`,
    `movimientos_${desde}_a_${hasta}.xlsx`
  );
});

document.getElementById('btn-xlsx-bajo').addEventListener('click', () => {
  const umbral = document.getElementById('umbral').value || 20;
  descargarXLSX(
    `/api/reportes/bajo-stock.xlsx?umbral=${umbral}`,
    `bajo_stock_umbral_${umbral}_${hoyISO()}.xlsx`
  );
});

// ═══════════════════════════════════════════
// Inicio
// ═══════════════════════════════════════════
cargarInventario();