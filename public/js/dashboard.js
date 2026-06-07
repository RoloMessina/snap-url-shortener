const token = localStorage.getItem('snap_token')
if (!token) {
  window.location.replace('/index.html')
  throw new Error('no token')
}

function parseJwt(t) {
  const b64 = t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
  return JSON.parse(atob(b64))
}

const payload = parseJwt(token)
document.getElementById('user-email').textContent = payload.email

// Auth header helper
const authHeaders = {
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${token}`,
}

function handleUnauthorized() {
  localStorage.removeItem('snap_token')
  localStorage.removeItem('snap_user')
  window.location.replace('/index.html?msg=session-expired')
}

// Logout
document.getElementById('btn-logout').addEventListener('click', () => {
  localStorage.removeItem('snap_token')
  localStorage.removeItem('snap_user')
  window.location.replace('/index.html')
})

// --- Render ---

function renderEmpty() {
  const list = document.getElementById('url-list')
  list.innerHTML = '<li class="empty-state">No tenés URLs todavía. ¡Acortá una arriba!</li>'
}

function buildItem(url) {
  const li = document.createElement('li')
  li.className = 'url-item'
  li.dataset.code = url.code

  const shortHref = `${location.origin}/${url.code}`

  li.innerHTML = `
    <div class="url-info">
      <span class="url-original">${escapeHtml(url.originalUrl)}</span>
      <a class="url-short" href="${shortHref}" target="_blank" rel="noopener">${shortHref}</a>
    </div>
    <button class="btn-delete" data-code="${url.code}">Borrar</button>
  `

  li.querySelector('.btn-delete').addEventListener('click', () => deleteUrl(url.code))
  return li
}

function escapeHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function prependItem(url) {
  const list = document.getElementById('url-list')
  const empty = list.querySelector('.empty-state')
  if (empty) empty.remove()
  list.prepend(buildItem(url))
}

// --- Load URLs ---

async function loadUrls() {
  const list = document.getElementById('url-list')
  try {
    const res = await fetch('/urls')
    if (res.status === 401) { handleUnauthorized(); return }
    if (!res.ok) throw new Error('error cargando URLs')
    const all = await res.json()
    const mine = all.filter(u => u.userId === payload.sub)

    if (mine.length === 0) {
      renderEmpty()
      return
    }

    list.innerHTML = ''
    mine.forEach(url => list.appendChild(buildItem(url)))
  } catch {
    list.innerHTML = '<li class="empty-state">Error al cargar las URLs.</li>'
  }
}

// --- Create URL ---

function showError(msg) {
  const el = document.getElementById('create-error')
  el.textContent = msg
  el.classList.add('visible')
}

function hideError() {
  const el = document.getElementById('create-error')
  el.textContent = ''
  el.classList.remove('visible')
}

function showListError(msg) {
  const el = document.getElementById('list-error')
  el.textContent = msg
  el.classList.add('visible')
  setTimeout(() => el.classList.remove('visible'), 4000)
}

function hideListError() {
  const el = document.getElementById('list-error')
  el.textContent = ''
  el.classList.remove('visible')
}

document.getElementById('btn-shorten').addEventListener('click', async () => {
  hideError()
  const input = document.getElementById('url-input')
  const url = input.value.trim()

  if (!url) {
    showError('Ingresá una URL')
    return
  }

  const btn = document.getElementById('btn-shorten')
  btn.disabled = true
  btn.textContent = 'Acortando...'

  try {
    const res = await fetch('/urls', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ url }),
    })

    const data = await res.json()

    if (res.status === 401) { handleUnauthorized(); return }
    if (!res.ok) {
      showError(data.error || 'Error al acortar la URL')
      return
    }

    input.value = ''
    prependItem(data)
  } catch {
    showError('No se pudo conectar con el servidor')
  } finally {
    btn.disabled = false
    btn.textContent = 'Acortar'
  }
})

// Allow Enter key in URL input
document.getElementById('url-input').addEventListener('keydown', e => {
  if (e.key === 'Enter') document.getElementById('btn-shorten').click()
})

// --- Delete URL ---

async function deleteUrl(code) {
  const item = document.querySelector(`.url-item[data-code="${code}"]`)
  if (!item) return

  const btn = item.querySelector('.btn-delete')
  btn.disabled = true
  btn.textContent = '...'

  try {
    const res = await fetch(`/urls/${code}`, {
      method: 'DELETE',
      headers: authHeaders,
    })

    if (res.status === 401) { handleUnauthorized(); return }

    if (!res.ok && res.status !== 204) {
      const data = await res.json().catch(() => ({}))
      const msgMap = {
        403: 'No tenés permiso para borrar esta URL.',
        404: 'Esta URL ya no existe.',
      }
      showListError(msgMap[res.status] || data.error || 'Error al borrar la URL.')
      btn.disabled = false
      btn.textContent = 'Borrar'
      return
    }

    item.remove()
    if (document.getElementById('url-list').children.length === 0) renderEmpty()
  } catch {
    showListError('No se pudo conectar con el servidor.')
    btn.disabled = false
    btn.textContent = 'Borrar'
  }
}

// Initial load
loadUrls()
