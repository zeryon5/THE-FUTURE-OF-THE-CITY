import { useEffect, useRef, useState } from 'react'
import { ArrowUp, Zap } from 'lucide-react'

export default function MobileControls({ engineRef, onAttack }) {
  const baseRef = useRef(null)
  const [knob, setKnob] = useState({ x: 0, y: 0 })
  const [active, setActive] = useState(false)
  const idRef = useRef(null)
  const centerRef = useRef({ x: 0, y: 0 })
  const maxR = 42

  const start = (e) => {
    const el = baseRef.current
    if (!el) return
    const r = el.getBoundingClientRect()
    centerRef.current = { x: r.left + r.width / 2, y: r.top + r.height / 2 }
    idRef.current = e.pointerId
    setActive(true)
    move(e)
  }

  const move = (e) => {
    if (!active && e.type !== 'pointerdown') return
    const dx = e.clientX - centerRef.current.x
    const dy = e.clientY - centerRef.current.y
    const d = Math.hypot(dx, dy)
    const k = d > maxR ? maxR / d : 1
    const x = dx * k
    const y = dy * k
    setKnob({ x, y })
    const eng = engineRef.current
    if (eng) eng.setJoystick(x / maxR, -y / maxR)
  }

  const end = () => {
    idRef.current = null
    setActive(false)
    setKnob({ x: 0, y: 0 })
    const eng = engineRef.current
    if (eng) eng.setJoystick(0, 0)
  }

  useEffect(() => {
    const up = () => end()
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
  }, [])

  const jump = () => {
    const eng = engineRef.current
    if (!eng) return
    eng.keys = eng.keys || {}
    eng.keys.Space = true
    window.setTimeout(() => { if (eng.keys) eng.keys.Space = false }, 140)
  }

  return (
    <div className="touch-device-controls pointer-events-none absolute inset-x-0 bottom-0 z-30 select-none">
      {/* joystick */}
      <div
        ref={baseRef}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={end}
        className="pointer-events-auto absolute bottom-5 left-4 h-[118px] w-[118px] touch-none rounded-full border border-fuchsia-300/30 bg-black/35 backdrop-blur-sm"
        style={{ boxShadow: active ? '0 0 26px -4px rgba(232,121,249,.65)' : 'inset 0 0 20px rgba(0,0,0,.5)' }}
      >
        <div className="absolute inset-0 flex items-center justify-center text-[8px] tracking-[0.2em] text-fuchsia-100/25">DI CHUYỂN</div>
        <div
          className="absolute left-1/2 top-1/2 flex h-12 w-12 items-center justify-center rounded-full border border-fuchsia-200/50 bg-gradient-to-br from-fuchsia-400/70 to-purple-600/70"
          style={{ transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))`, boxShadow: '0 0 16px rgba(232,121,249,.6)' }}
        >
          <Zap size={14} className="text-white/90" />
        </div>
      </div>

      {/* jump + sprint */}
      <div className="pointer-events-auto absolute bottom-[148px] right-4 flex flex-col gap-2">
        <button
          onPointerDown={jump}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-sky-300/40 bg-sky-500/20 text-sky-200 backdrop-blur active:scale-95"
        >
          <ArrowUp size={17} />
        </button>
      </div>

      {/* attack */}
      <div className="pointer-events-auto absolute bottom-24 right-4">
        <button
          onPointerDown={(e) => {
            e.preventDefault()
            onAttack?.()
          }}
          className="flex h-[86px] w-[86px] touch-none items-center justify-center rounded-full border-2 border-amber-200/60 bg-gradient-to-br from-rose-500/85 to-fuchsia-700/85 text-[11px] font-black tracking-wide text-amber-50 shadow-[0_0_28px_-4px_rgba(244,63,94,.9)] active:scale-95"
        >
          CÔNG
        </button>
      </div>
    </div>
  )
}
