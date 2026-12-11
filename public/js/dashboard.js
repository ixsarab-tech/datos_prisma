// ═════════════════════════════════════════════
// DASHBOARD — gráficos + KPIs + últimos movimientos
// ═════════════════════════════════════════════
console.log('[DASHBOARD] Inicio');

if (typeof Chart === 'undefined') {
  console.error('[DASHBOARD] Chart.js NO está cargado');
} else {
  console.log('[DASHBOARD] Chart.js versión:', Chart.version);
}

document.getElementById('header').innerHTML = renderTopbar('dashboard.html');

const COLOR = {
  primary: '#667eea',
  success: '#10b981',
  danger:  '#ef4444',
  warn:    '#f59e0b',
};

const fmtMoneda = (n) =>
  'C$ ' + Number(n || 0).toLocaleString('es-NI', { maximumFractionDigits: 0 });

function themeChart() {
  const dark = document.documentElement.getAttribute('data-theme') === 'dark';
  return {
    text: dark ? '#e2e8f0' : '#374151',
    grid: dark ? 'rgba(148, 163, 184, 0.15)' : 'rgba(0, 0, 0, 0.06)',
    border: dark ? '#0f172a' : '#ffffff',
  };
}

let chartMeses  = null;
let chartTop    = null;
let chartEstado = null;
let dashboardData = null;

function destroyCharts() {
  if (chartMeses)  { chartMeses.destroy();  chartMeses = null; }
  if (chartTop)    { chartTop.destroy();    chartTop = null; }
  if (chartEstado) { chartEstado.destroy(); chartEstado = null; }
}

function renderKpis(k) {
  document.getElementById('kpis').innerHTML = `
    <div class="card"><div class="label">Total productos</div><div class="value">${k.totalProductos}</div></div>
    <div class="card"><div class="label">Unidades en stock</div><div class="value">${k.totalUnidades.toLocaleString()}</div></div>
    <div class="card"><div class="label">Valor del inventario</div><div class="value" style="font-size:22px;">${fmtMoneda(k.valorInventario)}</div></div>
    <div class="card"><div class="label">Bajo stock / Agotados</div><div class="value" style="font-size:22px;">
      <span style="color:${COLOR.warn};">${k.productosBajoStock}</span> /
      <span style="color:${COLOR.danger};">${k.productosAgotados}</span>
    </div></div>
  `;
}

function renderCharts() {
  if (!dashboardData) return;
  destroyCharts();

  const { meses, topProductos, distribucion } = dashboardData;
  const c = themeChart();

  const ctxMeses = document.getElementById('chart-meses');
  if (ctxMeses) {
    chartMeses = new Chart(ctxMeses, {
      type: 'bar',
      data: {
        labels: meses.map(m => m.label),
        datasets: [
          { label: 'Entradas', data: meses.map(m => m.entradas), backgroundColor: COLOR.success, borderRadius: 4 },
          { label: 'Salidas',  data: meses.map(m => m.salidas),  backgroundColor: COLOR.danger,  borderRadius: 4 },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: 'bottom', labels: { color: c.text } } },
        scales: {
          x: { ticks: { color: c.text }, grid: { color: c.grid } },
          y: { beginAtZero: true, ticks: { color: c.text, precision: 0 }, grid: { color: c.grid } },
        },
      },
    });
  }

  const ctxTop = document.getElementById('chart-top');
  if (ctxTop) {
    chartTop = new Chart(ctxTop, {
      type: 'doughnut',
      data: {
        labels: topProductos.map(p => p.nombre),
        datasets: [{
          data: topProductos.map(p => Number(p.valor.toFixed(2))),
          backgroundColor: [COLOR.primary, '#8b5cf6', '#ec4899', '#06b6d4', '#f59e0b'],
          borderWidth: 2,
          borderColor: c.border,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom', labels: { color: c.text, font: { size: 11 }, boxWidth: 12 } },
          tooltip: { callbacks: { label: (ctx) => ` ${ctx.label}: ${fmtMoneda(ctx.parsed)}` } },
        },
      },
    });
  }

  const ctxEstado = document.getElementById('chart-estado');
  if (ctxEstado) {
    chartEstado = new Chart(ctxEstado, {
      type: 'pie',
      data: {
        labels: ['OK (≥50)', 'Bajo (1-49)', 'Agotado (0)'],
        datasets: [{
          data: [distribucion.ok, distribucion.bajo, distribucion.agotado],
          backgroundColor: [COLOR.success, COLOR.warn, COLOR.danger],
          borderWidth: 2,
          borderColor: c.border,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: 'bottom', labels: { color: c.text } } },
      },
    });
  }
}

function renderUltimos(ultimos) {
  const el = document.getElementById('recent-list');
  if (!ultimos || ultimos.length === 0) {
    el.innerHTML = '<p style="color:var(--text-secondary);padding:12px;">Sin movimientos registrados.</p>';
    return;
  }
  el.innerHTML = `
    <div style="display:flex;flex-direction:column;gap:8px;font-size:13px;">
      ${ultimos.map(m => `
        <div style="display:flex;justify-content:space-between;align-items:center;
                    padding:8px 10px;background:var(--bg-tertiary);border-radius:6px;
                    border-left:3px solid ${m.tipo === 'entrada' ? COLOR.success : COLOR.danger};">
          <div>
            <strong>${m.tipo === 'entrada' ? '📥' : '📤'} ${m.producto}</strong>
            <div style="color:var(--text-secondary);font-size:11px;">
              ${m.codigo} · ${new Date(m.fecha).toLocaleDateString()}
            </div>
          </div>
          <span style="color:${m.tipo === 'entrada' ? COLOR.success : COLOR.danger};font-weight:600;">
            ${m.tipo === 'entrada' ? '+' : '−'}${m.cantidad}
          </span>
        </div>
      `).join('')}
    </div>`;
}

// Re-render de gráficos al cambiar tema
document.addEventListener('themeChanged', () => {
  if (dashboardData) renderCharts();
});

// Carga inicial
(async () => {
  try {
    const json = await apiFetch('/api/reportes/dashboard');
    dashboardData = json.data;
    renderKpis(dashboardData.kpis);
    renderCharts();
    renderUltimos(dashboardData.ultimos);
  } catch (e) {
    console.error('[DASHBOARD] Error:', e);
    toast(e.message, 'error');
  }
})();