// Supabase Auth + REST API for THE FUTURE OF THE CITY.
const URL = (import.meta.env.VITE_SUPABASE_URL || 'https://jjhdpkyvcgahfippznnm.supabase.co').replace(/\/$/, '')
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_ZbZqUUvOLMsBP2ivPuovXA_v47kVvC8'
const TK = 'hn4d_token', RK = 'hn4d_refresh_token', UK = 'hn4d_user'
const read = (k) => { try { return localStorage.getItem(k) || '' } catch { return '' } }
const write = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k) } catch {} }
const parse = (s) => { try { return s ? JSON.parse(s) : null } catch { return null } }

export const auth = {
  getToken: () => read(TK), getRefreshToken: () => read(RK), getUser: () => parse(read(UK)),
  save(token, user, refresh) { write(TK, token); write(UK, JSON.stringify(user)); if (refresh) write(RK, refresh) },
  clear() { write(TK, ''); write(RK, ''); write(UK, '') },
}

async function req(path, { method = 'GET', body, token, prefer } = {}) {
  const headers = { apikey: KEY, 'Content-Type': 'application/json' }
  if (token && token !== KEY) headers.Authorization = `Bearer ${token}`
  else if (!token && auth.getToken()) headers.Authorization = `Bearer ${auth.getToken()}`
  if (prefer) headers.Prefer = prefer
  let res
  try { res = await fetch(URL + path, { method, headers, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }) }
  catch { throw new Error('Không kết nối được Supabase. Kiểm tra mạng và Project URL.') }
  const raw = await res.text()
  const data = parse(raw) || (raw ? { message: raw } : null)
  if (!res.ok) {
    const e = new Error(data?.msg || data?.message || data?.error_description || data?.hint || `Supabase lỗi ${res.status}`)
    e.status = res.status; e.data = data; throw e
  }
  return data
}
function saveSession(d) {
  if (!d?.access_token || !d?.user?.id) throw new Error('Supabase chưa trả phiên đăng nhập hợp lệ. Kiểm tra xác minh email trong Supabase Auth.')
  auth.save(d.access_token, d.user, d.refresh_token)
  return { token: d.access_token, record: d.user, user: d.user }
}
export async function register(email, password, name) {
  const d = await req('/auth/v1/signup', { method: 'POST', body: { email, password, data: { display_name: name || 'Đạo Hữu' } } })
  if (d?.access_token && d?.user?.id) return saveSession(d)
  try { return await login(email, password) }
  catch (e) {
    if (/email not confirmed|confirm your email/i.test(e.message)) throw new Error('Tài khoản đã tạo. Hãy xác minh email rồi quay lại đăng nhập.')
    throw e
  }
}
export async function login(email, password) {
  return saveSession(await req('/auth/v1/token?grant_type=password', { method: 'POST', body: { email: email.trim().toLowerCase(), password } }))
}
export function logout() { auth.clear() }
export async function refreshAuth() {
  const refresh_token = auth.getRefreshToken()
  if (!refresh_token) { auth.clear(); return null }
  try { return saveSession(await req('/auth/v1/token?grant_type=refresh_token', { method: 'POST', token: KEY, body: { refresh_token } })) }
  catch { auth.clear(); return null }
}
const path = (table, query = '') => `/rest/v1/${table}${query ? '?' + query : ''}`
const sel = (fields = '*') => 'select=' + encodeURIComponent(fields)
const first = (d) => Array.isArray(d) ? d[0] || null : d

export async function getMyPlayer(userId) {
  return first(await req(path('players', `${sel()}&user_id=eq.${encodeURIComponent(userId)}&limit=1`)))
}
export async function createPlayer(payload) {
  const { user, ...rest } = payload
  return first(await req(path('players', sel()), { method: 'POST', body: { ...rest, user_id: user }, prefer: 'return=representation' }))
}
export async function updatePlayer(id, payload) {
  return first(await req(path('players', `id=eq.${encodeURIComponent(id)}&${sel()}`), { method: 'PATCH', body: { ...payload, updated_at: new Date().toISOString() }, prefer: 'return=representation' }))
}
export async function listOnlinePlayers() {
  return (await req(path('online_players', `${sel('id,user_id,name,class,level,guild,x,z,online')}&limit=40`))) || []
}
export async function sendChat({ user, name, channel, text, guild }) {
  return first(await req(path('chat', sel()), { method: 'POST', body: { user_id: user, name, channel, text, guild: guild || '' }, prefer: 'return=representation' }))
}
export async function listChat(limit = 40) {
  const rows = await req(path('chat', `${sel('id,user_id,name,channel,text,guild,created_at')}&order=created_at.desc&limit=${Math.min(100, Math.max(1, limit))}`))
  return (rows || []).reverse().map(x => ({ ...x, user: x.user_id, created: x.created_at }))
}
export async function listAdminLogs(limit = 30) {
  return (await req(path('admin_logs', `${sel('id,user_id,action,note,created_at')}&order=created_at.desc&limit=${limit}`))) || []
}
export async function fetchChat(channel, guild) {
  let q = `${sel('id,user_id,name,channel,text,guild,created_at')}&channel=eq.${encodeURIComponent(channel)}&order=created_at.asc&limit=40`
  if (channel === 'guild' && guild) q += `&guild=eq.${encodeURIComponent(guild)}`
  return ((await req(path('chat', q))) || []).map(x => ({ ...x, user: x.user_id, created: x.created_at }))
}
export async function listGuilds() {
  return (await req(path('guilds', `${sel('id,name,owner,level,notice,members')}&order=level.desc&limit=30`))) || []
}
export async function createGuild({ name, owner, notice }) {
  return first(await req(path('guilds', sel()), { method: 'POST', body: { name, owner, notice, level: 1, members: 1 }, prefer: 'return=representation' }))
}
export async function updateGuild(id, payload) {
  return first(await req(path('guilds', `id=eq.${encodeURIComponent(id)}&${sel()}`), { method: 'PATCH', body: payload, prefer: 'return=representation' }))
}
export async function logAdmin({ user, action, note }) {
  try { await req(path('admin_logs'), { method: 'POST', body: { user_id: user, action, note } }) } catch {}
}
