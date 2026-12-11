// ═════════════════════════════════════════════
// TEMA
// ═════════════════════════════════════════════
function currentTheme() {
  return document.documentElement.getAttribute('data-theme') || 'light';
}
function isDark() {
  return currentTheme() === 'dark';
}
function toggleTheme() {
  const next = isDark() ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('theme', next);
  updateThemeButton();
  document.dispatchEvent(new CustomEvent('themeChanged', { detail: { theme: next } }));
}
function updateThemeButton() {
  const btn = document.getElementById('btn-theme');
  if (!btn) return;
  btn.textContent = isDark() ? '☀️' : '🌙';
  btn.title = isDark() ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';
}

// ═════════════════════════════════════════════
// AUTENTICACIÓN
// ═════════════════════════════════════════════
(function () {
  const token = localStorage.getItem('token');
  if (!token) {
    window.location.href = '/index.html';
    return;
  }
  window.apiToken = token;
  window.usuarioActual = JSON.parse(localStorage.getItem('usuario') || '{}');
})();

// ═════════════════════════════════════════════
// REFRESH TOKEN (con coalescing para evitar loops)
// ═════════════════════════════════════════════
let refreshPromise = null;

async function tryRefreshToken() {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const refreshToken = localStorage.getItem('refreshToken');
      if (!refreshToken) return false;

      const res = await fetch('/api/auth/refresh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });

      if (!res.ok) return false;

      const json = await res.json();
      if (!json.data?.accessToken) return false;

      localStorage.setItem('token', json.data.accessToken);
      if (json.data.refreshToken) {
        localStorage.setItem('refreshToken', json.data.refreshToken);
      }
      return true;
    } catch {
      return false;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

// ═════════════════════════════════════════════
// FETCH con auto-refresh
// ═════════════════════════════════════════════
async function apiFetch(url, options = {}) {
  const buildRequest = () =>
    fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${localStorage.getItem('token')}`,
        ...(options.headers || {}),
      },
    });

  let res = await buildRequest();

  // Si es 401 y hay refresh token → intentar renovar
  if (res.status === 401) {
    const isAuthEndpoint = url.includes('/auth/login') || url.includes('/auth/refresh');
    if (!isAuthEndpoint) {
      const refreshed = await tryRefreshToken();
      if (refreshed) {
        res = await buildRequest();
      }
    }
  }

  // Si sigue siendo 401 → logout forzado
  if (res.status === 401) {
    localStorage.clear();
    window.location.href = '/index.html';
    return;
  }

  let json;
  try { json = await res.json(); }
  catch { json = {}; }

  if (!res.ok) {
    let msg = json.error || `Error ${res.status}`;
    if (Array.isArray(json.details) && json.details.length > 0) {
      msg = json.details.map(d => `${d.campo}: ${d.mensaje}`).join(' | ');
    }
    console.error('[API]', url, res.status, json);
    throw new Error(msg);
  }
  return json;
}

// ═════════════════════════════════════════════
// LOGOUT (revoca refresh token en el backend)
// ═════════════════════════════════════════════
async function logout() {
  try {
    const refreshToken = localStorage.getItem('refreshToken');
    if (refreshToken) {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      }).catch(() => {});
    }
  } finally {
    localStorage.clear();
    window.location.href = '/index.html';
  }
}

// ═════════════════════════════════════════════
// ROLES
// ═════════════════════════════════════════════
function getRolActual() {
  const u = JSON.parse(localStorage.getItem('usuario') || '{}');
  return u.rol || null;
}
function esAdmin()    { return getRolActual() === 'ADMIN'; }
function esVendedor() { return getRolActual() === 'VENDEDOR'; }
function esAuditor()  { return getRolActual() === 'AUDITOR'; }

// ═════════════════════════════════════════════
// MONEDA
// ═════════════════════════════════════════════
const fmtC$ = (n) => {
  const num = Number(n) || 0;
  return 'C$ ' + num.toLocaleString('es-NI', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

// ═════════════════════════════════════════════
// PAGINACIÓN
// ═════════════════════════════════════════════
const POR_PAGINA = 12;

function paginar(items, pagina, porPagina = POR_PAGINA) {
  const totalPaginas = Math.max(1, Math.ceil(items.length / porPagina));
  const p = Math.min(Math.max(1, parseInt(pagina, 10) || 1), totalPaginas);
  const inicio = (p - 1) * porPagina;
  return {
    items: items.slice(inicio, inicio + porPagina),
    total: items.length,
    totalPaginas,
    paginaActual: p,
    desde: items.length === 0 ? 0 : inicio + 1,
    hasta: Math.min(inicio + porPagina, items.length),
  };
}

function renderPaginacion(pag) {
  if (pag.total === 0) return '';

  const btnNum = (n, activo) => `
    <button data-page="${n}"
      style="width:auto;min-width:36px;padding:6px 10px;font-size:13px;
      ${activo ? 'background:#667eea;color:white;' : 'background:var(--bg-tertiary);color:var(--text-primary);'}">
      ${n}
    </button>`;

  const btnNav = (target, label, disabled) => `
    <button data-page="${target}" ${disabled ? 'disabled' : ''}
      style="width:auto;padding:6px 12px;font-size:13px;background:var(--bg-tertiary);color:var(--text-primary);${disabled ? 'opacity:.5;cursor:not-allowed;' : ''}">
      ${label}
    </button>`;

  const start = Math.max(1, pag.paginaActual - 2);
  const end   = Math.min(pag.totalPaginas, start + 4);
  const numeros = [];
  for (let i = start; i <= end; i++) numeros.push(i);

  return `
    <div class="paginacion">
      <span class="paginacion-info">
        Mostrando <strong>${pag.desde}-${pag.hasta}</strong> de <strong>${pag.total}</strong>
        &nbsp;·&nbsp; Página <strong>${pag.paginaActual}</strong> de <strong>${pag.totalPaginas}</strong>
      </span>
      <div class="paginacion-botones">
        ${btnNav(1, '«', pag.paginaActual === 1)}
        ${btnNav(pag.paginaActual - 1, '‹', pag.paginaActual === 1)}
        ${numeros.map(n => btnNum(n, n === pag.paginaActual)).join('')}
        ${btnNav(pag.paginaActual + 1, '›', pag.paginaActual === pag.totalPaginas)}
        ${btnNav(pag.totalPaginas, '»', pag.paginaActual === pag.totalPaginas)}
      </div>
    </div>
  `;
}

// ═════════════════════════════════════════════
// TOAST
// ═════════════════════════════════════════════
function toast(msg, type = 'success') {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

// ═════════════════════════════════════════════
// TOPBAR
// ═════════════════════════════════════════════
function renderTopbar(active) {
  const usuario = JSON.parse(localStorage.getItem('usuario') || '{}');
  const rol = usuario.rol || 'SIN ROL';

  const colores = {
    ADMIN:    '#ef4444',
    VENDEDOR: '#10b981',
    AUDITOR:  '#f59e0b',
  };

  const links = [
    ['dashboard.html',  '📊 Dashboard'],
    ['inventario.html', '📦 Inventario'],
    ['entradas.html',   '📥 Entradas'],
    ['salidas.html',    '📤 Salidas'],
    ['reportes.html',   '📋 Reportes'],
  ];

  if (rol === 'ADMIN') {
    links.push(['usuarios.html',  '👥 Usuarios']);
    links.push(['auditoria.html', '🔍 Auditoría']);
  }

  const html = `
    <div class="topbar">
      <div class="topbar-left">
        <button id="btn-menu" class="hamburger" aria-label="Menú">☰</button>
        <h1>📦 Sistema de Inventario</h1>
      </div>
      <div class="topbar-right">
        <span class="user">
          ${usuario.nombre || ''}
          <small>(${usuario.codigo_usuario || ''})</small>
          <span class="badge-rol" style="background:${colores[rol] || '#6b7280'};color:white;
                       padding:2px 8px;border-radius:10px;font-size:11px;
                       margin-left:6px;font-weight:600;">
            ${rol}
          </span>
        </span>
        <button id="btn-theme" class="theme-toggle" title="Cambiar tema">${isDark() ? '☀️' : '🌙'}</button>
        <button id="btn-salir" class="btn-salir">Salir</button>
      </div>
    </div>
    <nav class="nav">
      ${links.map(([href, label]) =>
        `<a href="/${href}" class="${href === active ? 'active' : ''}">${label}</a>`
      ).join('')}
    </nav>
  `;

  setTimeout(() => {
    const btnSalir = document.getElementById('btn-salir');
    if (btnSalir) btnSalir.addEventListener('click', logout);

    const btnTheme = document.getElementById('btn-theme');
    if (btnTheme) {
      updateThemeButton();
      btnTheme.addEventListener('click', toggleTheme);
    }

    const btnMenu = document.getElementById('btn-menu');
    if (btnMenu) {
      btnMenu.addEventListener('click', () => {
        document.querySelector('.nav')?.classList.toggle('menu-open');
      });
    }

    document.querySelectorAll('.nav a').forEach(link => {
      link.addEventListener('click', () => {
        document.querySelector('.nav')?.classList.remove('menu-open');
      });
    });
  }, 0);

  return html;
}