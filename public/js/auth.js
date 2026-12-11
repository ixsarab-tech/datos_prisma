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

    localStorage.setItem('token', json.data.token);
    localStorage.setItem('usuario', JSON.stringify(json.data.usuario));

    window.location.href = '/dashboard.html';
  } catch (err) {
    showError('Error de conexión: ' + err.message);
    btn.disabled = false;
    btn.textContent = 'Ingresar';
  }
});