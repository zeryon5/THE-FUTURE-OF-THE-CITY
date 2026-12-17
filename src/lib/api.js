// ============================================================
// API layer — PocketBase REST (same-origin /api)
// ============================================================

const BASE = (import.meta.env.VITE_API_URL || 'https://the-future-of-the-city-api.onrender.com').replace(/\\/$/, '') + '/api'
const TOKEN_KEY = 'hn4d_token'
const USER_KEY = 'hn4d_user'

export const auth = {
  getToken() {
    try {
      return localStorage.getItem(TOKEN_KEY) || ''
    } catch {
      return ''
    }
  },
  getUser() {
    try {
      const raw = localStorage.getItem(USER_KEY)
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  },
  save(token, user) {
    try {
      if (token) localStorage.setItem(TOKEN_KEY, token)
      if (user) localStorage.setItem(USER_KEY, JSON.stringify(user))
    } catch {
      /* ignore */
    }
  },
  clear() {
    try {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(USER_KEY)
    } catch {
      /* ignore */
    }
  },
}

function headers(extra = {}) {
  const h = { 'Content-Type': 'application/json', ...extra }
  const t = auth.getToken()
  if (t) h.Authorization = t
  return h
}

async function req(path, options = {}) {
  const res = await fetch(BASE + path, {
    ...options,
    headers: headers(options.headers || {}),
  })
  const text = await res.text()
  let data = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = { raw: text }
  }
  if (!res.ok) {
    const msg =
      data?.message ||
      data?.data?.message ||
      (res.status === 401 ? 'Phiên đăng nhập đã hết hạn' : `Lỗi máy chủ (${res.status})`)
    const err = new Error(msg)
    err.status = res.status
    err.data = data
    throw err
  }
  return data
}

// ---------------- AUTH ----------------
export async function register(email, password, name) {
  await req('/collections/users/records', {
    method: 'POST',
    body: JSON.stringify({ email, password, passwordConfirm: password, name }),
  })
  return login(email, password)
}

export async function login(identity, password) {
  const data = await req('/collections/users/auth-with-password', {
    method: 'POST',
    body: JSON.stringify({ identity, password }),
  })

  // A successful HTTP response can still contain an empty or invalid body.
  // Never access token/record until the auth payload has been validated.
  if (!data || typeof data !== 'object') {
    throw new Error('Máy chủ xác thực không trả dữ liệu. Kiểm tra lại địa chỉ API và máy chủ game.')
  }
  if (typeof data.token !== 'string' || !data.token || !data.record || !data.record.id) {
    const detail = data.message || data.error || data.raw
    throw new Error(
      typeof detail === 'string' && detail
        ? detail
        : 'Máy chủ chưa trả token đăng nhập. API xác thực chưa hoạt động đúng.'
    )
  }

  auth.save(data.token, data.record)
  return data
}

export function logout() {
  auth.clear()
}

export async function refreshAuth() {
  const t = auth.getToken()
  if (!t) return null
  try {
    const data = await req('/collections/users/auth-refresh', { method: 'POST' })
    if (!data || typeof data.token !== 'string' || !data.token || !data.record) {
      auth.clear()
      return null
    }
    auth.save(data.token, data.record)
    return data
  } catch {
    auth.clear()
    return null
  }
}

// ---------------- PLAYERS (save data) ----------------
export async function getMyPlayer(userId) {
  const data = await req(
    `/collections/players/records?filter=${encodeURIComponent(`user="${userId}"`)}&perPage=1&fields=id,user,name,class,level,exp,gold,gems,stats,equipment,inventory,quests,x,z,guild,playtime,created,updated`
  )
  return data.items?.[0] || null
}

export async function createPlayer(payload) {
  return req('/collections/players/records', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function updatePlayer(id, payload) {
  return req(`/collections/players/records/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export async function listOnlinePlayers() {
  const data = await req(
    '/collections/players/records?perPage=40&sort=-updated&fields=id,name,class,level,guild,x,z,online'
  )
  return data.items || []
}

// ---------------- CHAT ----------------
export async function sendChat({ user, name, channel, text, guild }) {
  return req('/collections/chat/records', {
    method: 'POST',
    body: JSON.stringify({ user, name, channel, text, guild: guild || '' }),
  })
}

export async function listChat(limit = 40) {
  const data = await req(
    `/collections/chat/records?perPage=${limit}&sort=-created&fields=id,user,name,channel,text,guild,created`
  )
  return (data.items || []).slice().reverse()
}

export async function listAdminLogs(limit = 30) {
  const data = await req(`/collections/admin_logs/records?perPage=${limit}&sort=-created&fields=id,user,action,note,created`)
  return data.items || []
}

export async function fetchChat(channel, guild) {
  const filters = [`channel="${channel}"`]
  if (channel === 'guild' && guild) filters.push(`guild="${guild}"`)
  const data = await req(
    `/collections/chat/records?perPage=40&sort=created&fields=id,name,channel,text,guild,created&filter=${encodeURIComponent(
      filters.join(' && ')
    )}`
  )
  return data.items || []
}

// ---------------- GUILDS ----------------
export async function listGuilds() {
  const data = await req('/collections/guilds/records?perPage=30&sort=-level&fields=id,name,owner,level,notice,members')
  return data.items || []
}

export async function createGuild({ name, owner, notice }) {
  return req('/collections/guilds/records', {
    method: 'POST',
    body: JSON.stringify({ name, owner, notice, level: 1, members: 1 }),
  })
}

export async function updateGuild(id, payload) {
  return req(`/collections/guilds/records/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

// ---------------- ADMIN LOG ----------------
export async function logAdmin({ user, action, note }) {
  try {
    await req('/collections/admin_logs/records', {
      method: 'POST',
      body: JSON.stringify({ user, action, note }),
    })
  } catch {
    /* silent */
  }
}
