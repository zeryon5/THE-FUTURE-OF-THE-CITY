import { useEffect, useState } from 'react'
import { useGame } from '../lib/store'
import { CLASSES, QUESTS, SKILLS } from '../data/gameData'
import Minimap from './Minimap'
import {
  User,
  Backpack,
  ScrollText,
  Sparkles,
  ShoppingBag,
  Users,
  MessageCircle,
  Map as MapIcon,
  ShieldCheck,
  Settings as Cog,
  Coins,
  Gem,
  Wifi,
  Swords,
  ChevronRight,
  Target,
  Camera,
} from 'lucide-react'

const RAIL = [
  ['char', User, 'Nhân vật'],
  ['bag', Backpack, 'Túi đồ'],
  ['quest', ScrollText, 'Nhiệm vụ'],
  ['skill', Sparkles, 'Kỹ năng'],
  ['shop', ShoppingBag, 'Cửa hàng'],
  ['guild', Users, 'Bang hội'],
  ['chat', MessageCircle, 'Trò chuyện'],
  ['map', MapIcon, 'Bản đồ'],
  ['admin', ShieldCheck, 'Quản trị'],
  ['settings', Cog, 'Cài đặt'],
]

export default function Hud({ engineRef, onPanel, onAttack, target, fps, region }) {
  const s = useGame()
  const [cds, setCds] = useState([0, 0, 0, 0])
  const [playerAvatar, setPlayerAvatar] = useState(() => { try { return localStorage.getItem('tfotc-player-avatar') || '' } catch { return '' } })
  const [vnTime, setVnTime] = useState(() => new Date().toLocaleTimeString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour12: false }))
  const [dayLabel, setDayLabel] = useState('')
  const cls = CLASSES[s.cls] || CLASSES.swordsman
  const skills = (cls.skills || []).map((id) => SKILLS[id]).filter(Boolean)
  const hpPct = Math.max(0, Math.min(100, (s.hp / (s.maxHp || 1)) * 100))
  const mpPct = Math.max(0, Math.min(100, (s.mp / (s.maxMp || 1)) * 100))
  const expNeed = Math.max(1, Math.round(80 * Math.pow(s.level, 1.6)))

  useEffect(() => {
    const updateClock = () => {
      const now = new Date()
      const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now)
      const minutes = Number(parts.find((p) => p.type === 'hour')?.value || 0) * 60 + Number(parts.find((p) => p.type === 'minute')?.value || 0)
      setVnTime(new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).format(now))
      setDayLabel(minutes < 330 ? 'ĐÊM' : minutes < 780 ? 'BAN NGÀY' : minutes < 1060 ? 'TRỜI MÁT' : 'HOÀNG HÔN')
    }
    updateClock()
    const clockTimer = setInterval(updateClock, 1000)
    return () => clearInterval(clockTimer)
  }, [])

  useEffect(() => {
    const t = setInterval(() => {
      const eng = engineRef.current
      if (eng) setCds([0, 1, 2, 3].map((i) => Math.max(0, eng.cds[i] || 0)))
    }, 120)
    return () => clearInterval(t)
  }, [engineRef])

  const activeQuest = s.quests
    .map((q) => ({ ...q, def: QUESTS.find((d) => d.id === q.id) }))
    .filter((q) => q.def)
    .slice(0, 2)

  const lastChat = s.chatLog.filter((m) => m.channel === 'world').slice(-3)

  return (
    <div className="pointer-events-none absolute inset-0 z-20 select-none">
      {/* ---------- top left: player card ---------- */}
      <div className="absolute left-3 top-3 flex items-center gap-2.5">
        <div className="relative shrink-0">
          <button
            type="button"
            title="Tải ảnh đại diện"
            aria-label="Tải ảnh đại diện người chơi"
            onClick={() => document.getElementById('tfotc-avatar-upload')?.click()}
            className="pointer-events-auto group relative h-[58px] w-[58px] overflow-hidden rounded-full border-[3px] border-amber-200/90 bg-gradient-to-br from-fuchsia-400 via-purple-700 to-[#120820] p-[2px] shadow-[0_0_0_2px_rgba(255,255,255,.22),0_0_22px_rgba(245,158,11,.45)] sm:h-[68px] sm:w-[68px]"
          >
            <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-[#160b25]">
              {playerAvatar ? (
                <img src={playerAvatar} alt="Ảnh đại diện người chơi" className="h-full w-full rounded-full object-cover" />
              ) : (
                <span className="text-[25px] font-black" style={{ color: cls.color }}>
                  {s.name?.trim()?.charAt(0)?.toUpperCase() || 'P'}
                </span>
              )}
            </span>
            <span className="absolute inset-x-0 bottom-0 flex h-5 items-center justify-center bg-black/65 text-white/90 opacity-0 transition group-hover:opacity-100">
              <Camera size={11} />
            </span>
          </button>
          <input
            id="tfotc-avatar-upload"
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (!file) return
              if (!file.type.startsWith('image/')) { e.target.value = ''; return }
              if (file.size > 1500000) { window.alert('Ảnh đại diện tối đa 1,5 MB.'); e.target.value = ''; return }
              const reader = new FileReader()
              reader.onload = () => {
                const value = String(reader.result || '')
                try { localStorage.setItem('tfotc-player-avatar', value); setPlayerAvatar(value) }
                catch { window.alert('Không thể lưu ảnh. Vui lòng chọn ảnh nhỏ hơn.'); }
                e.target.value = ''
              }
              reader.readAsDataURL(file)
            }}
          />
          <span className="pointer-events-none absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full border border-amber-100/70 bg-gradient-to-r from-amber-300 to-orange-500 px-2 text-[9px] font-black leading-[15px] text-[#2a1500] shadow">
            Lv.{s.level}
          </span>
        </div>
        <div className="w-[176px] sm:w-[218px]">
          <div className="mb-1 flex items-baseline gap-1.5">
            <p className="max-w-[120px] truncate text-xs font-black text-fuchsia-50 sm:text-sm">{s.name}</p>
            <span className="text-[9px] font-bold" style={{ color: cls.color }}>
              {cls.name}
            </span>
          </div>
          <div className="h-[9px] overflow-hidden rounded-full border border-black/60 bg-black/60">
            <div className="h-full rounded-full bg-gradient-to-r from-rose-600 via-rose-400 to-rose-300 transition-all duration-200" style={{ width: `${hpPct}%` }} />
          </div>
          <p className="mt-0.5 text-[9px] font-bold text-rose-200/80">
            {Math.ceil(s.hp)} / {Math.round(s.maxHp)}
          </p>
          <div className="mt-[3px] h-[7px] overflow-hidden rounded-full border border-black/60 bg-black/60">
            <div className="h-full rounded-full bg-gradient-to-r from-sky-600 via-sky-400 to-cyan-300 transition-all duration-200" style={{ width: `${mpPct}%` }} />
          </div>
          <div className="mt-[3px] h-[4px] overflow-hidden rounded-full bg-black/60">
            <div className="xp-bar h-full rounded-full" style={{ width: `${Math.min(100, (s.exp / expNeed) * 100)}%` }} />
          </div>
        </div>
      </div>

      {/* ---------- top right: currency ---------- */}
      <div className="absolute right-3 top-3 flex flex-col items-end gap-1.5">
        <div className="flex items-center gap-1.5">
          <span className="hud-chip gap-1 text-amber-200">
            <Coins size={11} /> {s.gold.toLocaleString('vi-VN')}
          </span>
          <span className="hud-chip gap-1 text-sky-200">
            <Gem size={11} /> {s.gems}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="hud-chip gap-1 text-emerald-200">
            <Wifi size={10} /> {s.onlineCount}
          </span>
          <span className="hud-chip text-fuchsia-200/70">{fps} FPS</span>
          <button onClick={() => onPanel('settings')} className="pointer-events-auto grid h-6 w-6 place-items-center rounded-full border border-white/15 bg-black/45 text-fuchsia-100/70 hover:text-fuchsia-50">
            <Cog size={12} />
          </button>
        </div>
      </div>

      <div className="absolute left-1/2 top-2 flex -translate-x-1/2 items-center justify-center gap-2 whitespace-nowrap text-center">
        <span className="text-[10px] font-bold tracking-[0.16em] text-cyan-100/75 sm:text-xs">{dayLabel}</span>
        <span className="font-mono text-[14px] font-black tabular-nums text-cyan-50 sm:text-base" style={{ textShadow: '0 0 12px rgba(96,210,255,.8)' }}>{vnTime}</span>
        <span className="text-[9px] font-semibold tracking-wider text-cyan-100/55">VN</span>
      </div>

      {/* ---------- target bar ---------- */}
      {target && target.hp > 0 && (
        <div className="absolute left-1/2 top-2 w-[240px] -translate-x-1/2 sm:w-[300px]">
          <div className="glass rounded-xl px-2.5 py-1.5">
            <div className="flex items-center gap-1.5">
              <Target size={11} className="text-rose-300" />
              <p className="flex-1 truncate text-[10px] font-bold text-fuchsia-50">{target.name}</p>
              <span className="text-[9px] font-bold text-amber-200">Lv.{target.lv}</span>
            </div>
            <div className="mt-1 h-[6px] overflow-hidden rounded-full bg-black/60">
              <div className="h-full rounded-full bg-gradient-to-r from-rose-600 to-rose-300" style={{ width: `${Math.max(0, (target.hp / target.maxHp) * 100)}%` }} />
            </div>
          </div>
        </div>
      )}

      {/* ---------- left rail ---------- */}
      <div className="pointer-events-auto absolute left-2 top-1/2 flex -translate-y-1/2 flex-col gap-1 sm:left-3 sm:gap-1.5">
        {RAIL.map(([key, Icon, label]) => (
          <button
            key={key}
            onClick={() => onPanel(key)}
            title={label}
            className="group relative grid h-8 w-8 place-items-center rounded-xl border border-fuchsia-300/30 bg-[#10091f]/75 text-fuchsia-100/90 shadow-[0_0_16px_-7px_rgba(232,121,249,.9)] backdrop-blur-md transition hover:border-fuchsia-300/70 hover:text-white sm:h-10 sm:w-10"
          >
            <Icon size={16} />
            {key === 'chat' && s.unreadChat > 0 && (
              <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[9px] font-black text-white">{s.unreadChat}</span>
            )}
            <span className="pointer-events-none absolute left-10 hidden whitespace-nowrap rounded-md bg-black/85 px-2 py-1 text-[9px] text-fuchsia-100/90 group-hover:block">{label}</span>
          </button>
        ))}
      </div>

      {/* ---------- quest tracker ---------- */}
      <div className="absolute left-3 top-[86px] w-[190px] space-y-1 sm:top-[96px] sm:w-[220px]">
        <p className="flex items-center gap-1 text-[9px] font-black uppercase tracking-[0.2em] text-amber-200/70">
          <ScrollText size={10} /> Nhiệm vụ
        </p>
        {activeQuest.length === 0 && (
          <div className="glass rounded-lg px-2 py-1.5 text-[9px] leading-snug text-fuchsia-100/50">Tìm Trưởng Lão ở quảng trường để nhận nhiệm vụ</div>
        )}
        {activeQuest.map(({ id, progress, def }) => (
          <div key={id} className="glass rounded-lg px-2 py-1.5">
            <p className="truncate text-[10px] font-bold text-amber-100">{def.name}</p>
            <div className="mt-1 flex items-center gap-1.5">
              <div className="h-[3px] flex-1 overflow-hidden rounded-full bg-black/60">
                <div className="h-full rounded-full bg-gradient-to-r from-amber-300 to-orange-400" style={{ width: `${Math.min(100, (progress / def.need) * 100)}%` }} />
              </div>
              <span className="text-[8px] text-amber-200/70">
                {progress}/{def.need}
              </span>
            </div>
          </div>
        ))}
        <button onClick={() => onPanel('quest')} className="pointer-events-auto flex items-center gap-0.5 text-[8px] text-fuchsia-200/50 hover:text-fuchsia-200">
          Xem tất cả <ChevronRight size={9} />
        </button>
      </div>

      {/* ---------- bottom left: minimap + chat ---------- */}
      <div className="absolute right-3 top-[86px] flex flex-col items-end gap-1.5 sm:right-4 sm:top-[96px]">
        <div className="hidden max-w-[180px] space-y-0.5 text-right sm:block">
          {lastChat.map((m) => (
            <p key={m._k || m.id} className="truncate text-[9px] leading-tight text-fuchsia-100/55">
              <span className="font-bold text-fuchsia-300/80">{m.name}</span>
              <span className="text-fuchsia-100/30">: </span>
              {m.text}
            </p>
          ))}
        </div>
        <Minimap engineRef={engineRef} region={region} />
      </div>

      {/* ---------- bottom center: skills ---------- */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2">
        <div className="pointer-events-auto flex items-end gap-2">
          {skills.map((sk, i) => {
            const cd = cds[i] || 0
            const ratio = cd > 0 ? Math.min(1, cd / (sk.cd || 3)) : 0
            return (
              <button
                key={sk.id || i}
                onClick={() => engineRef.current?.useSkill(i)}
                className="relative grid h-11 w-11 place-items-center overflow-hidden rounded-xl border text-[10px] font-black transition active:scale-95 sm:h-13 sm:w-13"
                style={{ borderColor: `${sk.color}88`, background: `radial-gradient(circle at 50% 30%, ${sk.color}33, rgba(8,3,16,.85))` }}
              >
                <span className="text-base" style={{ color: sk.color }}>
                  {['🗡️', '✨', '🔥', '❄️'][i] || '✦'}
                </span>
                <span className="absolute bottom-0.5 right-1 text-[8px] text-fuchsia-100/60">{i + 1}</span>
                {cd > 0 && (
                  <>
                    <span className="absolute inset-0 bg-black/65" style={{ clipPath: `inset(${(1 - ratio) * 100}% 0 0 0)` }} />
                    <span className="absolute inset-0 grid place-items-center text-[11px] font-black text-white/90">{cd.toFixed(1)}</span>
                  </>
                )}
              </button>
            )
          })}
          <button
            onClick={onAttack}
            className="ml-1 hidden h-14 w-14 place-items-center rounded-full border-2 border-amber-200/60 bg-gradient-to-br from-rose-500/85 to-fuchsia-700/80 text-amber-50 shadow-[0_0_24px_-4px_rgba(244,63,94,.9)] transition active:scale-95 md:grid"
          >
            <Swords size={22} />
          </button>
        </div>
        <p className="mt-1 text-center text-[8px] tracking-wide text-fuchsia-100/35">Joystick di chuyển · Kéo để xoay camera · Nhảy · 1-4 kỹ năng</p>
      </div>
    </div>
  )
}
