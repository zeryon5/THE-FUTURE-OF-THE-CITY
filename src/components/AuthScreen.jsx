import { useState } from 'react'
import { useGame } from '../lib/store'
import { login, register, getMyPlayer } from '../lib/api'
import { Mail, Lock, User, Loader2, Eye, EyeOff, Sparkles, Check } from 'lucide-react'

export default function AuthScreen() {
  const setScreen = useGame((s) => s.setScreen)
  const setUser = useGame((s) => s.setUser)
  const initCharacter = useGame((s) => s.initCharacter)
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [remember, setRemember] = useState(true)
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    if (busy) return
    setErr('')
    if (!email.includes('@')) return setErr('Vui lòng nhập email hợp lệ')
    if (password.length < 6) return setErr('Mật khẩu tối thiểu 6 ký tự')
    setBusy(true)
    try {
      const data = mode === 'login'
        ? await login(email.trim(), password)
        : await register(email.trim(), password, name.trim() || 'Thành viên TFC')
      const rec = data.record || {}
      setUser(rec)
      const p = await getMyPlayer(rec.id)
      if (p) {
        initCharacter({
          id: p.id, name: p.name, cls: p.class, level: p.level, exp: p.exp,
          gold: p.gold, gems: p.gems, inventory: p.inventory || [],
          equipment: p.equipment || { weapon: null, armor: null, accessory: null },
          quests: p.quests || { active: [], completed: [], killCount: {} },
          guild: p.guild || null, x: p.x ?? 0, z: p.z ?? 16,
        })
        setScreen('game')
      } else setScreen('create')
    } catch (ex) {
      const m = String(ex?.message || '')
      const networkFailure = /failed to fetch|load failed|networkerror|network request failed|fetch failed/i.test(m)
      setErr(networkFailure
        ? 'Không kết nối được máy chủ tài khoản. Hãy kiểm tra kết nối Supabase và mạng.'
        : m || 'Có lỗi xảy ra, vui lòng thử lại.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="tfc-auth relative flex h-full min-h-0 w-full items-center justify-center overflow-hidden text-white">
      <img src="/generated/hero.jpg" alt="" className="tfc-auth-bg" />
      <div className="tfc-auth-overlay" />
      <div className="tfc-city-glow tfc-city-glow-left" />
      <div className="tfc-city-glow tfc-city-glow-right" />
      <div className="tfc-lang">VN <span>⌄</span></div>

      <div className="tfc-brand" aria-label="The Future of the City">
        <span>THE FUTURE</span><strong>OF THE CITY</strong>
      </div>

      <section className="tfc-login-card relative z-10">
        <div className="tfc-tabs" role="tablist" aria-label="Tài khoản">
          <button type="button" role="tab" aria-selected={mode === 'login'}
            className={mode === 'login' ? 'active' : ''}
            onClick={() => { setMode('login'); setErr('') }}>Đăng Nhập</button>
          <button type="button" role="tab" aria-selected={mode === 'register'}
            className={mode === 'register' ? 'active' : ''}
            onClick={() => { setMode('register'); setErr('') }}>Đăng Ký</button>
        </div>

        <form onSubmit={submit} className="tfc-form">
          {mode === 'register' && (
            <label className="tfc-field"><User size={19} />
              <input value={name} onChange={(e) => setName(e.target.value)}
                placeholder="Tên nhân vật" autoComplete="nickname" maxLength={24} />
            </label>
          )}
          <label className="tfc-field"><Mail size={19} />
            <input value={email} onChange={(e) => setEmail(e.target.value)}
              placeholder="Email đăng nhập" type="email" autoComplete="email" />
          </label>
          <label className="tfc-field"><Lock size={19} />
            <input value={password} onChange={(e) => setPassword(e.target.value)}
              placeholder="Mật khẩu" type={showPassword ? 'text' : 'password'}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
            <button type="button" className="tfc-eye" onClick={() => setShowPassword(v => !v)}
              aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}>
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </label>
          {mode === 'login' && (
            <div className="tfc-options">
              <button type="button" className="tfc-remember" onClick={() => setRemember(v => !v)}>
                <span className={remember ? 'checked' : ''}>{remember && <Check size={14} />}</span>
                Ghi nhớ đăng nhập
              </button>
              <small>Đăng nhập bảo mật</small>
            </div>
          )}
          {err && <p role="alert" className="tfc-error">{err}</p>}
          <button type="submit" disabled={busy} className="tfc-submit">
            {busy ? <Loader2 size={20} className="animate-spin" /> : <Sparkles size={20} />}
            <span>{busy ? 'ĐANG XỬ LÝ...' : mode === 'login' ? 'ĐĂNG NHẬP' : 'TẠO TÀI KHOẢN'}</span>
            {!busy && <b aria-hidden="true">»</b>}
          </button>
        </form>
        <div className="tfc-divider"><span /> <small>THE FUTURE OF THE CITY</small> <span /></div>
        <p className="tfc-footnote">
          {mode === 'login'
            ? 'Đăng nhập để tiếp tục hành trình khám phá thành phố.'
            : 'Tạo tài khoản để lưu nhân vật và tiến trình chơi của bạn.'}
          <br />Dữ liệu tài khoản được lưu trên máy chủ.
        </p>
      </section>

      <style>{`
        .tfc-auth { isolation:isolate; background:#08051a; font-family:Inter,system-ui,sans-serif; }
        .tfc-auth-bg { position:absolute; inset:0; z-index:-3; width:100%; height:100%; object-fit:cover; object-position:center; filter:saturate(1.2) brightness(.68); }
        .tfc-auth-overlay { position:absolute; inset:0; z-index:-2; background:linear-gradient(90deg,rgba(8,3,24,.35),rgba(12,4,30,.2) 30%,rgba(12,4,30,.25) 70%,rgba(8,3,24,.35)),linear-gradient(0deg,rgba(6,3,20,.72),transparent 55%,rgba(8,3,24,.25)); }
        .tfc-city-glow { position:absolute; z-index:-1; width:34vw; height:34vw; border-radius:50%; filter:blur(85px); opacity:.48; pointer-events:none; }
        .tfc-city-glow-left { left:-15vw; bottom:-20vw; background:#a000ff; }
        .tfc-city-glow-right { right:-15vw; top:-20vw; background:#ff35df; }
        .tfc-brand { position:absolute; top:5%; left:50%; transform:translateX(-50%); z-index:1; display:flex; flex-direction:column; align-items:center; color:#fff; font-weight:1000; font-style:italic; letter-spacing:.06em; line-height:.88; text-align:center; text-shadow:0 0 8px #fff,0 0 22px #b45cff,0 0 38px #a52cff; }
        .tfc-brand span { font-size:clamp(23px,3.5vw,52px); }
        .tfc-brand strong { font-size:clamp(17px,2.5vw,35px); }
        .tfc-login-card { width:clamp(330px,35vw,540px); max-height:76%; overflow-y:auto; padding:clamp(18px,2.2vw,32px); margin-top:5vh; border:1px solid rgba(210,150,255,.9); border-radius:22px; background:linear-gradient(155deg,rgba(23,14,48,.97),rgba(15,10,37,.985)); box-shadow:0 0 10px #d45aff,0 0 30px rgba(157,55,255,.65),inset 0 0 22px rgba(170,94,255,.13); }
        .tfc-tabs { display:grid; grid-template-columns:1fr 1fr; gap:4px; padding:4px; margin-bottom:18px; border:1px solid rgba(198,164,255,.38); border-radius:12px; background:rgba(3,3,20,.65); }
        .tfc-tabs button { min-height:42px; border-radius:9px; color:#d9d1ed; font-weight:750; font-size:clamp(13px,1.2vw,17px); }
        .tfc-tabs button.active { color:white; background:linear-gradient(100deg,#7a24ff,#c13dff 55%,#7a24ff); box-shadow:0 0 18px rgba(171,65,255,.9),inset 0 1px rgba(255,255,255,.35); }
        .tfc-form { display:grid; gap:11px; }
        .tfc-field { min-height:48px; display:flex; align-items:center; gap:12px; padding:0 14px; border:1px solid rgba(196,181,255,.62); border-radius:11px; background:rgba(8,7,27,.78); color:#e4d9ff; }
        .tfc-field:focus-within { border-color:#d88cff; box-shadow:0 0 14px rgba(183,86,255,.42); }
        .tfc-field svg { flex:none; color:#e0d8ff; }
        .tfc-field input { width:100%; min-width:0; border:0; outline:0; background:transparent; color:white; font-size:14px; user-select:text; }
        .tfc-field input::placeholder { color:#b8aecf; }
        .tfc-eye { display:grid; place-items:center; color:#d8ccf4; }
        .tfc-options { display:flex; align-items:center; justify-content:space-between; gap:8px; font-size:12px; }
        .tfc-remember { display:flex; align-items:center; gap:8px; color:#eee8ff; }
        .tfc-remember span { width:17px; height:17px; display:grid; place-items:center; border:1px solid #b5a2e5; border-radius:4px; }
        .tfc-remember span.checked { background:#8d32ff; border-color:#bd79ff; }
        .tfc-options small { color:#b7a8d5; }
        .tfc-submit { position:relative; min-height:54px; display:flex; align-items:center; justify-content:center; gap:12px; margin-top:2px; border:1px solid #f4b8ff; border-radius:12px; color:white; font-weight:900; font-size:clamp(15px,1.45vw,20px); letter-spacing:.04em; background:linear-gradient(100deg,#741dff,#c53bff 50%,#771eff); box-shadow:0 0 9px #e35cff,0 0 24px rgba(183,56,255,.85),inset 0 1px 2px rgba(255,255,255,.7); }
        .tfc-submit:disabled { opacity:.65; }
        .tfc-submit b { position:absolute; right:18px; font-size:30px; line-height:1; }
        .tfc-divider { display:flex; align-items:center; gap:10px; margin:15px 0 9px; color:#c9bce6; }
        .tfc-divider span { height:1px; flex:1; background:linear-gradient(90deg,transparent,rgba(205,174,255,.7)); }
        .tfc-divider span:last-child { transform:scaleX(-1); }
        .tfc-divider small { font-size:10px; letter-spacing:.16em; white-space:nowrap; }
        .tfc-footnote { margin:0; color:#b8aacd; text-align:center; font-size:11px; line-height:1.65; }
        .tfc-error { margin:0; padding:8px 10px; border:1px solid rgba(255,95,135,.45); border-radius:8px; color:#ffd4df; background:rgba(122,16,58,.38); font-size:12px; overflow-wrap:anywhere; }
        .tfc-lang { position:absolute; z-index:3; top:18px; right:22px; padding:7px 14px; border:1px solid rgba(210,170,255,.45); border-radius:20px; color:#ffe18c; background:rgba(25,12,50,.75); font-weight:800; font-size:13px; }
        .tfc-lang span { margin-left:8px; color:white; }
        @media (max-width:900px) and (orientation:landscape) {
          .tfc-brand { top:2%; }
          .tfc-login-card { width:min(40vw,440px); max-height:78%; margin-top:7vh; padding:12px 16px; border-radius:17px; }
          .tfc-tabs { margin-bottom:9px; }
          .tfc-tabs button { min-height:32px; }
          .tfc-form { gap:7px; }
          .tfc-field { min-height:37px; padding:0 10px; }
          .tfc-submit { min-height:40px; }
          .tfc-divider { margin:7px 0 4px; }
          .tfc-footnote { font-size:9px; }
        }
        @media (orientation:portrait) {
          .tfc-auth-bg { object-position:center; }
          .tfc-auth-overlay { background:rgba(9,4,24,.55); }
          .tfc-brand { top:8%; }
          .tfc-login-card { width:min(92vw,460px); max-height:76%; margin-top:16vh; padding:22px; }
          .tfc-lang { top:12px; right:12px; }
        }
      `}</style>
    </main>
  )
}
