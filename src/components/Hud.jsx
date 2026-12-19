import { useEffect, useState } from 'react'
import { useGame } from '../lib/store'
import { CLASSES, QUESTS, SKILLS, expToLevel } from '../data/gameData'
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
  Store,
  BookOpen,
  Scroll,
  Shield,
  Crown,
  Crosshair,
  RefreshCw,
  Plus,
  Mic,
  Send,
  FlaskConical,
  Heart,
  CalendarDays,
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
  const [chatDraft, setChatDraft] = useState('')
  const [questTab, setQuestTab] = useState('quest')
  const cls = CLASSES[s.cls] || CLASSES.swordsman
  const skills = (cls.skills || []).map((id) => SKILLS[id]).filter(Boolean)
  const hpPct = Math.max(0, Math.min(100, (s.hp / (s.maxHp || 1)) * 100))
  const mpPct = Math.max(0, Math.min(100, (s.mp / (s.maxMp || 1)) * 100))
  const expNeed = Math.max(1, expToLevel(s.level))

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
      {/* ---------- Compact ornate MMORPG player status ---------- */}
      <div className="absolute left-2 top-2 h-[104px] w-[344px] origin-top-left scale-50 sm:left-4 sm:top-3">
        <div aria-hidden="true" className="absolute -inset-1 rounded-[30px] border-2 border-fuchsia-200/80 bg-[radial-gradient(ellipse_at_12%_50%,rgba(217,70,239,.38),transparent_35%),radial-gradient(ellipse_at_88%_8%,rgba(236,72,153,.28),transparent_35%),linear-gradient(110deg,rgba(28,5,43,.96),rgba(52,13,76,.94)_55%,rgba(24,5,39,.97))] shadow-[0_0_18px_rgba(217,70,239,.7),inset_0_0_18px_rgba(216,180,254,.22)]" />
        <div className="relative z-20 flex h-full w-full items-center">
        <div className="relative z-20 h-[76px] w-[76px] shrink-0">
          <button type="button" title="Tải ảnh đại diện" aria-label="Tải ảnh đại diện người chơi"
            onClick={() => onPanel('char')}
            className="pointer-events-auto group absolute inset-0 overflow-hidden rounded-full border-[3px] border-fuchsia-100 bg-gradient-to-br from-fuchsia-100 via-purple-500 to-[#17051f] p-[3px] shadow-[0_0_0_2px_rgba(255,255,255,.38),0_0_13px_rgba(232,121,249,1),0_0_25px_rgba(168,85,247,.8)]">
            <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-[#160b25]">
              {playerAvatar ? <img src={playerAvatar} alt="Ảnh đại diện" className="h-full w-full rounded-full object-cover" /> : <img src="/images/player-portrait.webp" alt="Ảnh đại diện mặc định" className="h-full w-full rounded-full object-cover" />}
            </span>
            <span className="absolute inset-x-0 bottom-0 flex h-5 items-center justify-center bg-black/65 text-white opacity-0 transition group-hover:opacity-100"><Camera size={12}/></span>
          </button>
          <span className="pointer-events-none absolute -bottom-[5px] left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded-full border border-amber-100 bg-gradient-to-r from-amber-300 via-yellow-400 to-orange-500 px-2.5 py-[2px] text-[8px] font-black leading-none text-[#351600] shadow-[0_0_9px_rgba(251,191,36,.75)]">VIP 0</span>
        </div>
        <div className="relative -ml-3 min-w-0 w-[calc(100%-64px)] max-w-[280px] overflow-hidden rounded-r-[18px] border border-fuchsia-300/80 bg-[radial-gradient(circle_at_92%_8%,rgba(236,72,153,.34),transparent_24%),radial-gradient(circle_at_70%_100%,rgba(168,85,247,.30),transparent_36%),linear-gradient(100deg,rgba(28,5,43,.98),rgba(43,9,63,.95)_55%,rgba(24,5,39,.98))] px-2 py-1.5 pl-3 shadow-[0_0_15px_rgba(217,70,239,.48),inset_0_0_16px_rgba(216,180,254,.15)]">
          <div className="mb-1 flex min-w-0 items-baseline gap-1">
            <span className="shrink-0 text-[11px] font-black text-white">Lv.{s.level}</span>
            <p className="min-w-0 truncate text-[12px] font-black text-white">{s.name}</p>
            <span className="shrink-0 truncate text-[10px] font-bold text-fuchsia-300">{cls.name}</span>
          </div>
          <div className="relative h-[21px] overflow-hidden border border-rose-100/90 bg-[#16051e] shadow-[0_0_8px_rgba(255,50,120,.55)]" style={{clipPath:'polygon(0 0,96% 0,100% 50%,96% 100%,0 100%,2% 50%)'}}>
            <div className="h-full bg-gradient-to-r from-rose-700 via-rose-500 to-orange-300" style={{width:`${hpPct}%`}}/>
            <span className="absolute inset-0 text-center text-[12px] font-black leading-[19px] text-white">{Math.ceil(s.hp).toLocaleString('vi-VN')} / {Math.round(s.maxHp).toLocaleString('vi-VN')}</span>
          </div>
          <div className="relative mt-1 h-[19px] overflow-hidden border border-cyan-100/90 bg-[#06152c] shadow-[0_0_8px_rgba(34,211,238,.45)]" style={{clipPath:'polygon(0 0,96% 0,100% 50%,96% 100%,0 100%,2% 50%)'}}>
            <div className="h-full bg-gradient-to-r from-blue-700 to-cyan-300" style={{width:`${mpPct}%`}}/>
            <span className="absolute inset-0 text-center text-[11px] font-black leading-[17px] text-white">{Math.ceil(s.mp).toLocaleString('vi-VN')} / {Math.round(s.maxMp).toLocaleString('vi-VN')}</span>
          </div>
          <div className="mt-1 flex items-center justify-between gap-1 text-[13px] font-black text-amber-200">
            <span className="whitespace-nowrap" style={{textShadow:'0 0 7px rgba(251,191,36,.7)'}}>Lực Chiến: {Math.round(s.atk + s.def * 2 + s.maxHp * .35).toLocaleString('vi-VN')}</span>
            <span className="h-[4px] w-[22%] shrink-0 overflow-hidden rounded-full bg-black/70"><span className="block h-full rounded-full bg-gradient-to-r from-yellow-300 to-amber-500" style={{width:`${Math.min(100,(s.exp/expNeed)*100)}%`}}/></span>
          </div>
        </div>
        </div>
      </div>
      {/* Game title and clock */}
      <div className="absolute left-1/2 top-1 -translate-x-1/2 text-center">
        <div className="font-black italic leading-none tracking-tight text-white" style={{fontSize:'clamp(12px,1.8vw,25px)',textShadow:'0 0 8px #d946ef,0 0 22px #9333ea'}}>THE FUTURE<br/>OF THE CITY</div>
        <div className="mt-1 whitespace-nowrap font-mono text-[10px] font-black text-cyan-100 sm:text-sm" style={{textShadow:'0 0 10px rgba(96,210,255,.8)'}}>{vnTime} <span className="text-[8px] text-fuchsia-200/70">VN · {dayLabel}</span></div>
      </div>

      {/* Main menu: placed directly below the minimap in two compact rows */}
      <div className="pointer-events-auto absolute right-2 top-[112px] z-30 grid w-[126px] grid-cols-3 gap-x-1 gap-y-1 sm:right-4 sm:top-[142px] sm:w-[148px] sm:gap-x-1.5 sm:gap-y-1.5">
        {[
          ['shop',Store,'Shop'],['bag',Backpack,'Túi'],['skill',BookOpen,'Kỹ năng'],
          ['quest',Scroll,'Nhiệm vụ'],['guild',Users,'Hảo hữu'],['guild',Shield,'Bang']
        ].map(([key,Icon,label])=>(
          <button key={label} type="button" onClick={()=>onPanel(key)} className="group flex min-w-0 flex-col items-center justify-center gap-0 text-[7px] font-bold leading-tight text-fuchsia-50 transition hover:-translate-y-0.5 hover:text-white sm:text-[8px]">
            <span className="grid h-7 w-7 place-items-center rounded-full border border-fuchsia-300/70 bg-[#220b3e]/85 text-fuchsia-100 shadow-[0_0_9px_rgba(192,80,255,.45),inset_0_0_7px_rgba(216,180,254,.16)] group-hover:bg-fuchsia-500/40 sm:h-8 sm:w-8"><Icon size={14}/></span>
            <span className="whitespace-nowrap">{label}</span>
          </button>
        ))}
      </div>

      {/* Top right currencies and network */}
      <div className="absolute left-2 bottom-2 flex flex-col items-start gap-1 sm:left-3 sm:bottom-3">
        <div className="flex gap-1">
          <span className="hud-chip gap-1 text-amber-200"><Coins size={11}/>{s.gold.toLocaleString('vi-VN')}</span>
          <span className="hud-chip gap-1 text-sky-200"><Gem size={11}/>{s.gems}</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="rounded-md border border-emerald-300/30 bg-black/45 px-1.5 py-0.5 text-[8px] text-emerald-200"><Wifi size={9} className="inline"/> {s.onlineCount}</span>
          <span className="rounded-md border border-fuchsia-300/25 bg-black/45 px-1.5 py-0.5 text-[8px] text-fuchsia-200/80">{fps} FPS</span>
          <button onClick={()=>onPanel('settings')} className="pointer-events-auto grid h-6 w-6 place-items-center rounded-full border border-fuchsia-200/30 bg-[#18082b]/80 text-fuchsia-100"><Cog size={12}/></button>
        </div>
      </div>

      {/* ---------- target bar ---------- */}
      {target && target.hp > 0 && (
        <div className="absolute left-1/2 top-[112px] w-[240px] -translate-x-1/2 sm:w-[260px]">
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

      {/* Compact square mission panel inspired by reference UI */}
      <div className="pointer-events-auto absolute left-3 top-[132px] z-20 w-[min(42vw,220px)] overflow-visible sm:left-4 sm:top-[132px] sm:w-[min(17vw,210px)]">
        <div className="relative overflow-hidden rounded-[3px] border border-fuchsia-300/80 bg-gradient-to-br from-[#32104f]/95 via-[#190927]/95 to-[#10051e]/95 shadow-[0_0_20px_rgba(192,80,255,.32),inset_0_0_22px_rgba(168,85,247,.12)] backdrop-blur-md">
          <div className="flex h-[24px] border-b border-fuchsia-300/70 bg-gradient-to-r from-[#8425b5]/90 to-[#35106e]/95">
            <button onClick={()=>setQuestTab('quest')} className={`flex-1 rounded-none text-[10px] font-black sm:text-[10px] ${questTab==='quest'?'bg-gradient-to-r from-fuchsia-500/85 to-violet-600/85 text-white shadow-[inset_0_-2px_0_rgba(255,255,255,.45)]':'text-fuchsia-100/65'}`}>Nhiệm Vụ</button>
            <button onClick={()=>setQuestTab('team')} className={`flex-1 border-l border-fuchsia-200/35 text-[11px] font-black sm:text-xs ${questTab==='team'?'bg-gradient-to-r from-fuchsia-500/70 to-violet-600/75 text-white':'text-fuchsia-100/65'}`}>Tổ Đội</button>
          </div>
          <div className="px-1.5 py-0.5">
            {questTab==='quest' ? <>
              {[
                {id:activeQuest[0]?.id||'main',name:activeQuest[0]?.def?.name||'Diệt Quái Bóng Tối',desc:activeQuest[0]? `Tiến độ nhiệm vụ (${activeQuest[0].progress}/${activeQuest[0].def.need})`:'Tiêu diệt Quái Hư Không (0/50)',Icon:Target,tag:'[Chính]',pct:activeQuest[0]?Math.min(100,activeQuest[0].progress/activeQuest[0].def.need*100):0},
                {id:activeQuest[1]?.id||'collect',name:activeQuest[1]?.def?.name||'Thu Thập Nguyên Liệu',desc:activeQuest[1]? `Tiến độ nhiệm vụ (${activeQuest[1].progress}/${activeQuest[1].def.need})`:'Thu thập Tinh Thạch (0/20)',Icon:Gem,tag:'[Phụ]',pct:activeQuest[1]?Math.min(100,activeQuest[1].progress/activeQuest[1].def.need*100):0},
                {id:'daily',name:'Nhiệm Vụ Dã Ngoại',desc:'Hoàn thành 3 nhiệm vụ (0/3)',Icon:CalendarDays,tag:'[Ngày]',pct:0}
              ].map((q,i)=>(
                <div key={q.id} className={`flex min-h-[31px] items-center gap-1 ${i<2?'border-b border-fuchsia-300/15':''}`}>
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-md border border-fuchsia-300/55 bg-gradient-to-br from-fuchsia-500/20 to-violet-700/20 text-fuchsia-200 shadow-[0_0_10px_rgba(192,80,255,.22)]"><q.Icon size={12}/></span>
                  <div className="min-w-0 flex-1 py-1">
                    <p className="truncate text-[8px] font-black text-white sm:text-[9px]"><span className="text-amber-300">{q.tag}</span> {q.name}</p>
                    <p className="truncate text-[7px] text-fuchsia-50/85 sm:text-[8px]">{q.desc}</p>
                    <div className="mt-0.5 h-[2px] overflow-hidden rounded-full bg-black/60"><div className="h-full rounded-full bg-gradient-to-r from-fuchsia-400 to-cyan-300" style={{width:`${q.pct}%`}}/></div>
                  </div>
                </div>
              ))}
            </> : <div className="flex min-h-[96px] items-center gap-2 text-[11px] text-fuchsia-100/80"><Users size={22}/> Chưa có thành viên trong tổ đội <button onClick={()=>onPanel('guild')} className="ml-auto rounded-full border border-fuchsia-300/50 px-3 py-1 text-fuchsia-100">+</button></div>}
          </div>
        </div>
        <button onClick={()=>onPanel('quest')} aria-label="Mở danh sách nhiệm vụ" className="absolute -right-3 top-[38%] grid h-8 w-6 place-items-center rounded-r-full border border-l-0 border-fuchsia-300/70 bg-[#35105f]/95 text-2xl text-fuchsia-100 shadow-[0_0_14px_rgba(192,80,255,.55)]">›</button>
      </div>

      {/* Minimap top right */}
      <div className="absolute right-2 top-2 flex flex-col items-end gap-1 sm:right-4 sm:top-3">
        <Minimap engineRef={engineRef} region={region}/>
        <span className="rounded-full border border-fuchsia-300/40 bg-[#18082b]/85 px-3 py-1 text-[9px] font-bold text-white shadow-[0_0_12px_rgba(192,80,255,.3)]">{region}</span>
      </div>

      {/* Bottom quick inventory, party and world chat */}
      <div className="pointer-events-auto absolute bottom-3 left-1/2 flex w-[min(420px,42vw)] -translate-x-1/2 flex-col items-center gap-1 sm:bottom-2">
        <div className="flex items-center justify-center gap-2">
          <button onClick={()=>onPanel('guild')} className="grid h-9 w-9 place-items-center rounded-full border border-fuchsia-300/70 bg-[#210b3b]/85 text-fuchsia-100 shadow-[0_0_12px_rgba(192,80,255,.4)]"><Users size={17}/></button>
          {[0,1].map(i=><button key={i} onClick={()=>onPanel('bag')} className="grid h-9 w-9 place-items-center rounded-full border border-fuchsia-300/60 bg-[#160824]/85 text-fuchsia-100"><Plus size={17}/></button>)}
          {['🧪','🧴','🍲'].map((it,i)=><button key={i} onClick={()=>onPanel('bag')} className="relative grid h-9 w-9 place-items-center rounded-full border border-fuchsia-300/60 bg-[#160824]/85 text-lg">{it}<span className="absolute -bottom-1 -right-1 rounded-full bg-black px-1 text-[8px] font-black text-white">99</span></button>)}
          <button onClick={()=>onPanel('bag')} className="grid h-9 w-9 place-items-center rounded-full border border-fuchsia-300/60 bg-[#160824]/85 text-fuchsia-100"><RefreshCw size={15}/></button>
        </div>
        <form onSubmit={(e)=>{e.preventDefault();onPanel('chat')}} className="flex h-8 w-full items-center gap-1.5 rounded-xl border border-[#b8aa91]/35 bg-[#18212b]/95 px-1.5 py-0.5 shadow-[0_5px_16px_rgba(0,0,0,.24)] backdrop-blur-md">
          <button type="button" onClick={()=>onPanel('chat')} className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-[#c4ad83]/15 text-[#e2d4b8]"><MessageCircle size={13}/></button>
          <span className="shrink-0 rounded-md bg-[#c4ad83]/15 px-1.5 py-0.5 text-[8px] font-bold text-[#e2d4b8]">Thế Giới</span>
          <input value={chatDraft} onChange={e=>setChatDraft(e.target.value)} readOnly placeholder="Trò chuyện thế giới · Nhấn để mở khung chat" className="min-w-0 flex-1 bg-transparent text-[9px] text-[#f0eee8] outline-none placeholder:text-[#b8c0c9]/65"/>
          <button type="submit" className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-[#b69a68] text-[#17212b]"><Send size={12}/></button>
        </form>
      </div>


    </div>
  )
}
