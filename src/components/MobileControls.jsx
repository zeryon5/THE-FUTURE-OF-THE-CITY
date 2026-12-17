import { useEffect, useRef, useState } from 'react'
import { ArrowUp, Footprints, Swords, Zap } from 'lucide-react'

export default function MobileControls({ engineRef, onAttack }) {
  const baseRef = useRef(null)
  const joystickId = useRef(null)
  const sprintId = useRef(null)
  const centerRef = useRef({ x: 0, y: 0 })
  const [knob, setKnob] = useState({ x: 0, y: 0 })
  const [active, setActive] = useState(false)
  const [sprinting, setSprinting] = useState(false)
  const maxR = 43

  const updateJoystick = (e) => {
    if (joystickId.current !== e.pointerId) return
    const dx = e.clientX - centerRef.current.x
    const dy = e.clientY - centerRef.current.y
    const distance = Math.hypot(dx, dy)
    const scale = distance > maxR ? maxR / distance : 1
    const x = dx * scale
    const y = dy * scale
    setKnob({ x, y })
    engineRef.current?.setJoystick(x / maxR, -y / maxR)
  }

  const startJoystick = (e) => {
    e.preventDefault()
    const rect = baseRef.current?.getBoundingClientRect()
    if (!rect) return
    joystickId.current = e.pointerId
    centerRef.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
    e.currentTarget.setPointerCapture?.(e.pointerId)
    setActive(true)
    const dx = e.clientX - centerRef.current.x
    const dy = e.clientY - centerRef.current.y
    const distance = Math.hypot(dx, dy)
    const scale = distance > maxR ? maxR / distance : 1
    const x = dx * scale
    const y = dy * scale
    setKnob({ x, y })
    engineRef.current?.setJoystick(x / maxR, -y / maxR)
  }

  useEffect(() => {
    const finishPointer = (e) => {
      if (joystickId.current === e.pointerId) {
        joystickId.current = null
        setActive(false)
        setKnob({ x: 0, y: 0 })
        engineRef.current?.setJoystick(0, 0)
      }
      if (sprintId.current === e.pointerId) {
        sprintId.current = null
        setSprinting(false)
        if (engineRef.current) engineRef.current.touchSprint = false
      }
    }
    window.addEventListener('pointerup', finishPointer)
    window.addEventListener('pointercancel', finishPointer)
    return () => {
      window.removeEventListener('pointerup', finishPointer)
      window.removeEventListener('pointercancel', finishPointer)
      engineRef.current?.setJoystick(0, 0)
      if (engineRef.current) engineRef.current.touchSprint = false
    }
  }, [engineRef])

  const jump = (e) => {
    e.preventDefault()
    const eng = engineRef.current
    if (!eng || eng.paused || eng.dead) return
    eng.keys = eng.keys || {}
    eng.keys.Space = true
  }

  const startSprint = (e) => {
    e.preventDefault()
    sprintId.current = e.pointerId
    e.currentTarget.setPointerCapture?.(e.pointerId)
    setSprinting(true)
    if (engineRef.current) engineRef.current.touchSprint = true
  }

  return (
    <div className="pointer-events-none absolute inset-0 z-[60] select-none [@media(hover:hover)_and_(pointer:fine)]:hidden" aria-label="Điều khiển nhân vật">
      {/* Joystick chuyển động 360 độ */}
      <div
        ref={baseRef}
        onPointerDown={startJoystick}
        onPointerMove={updateJoystick}
        className="pointer-events-auto absolute bottom-5 left-5 grid h-[116px] w-[116px] touch-none place-items-center rounded-full border border-fuchsia-200/45 bg-[#160a2c]/65 shadow-[inset_0_0_24px_rgba(0,0,0,.65),0_0_24px_rgba(192,80,255,.2)] backdrop-blur-md"
        style={{ boxShadow: active ? '0 0 30px rgba(232,121,249,.7)' : undefined }}
        aria-label="Joystick di chuyển"
      >
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-[9px] font-black tracking-[.18em] text-fuchsia-100/35">DI CHUYỂN</div>
        <div
          className="pointer-events-none absolute left-1/2 top-1/2 grid h-[52px] w-[52px] place-items-center rounded-full border-2 border-fuchsia-100/65 bg-gradient-to-br from-fuchsia-400/90 to-violet-700/95 shadow-[0_0_18px_rgba(232,121,249,.7)]"
          style={{ transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))` }}
        >
          <Footprints size={21} className="text-white" />
        </div>
      </div>

      {/* Chạy nhanh: giữ để chạy, thả để đi bộ */}
      <div className="pointer-events-auto absolute bottom-[142px] right-5">
        <button
          type="button"
          onPointerDown={startSprint}
          className={`grid h-[58px] w-[58px] touch-none place-items-center rounded-full border text-white shadow-lg backdrop-blur-md transition active:scale-95 ${sprinting ? 'border-amber-200 bg-amber-400/45 shadow-[0_0_24px_rgba(251,191,36,.65)]' : 'border-amber-200/45 bg-[#28152c]/80'}`}
          aria-label="Giữ để chạy nhanh"
          title="Giữ để chạy nhanh"
        >
          <Zap size={23} className="text-amber-200" />
          <span className="text-[8px] font-black tracking-wider">CHẠY</span>
        </button>
      </div>

      {/* Nhảy */}
      <div className="pointer-events-auto absolute bottom-[76px] right-[92px]">
        <button
          type="button"
          onPointerDown={jump}
          className="grid h-[58px] w-[58px] touch-none place-items-center rounded-full border border-sky-200/55 bg-sky-500/25 text-sky-100 shadow-[0_0_18px_rgba(56,189,248,.28)] backdrop-blur-md transition active:scale-95"
          aria-label="Nhảy"
          title="Nhảy"
        >
          <ArrowUp size={23} />
          <span className="text-[8px] font-black tracking-wider">NHẢY</span>
        </button>
      </div>

      {/* Tấn công */}
      <div className="pointer-events-auto absolute bottom-5 right-5">
        <button
          type="button"
          onPointerDown={(e) => { e.preventDefault(); onAttack?.() }}
          className="grid h-[82px] w-[82px] touch-none place-items-center rounded-full border-2 border-rose-200/75 bg-gradient-to-br from-rose-500/90 to-fuchsia-700/95 text-rose-50 shadow-[0_0_30px_rgba(244,63,94,.5)] transition active:scale-95"
          aria-label="Tấn công"
          title="Tấn công"
        >
          <Swords size={27} />
          <span className="text-[9px] font-black tracking-wider">TẤN CÔNG</span>
        </button>
      </div>
    </div>
  )
}
