// Verificar rol ANTES de cualquier cosa
if (!esAdmin()) {
  alert('Solo administradores pueden acceder a esta página');
  window.location.href = '/dashboard.html';
}

document.getElementById('header').innerHTML = renderTopbar('usuarios.html');

let usuarios = [];

const COLOR_ROL = {
  ADMIN:    '#ef4444',
  VENDEDOR: '#10b981',
  AUDITOR:  '#f59e0b',
};

function badgeRol(rol) {
  return `<span style="background:${COLOR_ROL[rol] || '#6b7280'};color:white;
    padding:3px 10px;border-radius:10px;font-size:12px;font-weight:600;">
    ${rol}</span>`;
}

function render() {
  const tbody = document.getElementById('tbody');
  const yo = JSON.parse(localStorage.getItem('usuario') || '{}');

  if (usuarios.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:20px;color:#6b7280;">Sin usuarios</td></tr>';
    return;
  }

  tbody.innerHTML = usuarios.map(u => `
    <tr>
      <td><strong>${u.codigo_usuario}</strong></td>
      <td>${u.nombre}${u.codigo_usuario === yo.codigo_usuario ? ' <small style="color:#6b7280;">(tú)</small>' : ''}</td>
      <td>${badgeRol(u.rol)}</td>
      <td>${new Date(u.createdAt).toLocaleDateString()}</td>
      <td style="white-space:nowrap;">
        <button data-action="cambiar-rol" data-codigo="${u.codigo_usuario}"
          style="width:auto;padding:4px 10px;font-size:12px;background:#667eea;margin-right:4px;">
          🔄 Rol
        </button>
        <button data-action="reset-clave" data-codigo="${u.codigo_usuario}"
          style="width:auto;padding:4px 10px;font-size:12px;background:#f59e0b;margin-right:4px;">
          🔑 Clave
        </button>
        ${u.codigo_usuario !== yo.codigo_usuario ? `
          <button data-action="eliminar" data-codigo="${u.codigo_usuario}"
            style="width:auto;padding:4px 10px;font-size:12px;background:#ef4444;">
            🗑️
          </button>
        ` : ''}
      </td>
    </tr>
  `).join('');

  tbody.querySelectorAll('button[data-action="cambiar-rol"]').forEach(b =>
    b.addEventListener('click', () => cambiarRol(b.dataset.codigo)));
  tbody.querySelectorAll('button[data-action="reset-clave"]').forEach(b =>
    b.addEventListener('click', () => resetClave(b.dataset.codigo)));
  tbody.querySelectorAll('button[data-action="eliminar"]').forEach(b =>
    b.addEventListener('click', () => eliminar(b.dataset.codigo)));
}

async function cargar() {
  try {
    const json = await apiFetch('/api/usuarios');
    usuarios = json.data;
    render();
  } catch (e) { toast(e.message, 'error'); }
}

document.getElementById('form-usuario').addEventListener('submit', async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const body = {
    codigo_usuario: String(fd.get('codigo_usuario')).trim(),
    nombre:         String(fd.get('nombre')).trim(),
    clave_usuario:  String(fd.get('clave_usuario')),
    rol:            String(fd.get('rol')),
  };
  if (body.codigo_usuario.length !== 10) {
    toast('El código debe tener 10 caracteres', 'error');
    return;
  }
  const btn = document.getElementById('btn-crear');
  btn.disabled = true; btn.textContent = 'Creando…';
  try {
    await apiFetch('/api/auth/register', { method: 'POST', body: JSON.stringify(body) });
    toast('✅ Usuario creado');
    e.target.reset();
    cargar();
  } catch (err) {
    toast(err.message, 'error');
  } finally {
    btn.disabled = false; btn.textContent = 'Crear usuario';
  }
});

async function cambiarRol(codigo) {
  const u = usuarios.find(x => x.codigo_usuario === codigo);
  if (!u) return;
  const nuevo = prompt(
    `Cambiar rol de ${u.nombre} (${codigo}).\nActual: ${u.rol}\n\nNuevo rol (ADMIN / VENDEDOR / AUDITOR):`,
    u.rol
  );
  if (!nuevo) return;
  const rol = nuevo.trim().toUpperCase();
  if (!['ADMIN','VENDEDOR','AUDITOR'].includes(rol)) {
    toast('Rol inválido. Usa ADMIN, VENDEDOR o AUDITOR', 'error');
    return;
  }
  try {
    await apiFetch(`/api/usuarios/${codigo}/rol`, {
      method: 'PATCH',
      body: JSON.stringify({ rol }),
    });
    toast(`✅ Rol actualizado a ${rol}`);
    cargar();
  } catch (err) { toast(err.message, 'error'); }
}

async function resetClave(codigo) {
  const nueva = prompt(`Nueva contraseña para ${codigo} (mín. 6 caracteres):`);
  if (!nueva || nueva.length < 6) {
    toast('Contraseña inválida', 'error');
    return;
  }
  try {
    await apiFetch(`/api/usuarios/${codigo}/clave`, {
      method: 'PATCH',
      body: JSON.stringify({ nuevaClave: nueva }),
    });
    toast('🔑 Contraseña actualizada');
  } catch (err) { toast(err.message, 'error'); }
}

async function eliminar(codigo) {
  if (!confirm(`¿Eliminar el usuario ${codigo}? Esta acción no se puede deshacer.`)) return;
  try {
    await apiFetch(`/api/usuarios/${codigo}`, { method: 'DELETE' });
    toast('🗑️ Usuario eliminado');
    cargar();
  } catch (err) { toast(err.message, 'error'); }
}

cargar();