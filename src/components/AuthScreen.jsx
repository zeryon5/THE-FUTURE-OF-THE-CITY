import { useState } from 'react'
import { useGame } from '../lib/store'
import { login, register, getMyPlayer } from '../lib/api'
import { Mail, Lock, User, Loader2, Sparkles } from 'lucide-react'

export default function AuthScreen() {
  const setScreen = useGame((s) => s.setScreen)
  const setUser = useGame((s) => s.setUser)
  const initCharacter = useGame((s) => s.initCharacter)

  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    if (busy) return
    setErr('')
    if (!email.includes('@')) return setErr('Email không hợp lệ')
    if (password.length < 6) return setErr('Mật khẩu tối thiểu 6 ký tự')
    setBusy(true)
    try {
      const data = mode === 'login' ? await login(email.trim(), password) : await register(email.trim(), password, name.trim() || 'Đạo Hữu')
      const rec = data.record || {}
      setUser(rec)
      const p = await getMyPlayer(rec.id)
      if (p) {
        initCharacter({
          id: p.id,
          name: p.name,
          cls: p.class,
          level: p.level,
          exp: p.exp,
          gold: p.gold,
          gems: p.gems,
          inventory: p.inventory || [],
          equipment: p.equipment || { weapon: null, armor: null, accessory: null },
          quests: p.quests || { active: [], completed: [], killCount: {} },
          guild: p.guild || null,
          x: p.x ?? 0,
          z: p.z ?? 16,
        })
        setScreen('game')
      } else {
        setScreen('create')
      }
    } catch (ex) {
      const m = String(ex?.message || '')
      const networkFailure = /failed to fetch|load failed|networkerror|network request failed|fetch failed/i.test(m)
      setErr(
        networkFailure
          ? 'Máy chủ tài khoản chưa kết nối hoặc đang ngoại tuyến. Website hiện tải được, nhưng API đăng ký/đăng nhập chưa phản hồi.'
          : m || 'Có lỗi xảy ra'
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden px-4">
      <img
        src="/generated/hero.jpg"
        alt=""
        className="absolute inset-0 h-full w-full object-cover opacity-70"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#07020f]/55 via-[#12041f]/70 to-[#07020f]" />
      <div className="absolute -left-20 top-1/3 h-72 w-72 rounded-full bg-fuchsia-600/25 blur-[100px]" />
      <div className="absolute -right-16 bottom-0 h-72 w-72 rounded-full bg-indigo-500/25 blur-[100px]" />

      <div className="glass-panel relative z-10 w-full max-w-md rounded-[2rem] p-7">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-fuchsia-500/40 to-purple-700/50 text-2xl shadow-neon">
            🌙
          </div>
          <h1 className="font-display text-2xl font-black">
            <span className="grad-text">HỒNG NGUYỆT 4D</span>
          </h1>
          <p className="mt-1 text-xs text-fuchsia-200/60">
            {mode === 'login' ? 'Đăng nhập để tiếp tục hành trình' : 'Tạo tài khoản, nhận 10 Kim Cương'}
          </p>
        </div>

        <div className="mb-5 grid grid-cols-2 gap-1 rounded-full bg-black/30 p-1">
          {['login', 'register'].map((m) => (
            <button
              key={m}
              onClick={() => {
                setMode(m)
                setErr('')
              }}
              className={`rounded-full py-2 text-sm font-bold transition ${
                mode === m ? 'bg-gradient-to-r from-fuchsia-500 to-pink-400 text-[#210a32]' : 'text-fuchsia-100/60 hover:text-white'
              }`}
            >
              {m === 'login' ? 'Đăng nhập' : 'Đăng ký'}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="space-y-3">
          {mode === 'register' && (
            <Field icon={<User size={16} />}>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Tên hiển thị (tên đạo hữu)"
                className="w-full bg-transparent text-sm outline-none placeholder:text-fuchsia-100/35"
                maxLength={18}
              />
            </Field>
          )}
          <Field icon={<Mail size={16} />}>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email"
              type="email"
              autoComplete="email"
              className="w-full bg-transparent text-sm outline-none placeholder:text-fuchsia-100/35"
            />
          </Field>
          <Field icon={<Lock size={16} />}>
            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mật khẩu"
              type="password"
              autoComplete="current-password"
              className="w-full bg-transparent text-sm outline-none placeholder:text-fuchsia-100/35"
            />
          </Field>

          {err && <p className="rounded-lg bg-rose-500/15 px-3 py-2 text-xs text-rose-200">{err}</p>}

          <button type="submit" disabled={busy} className="btn-mystic mt-2 flex w-full items-center justify-center gap-2 py-3 text-sm disabled:opacity-60">
            {busy ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
            {busy ? 'Đang xử lý...' : mode === 'login' ? 'Vào thế giới' : 'Tạo tài khoản'}
          </button>
        </form>

        <p className="mt-5 text-center text-[11px] leading-relaxed text-fuchsia-100/40">
          Tài khoản lưu nhân vật, trang bị, bang hội và tiến trình của bạn trên máy chủ.
          <br />
          Chơi được trên cả điện thoại và máy tính.
        </p>
      </div>
    </div>
  )
}

function Field({ icon, children }) {
  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-fuchsia-300/25 bg-black/30 px-3.5 py-3 transition focus-within:border-fuchsia-300/70 focus-within:shadow-[0_0_18px_-4px_rgba(220,120,255,0.7)]">
      <span className="text-fuchsia-300/80">{icon}</span>
      {children}
    </div>
  )
}
