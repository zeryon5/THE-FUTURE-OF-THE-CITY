import { useEffect, useState } from 'react'
import { useGame } from './lib/store'
import LoadingScreen from './components/LoadingScreen'
import AuthScreen from './components/AuthScreen'
import CharacterCreate from './components/CharacterCreate'
import Game from './components/Game'
import { auth as authStore, getMyPlayer, refreshAuth } from './lib/api'

function Toast() {
  const toast = useGame((s) => s.toast)
  if (!toast) return null
  const tone = {
    heal: 'from-emerald-500/90 to-teal-500/90',
    mana: 'from-sky-500/90 to-blue-500/90',
    warn: 'from-rose-500/90 to-orange-500/90',
    quest: 'from-amber-400/90 to-orange-500/90',
    levelup: 'from-fuchsia-500/90 to-purple-600/90',
    drop: 'from-violet-500/90 to-fuchsia-500/90',
    info: 'from-purple-600/90 to-fuchsia-600/90',
  }[toast.type || 'info']
  return (
    <div className="pointer-events-none fixed left-1/2 top-[16%] z-[80] -translate-x-1/2">
      <div
        key={toast.id}
        className={`glass-panel rounded-full bg-gradient-to-r ${tone} px-5 py-2.5 text-sm font-bold text-white shadow-neon`}
        style={{ animation: 'levelUp 2.8s ease-out forwards' }}
      >
        {toast.msg}
      </div>
    </div>
  )
}

export default function App() {
  const screen = useGame((s) => s.screen)
  const setScreen = useGame((s) => s.setScreen)
  const setUser = useGame((s) => s.setUser)
  const initCharacter = useGame((s) => s.initCharacter)
  const [bootText, setBootText] = useState('Đang kết nối máy chủ thành phố...')
  const [bootReady, setBootReady] = useState(false)
  const [nextScreen, setNextScreen] = useState('auth')

  // Best-effort landscape lock for supported browsers / installed PWAs.
  useEffect(() => {
    if (screen !== 'game') return
    let cancelled = false
    const requestLandscape = async () => {
      try {
        if (window.screen?.orientation?.lock) {
          await window.screen.orientation.lock('landscape')
        }
      } catch (error) {
        // iOS Safari does not expose orientation.lock; the installed PWA
        // can still use the landscape preference in manifest.webmanifest.
        console.info('[TFC] Landscape lock is not available in this browser.', error)
      }
    }
    requestLandscape()
    const retryOnGesture = () => { if (!cancelled) requestLandscape() }
    window.addEventListener('pointerdown', retryOnGesture, { once: true, passive: true })
    return () => {
      cancelled = true
      window.removeEventListener('pointerdown', retryOnGesture)
      try { window.screen?.orientation?.unlock?.() } catch { /* unsupported */ }
    }
  }, [screen])

  useEffect(() => {
    let alive = true
    try {
      const st = JSON.parse(localStorage.getItem('hn_settings') || 'null')
      if (st) useGame.setState({ quality: st.quality || 'high', sound: st.sound !== false })
    } catch {
      /* ignore */
    }
    const boot = async () => {
      const step = (t) => alive && setBootText(t)
      step('Đang khởi tạo thành phố 3D...')
      await new Promise((r) => setTimeout(r, 420))
      const u = authStore.getUser()
      if (!u || !authStore.getToken()) {
        step('Đã tải xong thế giới.')
        if (alive) { setNextScreen('auth'); setBootReady(true) }
        return
      }
      step('Đang khôi phục nhân vật...')
      try {
        const fresh = await refreshAuth()
        if (!fresh?.record) {
          if (alive) { setNextScreen('auth'); setBootReady(true) }
          return
        }
        const rec = fresh.record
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
          if (alive) { setNextScreen('game'); setBootReady(true) }
          return
        }
        if (alive) { setNextScreen('create'); setBootReady(true) }
      } catch {
        if (alive) { setNextScreen('create'); setBootReady(true) }
      }
    }
    boot()
    return () => {
      alive = false
    }
  }, [setScreen, setUser, initCharacter])

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0b0518] text-foreground">
      {screen === 'loading' && <LoadingScreen text={bootText} ready={bootReady} onStart={() => setScreen(nextScreen || 'auth')} />}
      {screen === 'auth' && <AuthScreen />}
      {screen === 'create' && <CharacterCreate />}
      {screen === 'game' && <Game />}
      <Toast />
    </div>
  )
}
