// Redirect to dashboard if already authenticated
const existingToken = localStorage.getItem('snap_token')
if (existingToken) {
  window.location.replace('/dashboard.html')
}

// Show session-expired message if redirected here with ?msg=session-expired
const msgParam = new URLSearchParams(location.search).get('msg')
if (msgParam === 'session-expired') {
  const banner = document.getElementById('session-msg')
  if (banner) banner.classList.add('visible')
}

// Tab switching
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const tab = btn.dataset.tab
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'))
    document.querySelectorAll('.form-panel').forEach(p => p.classList.remove('active'))
    btn.classList.add('active')
    document.getElementById(`panel-${tab}`).classList.add('active')
  })
})

function showError(elementId, message) {
  const el = document.getElementById(elementId)
  el.textContent = message
  el.classList.add('visible')
}

function hideError(elementId) {
  const el = document.getElementById(elementId)
  el.textContent = ''
  el.classList.remove('visible')
}

function setLoading(btnId, loading) {
  const btn = document.getElementById(btnId)
  btn.disabled = loading
  btn.textContent = loading ? 'Cargando...' : btn.dataset.label
}

document.getElementById('login-btn').dataset.label = 'Entrar'
document.getElementById('register-btn').dataset.label = 'Crear cuenta'

// Login
document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault()
  hideError('login-error')
  setLoading('login-btn', true)

  const email = document.getElementById('login-email').value.trim()
  const password = document.getElementById('login-password').value

  try {
    const res = await fetch('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })

    const data = await res.json()

    if (!res.ok) {
      showError('login-error', data.error || 'Error al iniciar sesión')
      return
    }

    localStorage.setItem('snap_token', data.token)
    localStorage.setItem('snap_user', JSON.stringify(data.user))
    window.location.href = '/dashboard.html'
  } catch {
    showError('login-error', 'No se pudo conectar con el servidor')
  } finally {
    setLoading('login-btn', false)
  }
})

// Register
document.getElementById('register-form').addEventListener('submit', async (e) => {
  e.preventDefault()
  hideError('register-error')
  setLoading('register-btn', true)

  const name = document.getElementById('reg-name').value.trim()
  const email = document.getElementById('reg-email').value.trim()
  const password = document.getElementById('reg-password').value

  if (password.length < 8) {
    showError('register-error', 'La contraseña debe tener al menos 8 caracteres')
    setLoading('register-btn', false)
    return
  }

  try {
    const res = await fetch('/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    })

    const data = await res.json()

    if (!res.ok) {
      const errorMap = {
        'Email already in use': 'Este email ya está registrado',
        'Invalid email format': 'El formato del email no es válido',
        'Password must be at least 8 characters': 'La contraseña debe tener al menos 8 caracteres',
        'email, password and name are required': 'Todos los campos son obligatorios',
      }
      showError('register-error', errorMap[data.error] || data.error || 'Error al registrarse')
      return
    }

    localStorage.setItem('snap_token', data.token)
    localStorage.setItem('snap_user', JSON.stringify(data.user))
    window.location.href = '/dashboard.html'
  } catch {
    showError('register-error', 'No se pudo conectar con el servidor')
  } finally {
    setLoading('register-btn', false)
  }
})
