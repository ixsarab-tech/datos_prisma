// Añadir botón flotante de tema
(function setupThemeToggle() {
  if (!document.querySelector('.floating-theme')) {
    const btn = document.createElement('button');
    btn.className = 'floating-theme';
    btn.textContent = document.documentElement.getAttribute('data-theme') === 'dark' ? '☀️' : '🌙';
    btn.title = 'Cambiar tema';
    btn.addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('theme', next);
      btn.textContent = next === 'dark' ? '☀️' : '🌙';
    });
    document.body.appendChild(btn);
  }
})();

// Si ya hay token, redirige al dashboard
if (localStorage.getItem('token')) {
  window.location.href = '/dashboard.html';
}

const form  = document.getElementById('login-form');
const errorBox = document.getElementById('error');
const btn   = document.getElementById('btn');

function showError(msg) {
  errorBox.textContent = msg;
  errorBox.classList.add('show');
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  errorBox.classList.remove('show');
  btn.disabled = true;
  btn.textContent = 'Verificando…';

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        codigo_usuario: document.getElementById('codigo').value.trim(),
        clave_usuario:  document.getElementById('clave').value,
      }),
    });

    const json = await res.json();

    if (!res.ok) {
      showError(json.error || 'Credenciales inválidas');
      btn.disabled = false;
      btn.textContent = 'Ingresar';
      return;
    }

    // Guardar access token + refresh token + usuario
    localStorage.setItem('token', json.data.accessToken);
    localStorage.setItem('refreshToken', json.data.refreshToken);
    localStorage.setItem('usuario', JSON.stringify(json.data.usuario));

    window.location.href = '/dashboard.html';
  } catch (err) {
    showError('Error de conexión: ' + err.message);
    btn.disabled = false;
    btn.textContent = 'Ingresar';
  }
});