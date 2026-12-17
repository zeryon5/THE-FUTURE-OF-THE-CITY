import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { useGame } from '../lib/store'
import { createPlayer } from '../lib/api'
import { CLASSES, ITEMS, expToLevel } from '../data/gameData'
import { buildLunarElfCharacter } from '../game/lunarElf'
import { Loader2, ArrowRight, Check } from 'lucide-react'

const STARTER = {
  swordsman: { weapon: 'w_sword_1', armor: 'a_cloth_1', accessory: null },
  mage: { weapon: 'w_staff_1', armor: 'a_cloth_1', accessory: null },
  archer: { weapon: 'w_bow_1', armor: 'a_cloth_1', accessory: null },
}

export default function CharacterCreate() {
  const user = useGame((s) => s.user)
  const setScreen = useGame((s) => s.setScreen)
  const initCharacter = useGame((s) => s.initCharacter)
  const [cls, setCls] = useState('swordsman')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [previewMode, setPreviewMode] = useState('idle')
  const previewModeRef = useRef('idle')
  previewModeRef.current = previewMode
  const canvasRef = useRef(null)
  const holderRef = useRef(null)
  const rotRef = useRef(0)

  // 3D character preview
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    const resize = () => {
      const w = holderRef.current?.clientWidth || 320
      const h = holderRef.current?.clientHeight || 380
      renderer.setSize(w, h, false)
      cam.aspect = w / h
      cam.updateProjectionMatrix()
    }
    const scene = new THREE.Scene()
    const cam = new THREE.PerspectiveCamera(38, 1, 0.1, 40)
    cam.position.set(0, 1.55, 4.1)
    cam.lookAt(0, 1.15, 0)
    scene.add(new THREE.HemisphereLight('#d8b4fe', '#1a0b2e', 1.4))
    const key = new THREE.DirectionalLight('#ffffff', 2.2)
    key.position.set(2.5, 4, 3)
    scene.add(key)
    const rim = new THREE.DirectionalLight('#ff6fd8', 1.8)
    rim.position.set(-3, 2, -2)
    scene.add(rim)

    const platform = new THREE.Mesh(
      new THREE.CylinderGeometry(1.25, 1.35, 0.14, 40),
      new THREE.MeshStandardMaterial({ color: '#2a1240', emissive: '#7b2bd4', emissiveIntensity: 0.45, roughness: 0.5 })
    )
    platform.position.y = -0.06
    scene.add(platform)
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.22, 0.022, 8, 64),
      new THREE.MeshBasicMaterial({ color: '#ff9be8', transparent: true, opacity: 0.9 })
    )
    ring.rotation.x = -Math.PI / 2
    ring.position.y = 0.03
    scene.add(ring)

    const model = buildLunarElfCharacter(false)
    let char = model.group
    rotRef.current = 0
    char.rotation.y = 0
    scene.add(char)

    // Rotate only when the player drags the preview; keep the character facing forward by default.
    let dragging = false
    let lastX = 0
    const onPointerDown = (e) => {
      dragging = true
      lastX = e.clientX
      canvas.style.cursor = 'grabbing'
      canvas.setPointerCapture?.(e.pointerId)
    }
    const onPointerMove = (e) => {
      if (!dragging) return
      rotRef.current += (e.clientX - lastX) * 0.009
      lastX = e.clientX
      char.rotation.y = rotRef.current
    }
    const onPointerUp = () => {
      dragging = false
      canvas.style.cursor = 'grab'
    }
    canvas.style.cursor = 'grab'
    canvas.addEventListener('pointerdown', onPointerDown)
    canvas.addEventListener('pointermove', onPointerMove)
    canvas.addEventListener('pointerup', onPointerUp)
    canvas.addEventListener('pointercancel', onPointerUp)

    let raf = 0
    const clock = new THREE.Clock()
    const tick = () => {
      raf = requestAnimationFrame(tick)
      const t = clock.getElapsedTime()
      char.rotation.y = rotRef.current
      const mode = previewModeRef.current
      const moving = mode === 'walk' || mode === 'run'
      const pace = mode === 'run' ? 10 : 6
      const swing = Math.sin(t * pace)
      const amount = moving ? (mode === 'run' ? 0.85 : 0.48) : 0
      if (model.parts.legL) model.parts.legL.rotation.x = swing * amount
      if (model.parts.legR) model.parts.legR.rotation.x = -swing * amount
      if (model.parts.kneeL) model.parts.kneeL.rotation.x = Math.max(0, -swing) * amount * 0.72
      if (model.parts.kneeR) model.parts.kneeR.rotation.x = Math.max(0, swing) * amount * 0.72
      if (model.parts.ankleL) model.parts.ankleL.rotation.x = -swing * amount * 0.18
      if (model.parts.ankleR) model.parts.ankleR.rotation.x = swing * amount * 0.18
      if (model.parts.armL) model.parts.armL.rotation.x = -swing * amount * 0.72
      if (model.parts.armR) model.parts.armR.rotation.x = swing * amount * 0.72 + (mode === 'attack' ? -1.65 : 0)
      if (model.parts.elbowL) model.parts.elbowL.rotation.x = moving ? 0.22 + Math.max(0, swing) * amount * 0.42 : 0.08
      if (model.parts.elbowR) model.parts.elbowR.rotation.x = mode === 'attack' ? -0.8 : moving ? 0.22 + Math.max(0, -swing) * amount * 0.42 : 0.08
      if (model.parts.wristL) model.parts.wristL.rotation.x = Math.sin(t * 2.4) * 0.035
      if (model.parts.wristR) model.parts.wristR.rotation.x = mode === 'attack' ? -0.25 : Math.sin(t * 2.4 + 0.5) * 0.035
      if (model.parts.headBone) {
        model.parts.headBone.rotation.y = Math.sin(t * 1.15) * 0.035
        model.parts.headBone.rotation.x = mode === 'jump' ? -0.12 : 0
      }
      if (model.parts.tailL) model.parts.tailL.rotation.z = Math.sin(t * (moving ? 5 : 2)) * (moving ? 0.16 : 0.055)
      if (model.parts.tailR) model.parts.tailR.rotation.z = -Math.sin(t * (moving ? 5 : 2) + 0.45) * (moving ? 0.16 : 0.055)
      if (model.parts.capeL) model.parts.capeL.rotation.z = -0.12 + Math.sin(t * 2.2) * (moving ? 0.13 : 0.045)
      if (model.parts.capeR) model.parts.capeR.rotation.z = 0.12 - Math.sin(t * 2.2 + 0.5) * (moving ? 0.13 : 0.045)
      if (mode === 'jump') char.position.y = Math.abs(Math.sin(t * 3.2)) * 0.32
      else char.position.y = Math.sin(t * 1.8) * 0.018
      ring.rotation.z = t * 0.6
      ring.material.opacity = 0.6 + Math.sin(t * 2.4) * 0.25
      renderer.render(scene, cam)
    }
    resize()
    window.addEventListener('resize', resize)
    tick()

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      canvas.removeEventListener('pointerdown', onPointerDown)
      canvas.removeEventListener('pointermove', onPointerMove)
      canvas.removeEventListener('pointerup', onPointerUp)
      canvas.removeEventListener('pointercancel', onPointerUp)
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose()
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose())
      })
      renderer.dispose()
    }
  }, [cls])

  const start = async () => {
    const nm = name.trim()
    if (nm.length < 2) return setErr('Tên nhân vật tối thiểu 2 ký tự')
    if (!user?.id) return setErr('Chưa đăng nhập')
    setBusy(true)
    setErr('')
    try {
      const equipment = STARTER[cls]
      const inventory = [
        { uid: 's1', id: 'p_hp_s', qty: 5 },
        { uid: 's2', id: 'p_mp_s', qty: 3 },
      ]
      const payload = {
        user: user.id,
        name: nm,
        class: cls,
        level: 1,
        exp: 0,
        gold: 500,
        gems: 50,
        stats: { hp: CLASSES[cls].base.hp, mp: CLASSES[cls].base.mp, atk: CLASSES[cls].base.atk },
        equipment,
        inventory,
        quests: { active: [{ id: 'q1', progress: 0 }], completed: [], killCount: {} },
        x: 0,
        z: 16,
        guild: '',
        playtime: 0,
        online: true,
      }
      const rec = await createPlayer(payload)
      initCharacter({ ...payload, id: rec.id, quests: payload.quests })
      setScreen('game')
    } catch (ex) {
      const m = String(ex?.message || '')
      setErr(m.includes('Failed to fetch') ? 'Không kết nối được máy chủ' : m || 'Tạo nhân vật thất bại')
    } finally {
      setBusy(false)
    }
  }

  const c = CLASSES[cls]

  return (
    <div className="character-create-screen relative flex h-full w-full flex-col overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_-10%,#552070_0%,#1c0b2e_50%,#07020f_100%)]" />
      <div className="character-create-content relative z-10 mx-auto flex w-full max-w-7xl min-h-0 flex-1 flex-col px-4 py-4">
        <div className="character-create-heading mb-3 shrink-0 text-center">
          <p className="text-[10px] uppercase tracking-[0.5em] text-fuchsia-200/50">YOUR CITY · YOUR STORY</p>
          <h1 className="mt-1 font-display text-2xl font-black">
            <span className="grad-text">Tạo Công Dân Thành Phố</span>
          </h1>
        </div>

        <div className="character-create-layout grid min-h-0 flex-1 gap-4 md:grid-cols-[0.95fr_1.05fr]">
          {/* preview */}
          <div className="character-preview glass-panel relative flex min-h-[300px] min-w-0 flex-col justify-between overflow-hidden rounded-3xl p-4">
            <div className="flex items-center justify-between">
              <span className="hud-chip" style={{ borderColor: c.color + '88', color: c.color }}>
                {c.name}
              </span>
              <span className="text-[10px] text-fuchsia-100/40">Kéo để xoay · mô hình 3D</span>
            </div>
            <img
              key={'bg-' + cls}
              src={`/generated/class-${cls}.jpg`}
              alt=""
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[78%] w-full object-cover object-top opacity-45 [mask-image:linear-gradient(to_top,transparent_2%,black_45%)]"
            />
            <div ref={holderRef} className="character-preview-canvas relative z-10 min-h-[180px] w-full flex-1">
              <canvas ref={canvasRef} className="h-full w-full touch-none" />
            </div>
            <div className="relative z-20 grid grid-cols-5 gap-1.5">
              {[
                ['idle', 'Đứng'],
                ['walk', 'Đi'],
                ['run', 'Chạy'],
                ['jump', 'Nhảy'],
                ['attack', 'Đánh'],
              ].map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setPreviewMode(mode)}
                  className={`rounded-lg border px-1 py-2 text-[10px] font-bold transition ${previewMode === mode ? 'border-fuchsia-300 bg-fuchsia-500/25 text-white' : 'border-white/10 bg-black/30 text-fuchsia-100/60'}`}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="rounded-xl bg-black/25 px-3 py-2 text-[11px] leading-relaxed text-fuchsia-100/60">{c.desc}</p>
          </div>

          {/* options */}
          <div className="character-options no-scrollbar min-h-0 space-y-4 overflow-y-auto pr-1">
            <div>
              <label className="panel-title mb-2 block">Tên nhân vật</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ví dụ: Vân Yên"
                maxLength={18}
                className="w-full rounded-xl border border-fuchsia-300/25 bg-black/35 px-4 py-3 text-sm outline-none placeholder:text-fuchsia-100/30 focus:border-fuchsia-300/70 focus:shadow-[0_0_18px_-4px_rgba(220,120,255,0.7)]"
              />
            </div>

            <div>
              <label className="panel-title mb-2 block">Chọn phong cách chiến đấu</label>
              <div className="character-class-list grid gap-2.5">
                {Object.values(CLASSES).map((k) => {
                  const active = k.id === cls
                  return (
                    <button
                      key={k.id}
                      onClick={() => setCls(k.id)}
                      className={`character-class-option flex items-center gap-3 rounded-2xl border px-3.5 py-3 text-left transition ${
                        active
                          ? 'border-fuchsia-300/80 bg-gradient-to-r from-fuchsia-500/25 to-purple-600/15 shadow-[0_0_24px_-6px_rgba(230,120,255,0.8)]'
                          : 'border-white/10 bg-white/[0.03] hover:border-fuchsia-300/40'
                      }`}
                    >
                      <span
                        className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl text-xl"
                        style={{ background: `linear-gradient(135deg, ${k.color}44, ${k.color}14)`, border: `1px solid ${k.color}66` }}
                      >
                        <img src={`/generated/class-${k.id}.jpg`} alt="" className="h-full w-full object-cover object-top" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className="text-sm font-extrabold" style={{ color: k.color }}>
                            {k.name}
                          </span>
                          {active && <Check size={14} className="text-emerald-300" />}
                        </span>
                        <span className="mt-0.5 block truncate text-[11px] text-fuchsia-100/50">{k.tagline}</span>
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2 rounded-2xl border border-white/10 bg-black/25 p-3 text-center">
              {[
                ['HP', Math.round(c.base.hp)],
                ['ATK', Math.round(c.base.atk)],
                ['DEF', Math.round(c.base.def)],
                ['CRIT', Math.round(c.base.crit * 100) + '%'],
              ].map(([k, v]) => (
                <div key={k}>
                  <p className="text-[10px] uppercase tracking-widest text-fuchsia-100/40">{k}</p>
                  <p className="mt-0.5 text-sm font-bold text-fuchsia-100">{v}</p>
                </div>
              ))}
            </div>

            {err && <p className="rounded-lg bg-rose-500/15 px-3 py-2 text-xs text-rose-200">{err}</p>}

            <button onClick={start} disabled={busy} className="character-start-button btn-mystic flex w-full items-center justify-center gap-2 py-3.5 text-sm disabled:opacity-60">
              {busy ? <Loader2 size={16} className="animate-spin" /> : <ArrowRight size={16} />}
              {busy ? 'Đang tạo nhân vật...' : 'Bước vào thành phố'}
            </button>
            <p className="text-center text-[10px] text-fuchsia-100/35">
              Cần {expToLevel(1)} EXP để lên cấp 2 · Trang bị khởi đầu: {ITEMS[STARTER[cls].weapon]?.name}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
