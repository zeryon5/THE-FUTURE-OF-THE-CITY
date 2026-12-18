import { useEffect, useRef, useState } from 'react'
import { ArrowUp, Footprints, Swords, Zap, Settings2, Move, RotateCcw } from 'lucide-react'

const DEFAULTS = {
  move: { x: 5, y: 0, size: 116, opacity: 78 },
  sprint: { x: 5, y: 142, size: 58, opacity: 82 },
  jump: { x: 92, y: 76, size: 58, opacity: 82 },
  attack: { x: 5, y: 0, size: 82, opacity: 92 },
  skill1: { x: 5, y: 92, size: 58, opacity: 88 },
  skill2: { x: 5, y: 160, size: 58, opacity: 88 },
  skill3: { x: 5, y: 228, size: 58, opacity: 88 },
  skill4: { x: 5, y: 296, size: 58, opacity: 88 },
}

const clamp = (v, min, max) => Math.max(min, Math.min(max, v))

export default function MobileControls({ engineRef, onAttack }) {
  const baseRef = useRef(null)
  const joystickId = useRef(null)
  const sprintId = useRef(null)
  const dragRef = useRef(null)
  const centerRef = useRef({ x: 0, y: 0 })
  const [knob, setKnob] = useState({ x: 0, y: 0 })
  const [active, setActive] = useState(false)
  const [sprinting, setSprinting] = useState(false)
  const [editing, setEditing] = useState(false)
  const [selected, setSelected] = useState('move')
  const [layout, setLayout] = useState(() => {
    try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem('tfc-mobile-controls') || '{}') } }
    catch { return DEFAULTS }
  })
  const maxR = 43
  const saveLayout = (next) => {
    setLayout(next)
    try { localStorage.setItem('tfc-mobile-controls', JSON.stringify(next)) } catch {}
  }
  const patchControl = (key, patch) => saveLayout({ ...layout, [key]: { ...layout[key], ...patch } })

  const updateJoystick = (e) => {
    if (joystickId.current !== e.pointerId) return
    const dx = e.clientX - centerRef.current.x
    const dy = e.clientY - centerRef.current.y
    const distance = Math.hypot(dx, dy)
    const scale = distance > maxR ? maxR / distance : 1
    const x = dx * scale, y = dy * scale
    setKnob({ x, y })
    engineRef.current?.setJoystick(x / maxR, -y / maxR)
  }
  const startJoystick = (e) => {
    if (editing) return
    e.preventDefault()
    const rect = baseRef.current?.getBoundingClientRect()
    if (!rect) return
    joystickId.current = e.pointerId
    centerRef.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
    e.currentTarget.setPointerCapture?.(e.pointerId)
    setActive(true)
    const dx = e.clientX - centerRef.current.x, dy = e.clientY - centerRef.current.y
    const distance = Math.hypot(dx, dy), scale = distance > maxR ? maxR / distance : 1
    const x = dx * scale, y = dy * scale
    setKnob({ x, y })
    engineRef.current?.setJoystick(x / maxR, -y / maxR)
  }
  useEffect(() => {
    const finishPointer = (e) => {
      if (joystickId.current === e.pointerId) {
        joystickId.current = null; setActive(false); setKnob({ x: 0, y: 0 })
        engineRef.current?.setJoystick(0, 0)
      }
      if (sprintId.current === e.pointerId) {
        sprintId.current = null; setSprinting(false)
        if (engineRef.current) engineRef.current.touchSprint = false
      }
      if (dragRef.current?.id === e.pointerId) dragRef.current = null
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
    if (!eng || eng.paused || eng.dead || editing) return
    eng.keys = eng.keys || {}; eng.keys.Space = true
  }
  const startSprint = (e) => {
    if (editing) return
    e.preventDefault(); sprintId.current = e.pointerId
    e.currentTarget.setPointerCapture?.(e.pointerId)
    setSprinting(true)
    if (engineRef.current) engineRef.current.touchSprint = true
  }
  const beginDrag = (key) => (e) => {
    if (!editing) return
    e.preventDefault(); e.stopPropagation()
    dragRef.current = { id: e.pointerId, key, x: e.clientX, y: e.clientY, start: { ...layout[key] } }
    e.currentTarget.setPointerCapture?.(e.pointerId)
    setSelected(key)
  }
  const moveDrag = (e) => {
    const drag = dragRef.current
    if (!editing || !drag || drag.id !== e.pointerId) return
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y
    patchControl(drag.key, {
      x: clamp(drag.start.x - (drag.key === 'move' || drag.key === 'sprint' ? 0 : 0) + (drag.key === 'jump' ? -dx : dx), 4, window.innerWidth - 65),
      y: clamp(drag.start.y - dy, 4, window.innerHeight - 65),
    })
  }
  const posStyle = (key) => {
    const p = layout[key]
    const style = { width: p.size, height: p.size, opacity: p.opacity / 100, touchAction: 'none' }
    if (key === 'move') Object.assign(style, { left: p.x, bottom: p.y + 20 })
    else if (key === 'sprint') Object.assign(style, { right: p.x, bottom: p.y + 20 })
    else if (key === 'jump') Object.assign(style, { right: p.x, bottom: p.y + 20 })
    else if (key === 'attack') Object.assign(style, { right: p.x, bottom: p.y + 20 })
    else Object.assign(style, { right: p.x, bottom: p.y + 20 })
    return style
  }
  const buttonClass = 'pointer-events-auto absolute grid touch-none place-items-center rounded-full border text-white shadow-lg backdrop-blur-md transition active:scale-95'
  const skillColors = ['border-cyan-200/60 bg-cyan-500/30 text-cyan-100','border-violet-200/60 bg-violet-500/30 text-violet-100','border-emerald-200/60 bg-emerald-500/30 text-emerald-100','border-amber-200/60 bg-amber-500/30 text-amber-100']
  const labels = { move: 'DI CHUYỂN', sprint: 'CHẠY', jump: 'NHẢY', attack: 'ĐÁNH', skill1: 'KN 1', skill2: 'KN 2', skill3: 'KN 3', skill4: 'KN 4' }

  return (
    <div className="pointer-events-none absolute inset-0 z-[60] select-none [@media(hover:hover)_and_(pointer:fine)]:hidden" aria-label="Điều khiển nhân vật">
      <button type="button" onClick={() => setEditing((v) => !v)} className="pointer-events-auto absolute right-3 top-[104px] z-[5] grid h-10 w-10 place-items-center rounded-full border border-fuchsia-200/40 bg-[#160a2c]/80 text-fuchsia-100 shadow-lg" aria-label="Tùy chỉnh nút điều khiển">
        <Settings2 size={19} />
      </button>

      {editing && (
        <div className="pointer-events-auto absolute left-1/2 top-3 z-[70] w-[min(330px,calc(100%-24px))] -translate-x-1/2 rounded-2xl border border-fuchsia-200/30 bg-[#10091f]/95 p-3 text-white shadow-2xl backdrop-blur-xl">
          <div className="mb-2 flex items-center justify-between">
            <div><p className="text-xs font-black text-fuchsia-100">TÙY CHỈNH ĐIỀU KHIỂN</p><p className="text-[10px] text-fuchsia-100/55">Chọn nút rồi kéo để đổi vị trí</p></div>
            <button onClick={() => setEditing(false)} className="rounded-lg bg-fuchsia-500/20 px-3 py-1.5 text-xs font-bold">Xong</button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {Object.keys(DEFAULTS).map((key) => <button key={key} onClick={() => setSelected(key)} className={`rounded-lg border px-2 py-1.5 text-[10px] font-bold ${selected === key ? 'border-fuchsia-300 bg-fuchsia-500/30' : 'border-white/10 bg-white/5'}`}>{labels[key]}</button>)}
          </div>
          <div className="mt-3 space-y-2 text-[10px]">
            <label className="flex items-center justify-between gap-3">Kích thước <input aria-label="Kích thước nút" type="range" min="44" max="132" value={layout[selected].size} onChange={(e) => patchControl(selected, { size: Number(e.target.value) })} className="w-36 accent-fuchsia-400" /><b>{layout[selected].size}px</b></label>
            <label className="flex items-center justify-between gap-3">Độ trong suốt <input aria-label="Độ trong suốt nút" type="range" min="25" max="100" value={layout[selected].opacity} onChange={(e) => patchControl(selected, { opacity: Number(e.target.value) })} className="w-36 accent-fuchsia-400" /><b>{layout[selected].opacity}%</b></label>
          </div>
          <div className="mt-3 flex items-center justify-between">
            <span className="text-[9px] text-fuchsia-100/50"><Move size={12} className="mr-1 inline" /> Kéo nút trên màn hình</span>
            <button onClick={() => { saveLayout(DEFAULTS); setSelected('move') }} className="flex items-center gap-1 text-[10px] text-rose-200"><RotateCcw size={12}/> Đặt lại</button>
          </div>
        </div>
      )}

      <div ref={baseRef} onPointerDown={startJoystick} onPointerMove={updateJoystick} onPointerUp={moveDrag} onPointerMoveCapture={moveDrag}
        className={`pointer-events-auto absolute grid touch-none place-items-center rounded-full border border-fuchsia-200/45 bg-[#160a2c]/65 shadow-[inset_0_0_24px_rgba(0,0,0,.65),0_0_24px_rgba(192,80,255,.2)] backdrop-blur-md ${editing && selected === 'move' ? 'ring-2 ring-fuchsia-300' : ''}`}
        style={{ ...posStyle('move'), boxShadow: active ? '0 0 30px rgba(232,121,249,.7)' : undefined }}
        onPointerDownCapture={beginDrag('move')} aria-label="Joystick di chuyển">
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-[9px] font-black tracking-[.18em] text-fuchsia-100/35">{editing ? 'KÉO' : 'DI CHUYỂN'}</div>
        <div className="pointer-events-none absolute left-1/2 top-1/2 grid h-[52px] w-[52px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-fuchsia-100/65 bg-gradient-to-br from-fuchsia-400/90 to-violet-700/95 shadow-[0_0_18px_rgba(232,121,249,.7)]" style={{ transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))` }}><Footprints size={21} className="text-white" /></div>
      </div>

      {[
        { key: 'sprint', icon: <Zap size={22}/>, action: startSprint, color: 'border-amber-200/45 bg-[#28152c]/80' },
        { key: 'jump', icon: <ArrowUp size={22}/>, action: jump, color: 'border-sky-200/55 bg-sky-500/25' },
        { key: 'attack', icon: <Swords size={25}/>, action: (e) => { e.preventDefault(); if (!editing) onAttack?.() }, color: 'border-rose-200/75 bg-gradient-to-br from-rose-500/90 to-fuchsia-700/95' },
        ...[0,1,2,3].map((i) => ({ key: `skill${i+1}`, icon: <Zap size={20}/>, action: (e) => { e.preventDefault(); if (!editing) engineRef.current?.useSkill(i) }, color: skillColors[i] })),
      ].map(({ key, icon, action, color }) => (
        <button key={key} type="button" onPointerDown={action} onPointerDownCapture={beginDrag(key)} onPointerMove={moveDrag}
          className={`${buttonClass} ${color} ${editing && selected === key ? 'ring-2 ring-fuchsia-300' : ''}`}
          style={posStyle(key)} aria-label={labels[key]} title={labels[key]}>
          {icon}<span className="text-[8px] font-black tracking-wider">{labels[key]}</span>
        </button>
      ))}
    </div>
  )
}
