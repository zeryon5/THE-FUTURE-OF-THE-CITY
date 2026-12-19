import { useEffect, useRef, useState } from 'react'
import { ArrowUp, Footprints, Swords, Zap, Settings2, Move, RotateCcw, Save, Flame, Snowflake, Sparkles, Wind } from 'lucide-react'

const DEFAULTS = {
  move: { x: 3, y: 10, size: 122, opacity: 96 },
  sprint: { x: 24, y: 8, size: 58, opacity: 96 },
  jump: { x: 6, y: 38, size: 62, opacity: 96 },
  attack: { x: 5, y: 8, size: 108, opacity: 100 },
  skill1: { x: 20, y: 27, size: 62, opacity: 98 },
  skill2: { x: 30, y: 11, size: 62, opacity: 98 },
  skill3: { x: 13, y: 34, size: 62, opacity: 98 },
  skill4: { x: 5, y: 46, size: 62, opacity: 98 },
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
  const [autoAttack, setAutoAttack] = useState(false)
  const [editing, setEditing] = useState(false)
  const [selected, setSelected] = useState('move')
  const [layout, setLayout] = useState(() => {
    try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem('tfc-mobile-controls-v2') || '{}') } }
    catch { return DEFAULTS }
  })
  const maxR = 43
  useEffect(() => {
    if (!autoAttack) return
    const timer = setInterval(() => {
      const eng = engineRef.current
      if (!eng || eng.paused || eng.dead) return
      const nearby = eng.findTarget?.(eng.stats?.range || 4.2)
      if (nearby && eng.attackTimer <= 0) eng.attack()
    }, 520)
    return () => clearInterval(timer)
  }, [autoAttack, engineRef])
  const saveLayout = (next) => setLayout(next)
  const confirmSaveLayout = () => {
    try {
      localStorage.setItem('tfc-mobile-controls-v2', JSON.stringify(layout))
      setEditing(false)
    } catch {
      window.alert('Không thể lưu giao diện trên thiết bị này. Vui lòng thử lại.')
    }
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
    // Layout coordinates are percentages, so convert screen pixels before applying.
    // Reduced sensitivity makes fine placement much easier on touch screens.
    const dx = (e.clientX - drag.x) / Math.max(1, window.innerWidth) * 100
    const dy = (e.clientY - drag.y) / Math.max(1, window.innerHeight) * 100
    const sensitivity = 0.38
    patchControl(drag.key, {
      x: clamp(drag.start.x + (drag.key === 'move' ? dx : -dx) * sensitivity, 0, 92),
      y: clamp(drag.start.y - dy * sensitivity, 0, 88),
    })
  }
  const posStyle = (key) => {
    const p = layout[key]
    const size = key === 'move' ? 'clamp(104px, 12vw, 126px)' : key === 'attack' ? 'clamp(88px, 10vw, 112px)' : key === 'jump' ? 'clamp(56px, 6.5vw, 66px)' : key === 'sprint' ? 'clamp(52px, 6vw, 60px)' : 'clamp(54px, 6.2vw, 64px)'
    const style = { width: size, height: size, opacity: p.opacity / 100, touchAction: 'none' }
    if (key === 'move') Object.assign(style, { left: `${layout[key].x}%`, bottom: `${layout[key].y}%` })
    if (key === 'attack') Object.assign(style, { right: `${layout[key].x}%`, bottom: `${layout[key].y}%` })
    if (key === 'jump') Object.assign(style, { right: `${layout[key].x}%`, bottom: `${layout[key].y}%` })
    if (key === 'sprint') Object.assign(style, { right: `${layout[key].x}%`, bottom: `${layout[key].y}%` })
    if (key === 'skill1') Object.assign(style, { right: `${layout[key].x}%`, bottom: `${layout[key].y}%` })
    if (key === 'skill2') Object.assign(style, { right: `${layout[key].x}%`, bottom: `${layout[key].y}%` })
    if (key === 'skill3') Object.assign(style, { right: `${layout[key].x}%`, bottom: `${layout[key].y}%` })
    if (key === 'skill4') Object.assign(style, { right: `${layout[key].x}%`, bottom: `${layout[key].y}%` })
    if (editing) {
      const defaults = DEFAULTS[key]
      const scale = window.innerWidth / 100
      if (key === 'move') Object.assign(style, { left: `${p.x}%`, bottom: `${p.y}%` })
      else Object.assign(style, { right: `${p.x}%`, bottom: `${p.y}%` })
    }
    return style
  }
  const buttonClass = 'pointer-events-auto absolute grid touch-none place-items-center overflow-hidden rounded-full border-0 bg-transparent text-white shadow-[0_5px_16px_rgba(0,0,0,.34)] transition active:scale-95'
  const skillColors = ['from-[#b69a68]/35 to-[#17212b]/95 border-[#e2d4b8]/85 text-[#f1e5d0]','from-[#8793a3]/30 to-[#17212b]/95 border-[#c8d0d8]/80 text-[#e6e8e8]','from-[#8d826f]/35 to-[#17212b]/95 border-[#d8c49f]/85 text-[#eee4d2]','from-[#66788b]/35 to-[#17212b]/95 border-[#b8c5d2]/80 text-[#e0e5e9]']
  const labels = { move: 'DI CHUYỂN', sprint: 'CHẠY', jump: 'NHẢY', attack: 'ĐÁNH', skill1: 'KN 1', skill2: 'KN 2', skill3: 'KN 3', skill4: 'KN 4' }

  return (
    <div className="pointer-events-none absolute inset-0 z-[60] select-none" aria-label="Điều khiển nhân vật">
      <button type="button" onClick={() => setAutoAttack(v => !v)} className={`pointer-events-auto absolute right-4 bottom-[22%] z-[6] flex items-center gap-1.5 rounded-full border px-3 py-2 text-[10px] font-black shadow-lg ${autoAttack ? 'border-[#e2d4b8] bg-[#b69a68]/35 text-[#fff2d7]' : 'border-[#b8aa91]/55 bg-[#18212b]/95 text-[#e2d4b8]'}`} aria-pressed={autoAttack}><Swords size={14}/> AUTO {autoAttack ? 'BẬT' : 'TẮT'}</button>
      <button type="button" onClick={() => setEditing((v) => !v)} className="pointer-events-auto absolute right-3 top-[104px] z-[5] grid h-10 w-10 place-items-center rounded-full border border-[#b8aa91]/55 bg-[#18212b]/95 text-[#e2d4b8] shadow-lg" aria-label="Tùy chỉnh nút điều khiển">
        <Settings2 size={19} />
      </button>

      {editing && (
        <div className="pointer-events-auto absolute left-1/2 top-3 z-[70] w-[min(330px,calc(100%-24px))] -translate-x-1/2 rounded-2xl border border-[#b8aa91]/55 bg-[#18212b]/96 p-3 text-white shadow-2xl backdrop-blur-xl">
          <div className="mb-2 flex items-center justify-between">
            <div><p className="text-xs font-black text-fuchsia-100">TÙY CHỈNH ĐIỀU KHIỂN</p><p className="text-[10px] text-[#c8c2b7]/65">Chọn nút rồi kéo để đổi vị trí</p></div>
            <button onClick={confirmSaveLayout} className="flex items-center gap-1.5 rounded-lg border border-[#b8aa91]/65 bg-[#b69a68]/20 px-3 py-1.5 text-xs font-black text-[#f1e5d0] shadow-[0_3px_10px_rgba(0,0,0,.25)]"><Save size={13}/> Lưu giao diện</button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {Object.keys(DEFAULTS).map((key) => <button key={key} onClick={() => setSelected(key)} className={`rounded-lg border px-2 py-1.5 text-[10px] font-bold ${selected === key ? 'border-[#e2d4b8] bg-[#b69a68]/30' : 'border-white/10 bg-white/5'}`}>{labels[key]}</button>)}
          </div>
          <div className="mt-3 space-y-2 text-[10px]">
            <label className="flex items-center justify-between gap-3">Kích thước <input aria-label="Kích thước nút" type="range" min="44" max="132" value={layout[selected].size} onChange={(e) => patchControl(selected, { size: Number(e.target.value) })} className="w-36 accent-[#b69a68]" /><b>{layout[selected].size}px</b></label>
            <label className="flex items-center justify-between gap-3">Độ trong suốt <input aria-label="Độ trong suốt nút" type="range" min="25" max="100" value={layout[selected].opacity} onChange={(e) => patchControl(selected, { opacity: Number(e.target.value) })} className="w-36 accent-[#b69a68]" /><b>{layout[selected].opacity}%</b></label>
          </div>
          <div className="mt-3 flex items-center justify-between">
            <span className="text-[9px] text-[#c8c2b7]/65"><Move size={12} className="mr-1 inline" /> Kéo nút, sau đó nhấn Lưu giao diện</span>
            <button onClick={() => { setLayout(DEFAULTS); setSelected('move') }} className="flex items-center gap-1 text-[10px] text-[#d8c49f]"><RotateCcw size={12}/> Đặt lại</button>
          </div>
        </div>
      )}

      <div ref={baseRef} onPointerDown={startJoystick} onPointerMove={updateJoystick}
        className={`pointer-events-auto absolute grid touch-none place-items-center rounded-full border-0 bg-transparent shadow-[0_5px_16px_rgba(0,0,0,.32)] ${editing && selected === 'move' ? 'ring-2 ring-white' : ''}`}
        style={{ ...posStyle('move'), boxShadow: active ? '0 0 22px rgba(196,173,131,.42)' : undefined }}
        onPointerDownCapture={beginDrag('move')} onPointerMoveCapture={moveDrag} aria-label="Joystick di chuyển">
        <img src="/images/joystick-midnight-champagne.svg" alt="" draggable="false" className="pointer-events-none absolute inset-0 h-full w-full rounded-full object-cover" style={{filter:"sepia(.78) saturate(.82) hue-rotate(350deg) brightness(1.04) contrast(1.04)"}}/>
        {(active || editing) && <div className="pointer-events-none absolute left-1/2 top-1/2 grid h-[42%] w-[42%] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-[#e2d4b8]/90 bg-gradient-to-br from-[#e2d4b8]/85 to-[#7e8495]/90 shadow-[0_4px_14px_rgba(196,173,131,.42)]" style={{ transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))` }}><span className="text-[8px] font-black text-white">{editing?'KÉO':''}</span></div>}
      </div>

      {[
        { key: 'sprint', icon: <Wind size={25}/>, action: startSprint, color: 'from-[#b69a68]/35 to-[#17212b]/95 border-[#e2d4b8]/80', size: 'sm' },
        { key: 'jump', icon: <ArrowUp size={29}/>, action: jump, color: 'from-[#8793a3]/35 to-[#17212b]/95 border-[#d9e0e7]/85', size: 'sm' },
        { key: 'attack', icon: <Swords size={48}/>, action: (e) => { e.preventDefault(); if (!editing) onAttack?.() }, color: 'from-[#d0b27e]/90 via-[#a98b5e]/95 to-[#263342] border-[#f0dfbf]', size: 'attack' },
        ...[
          {imageIndex:0,name:'KN 1'},
          {imageIndex:1,name:'KN 2'},
          {imageIndex:2,name:'KN 3'},
          {imageIndex:3,name:'KN 4'},
        ].map((sk,i) => ({ key:`skill${i+1}`, imageIndex:sk.imageIndex, action:(e)=>{e.preventDefault();if(!editing)engineRef.current?.useSkill(i)}, color:skillColors[i], size:'skill', label:sk.name })),
      ].map(({ key, icon, action, color, size, label }) => (
        <button key={key} type="button" onPointerDown={action} onPointerDownCapture={beginDrag(key)} onPointerMove={moveDrag}
          className={`${buttonClass} ${color} ${editing && selected === key ? 'ring-2 ring-white' : ''} `}
          style={posStyle(key)} aria-label={labels[key]} title={labels[key]}>
          {key.startsWith('skill') ? <><img src={key === 'skill1' ? '/images/skill-icons.webp' : (key === 'skill4' ? '/images/skill4.svg' : `/images/skill${key.slice(-1)}.webp`)} alt="" draggable="false" className="pointer-events-none absolute inset-0 h-full w-full rounded-full object-cover" style={{filter:"sepia(.82) saturate(.78) hue-rotate(350deg) brightness(1.04) contrast(1.05)"}}/>{key === 'skill1' && <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-full bg-no-repeat" style={{backgroundImage:'url(/images/skill-icons.webp)',backgroundSize:'400% 100%',backgroundPosition:'0% center'}}/>}<span className="pointer-events-none absolute inset-[2px] rounded-full border-2 border-[#e2d4b8]/90 shadow-[0_3px_10px_rgba(0,0,0,.45),inset_0_0_10px_rgba(226,212,184,.18)]"/></> : key==='attack' ? <img src="/images/attack-reference.webp" alt="" draggable="false" className="pointer-events-none absolute inset-0 h-full w-full rounded-full object-cover" style={{filter:"sepia(.82) saturate(.78) hue-rotate(350deg) brightness(1.04) contrast(1.05)"}}/> : <>{icon}<span className={'mt-0.5 font-black tracking-wider '+(size==='attack'?'text-[12px]':'text-[9px]')}>{label || labels[key]}</span></>}
        </button>
      ))}
    </div>
  )
}
