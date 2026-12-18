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
      {/* ---------- MMORPG top status ---------- */}
      <div className="absolute left-3 top-3 flex items-center gap-2 sm:left-4 sm:top-3 sm:gap-3">
        <div className="relative shrink-0">
          <button type="button" title="Tải ảnh đại diện" aria-label="Tải ảnh đại diện người chơi"
            onClick={() => document.getElementById('tfotc-avatar-upload')?.click()}
            className="pointer-events-auto group relative h-[64px] w-[64px] overflow-hidden rounded-full border-[3px] border-fuchsia-200 bg-gradient-to-br from-fuchsia-300 via-purple-700 to-[#120820] p-[2px] shadow-[0_0_0_2px_rgba(255,255,255,.28),0_0_24px_rgba(210,90,255,.9)] sm:h-[88px] sm:w-[88px]">
            <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-[#160b25]">
              {playerAvatar ? <img src={playerAvatar} alt="Ảnh đại diện" className="h-full w-full rounded-full object-cover" /> : <span className="text-3xl font-black" style={{color:cls.color}}>{s.name?.trim()?.charAt(0)?.toUpperCase() || 'P'}</span>}
            </span>
            <span className="absolute inset-x-0 bottom-0 flex h-5 items-center justify-center bg-black/65 text-white opacity-0 transition group-hover:opacity-100"><Camera size={12}/></span>
          </button>
          <input id="tfotc-avatar-upload" type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden"
            onChange={(e) => {
              const file=e.target.files?.[0]; if(!file)return
              if(!file.type.startsWith('image/')){e.target.value='';return}
              if(file.size>1500000){window.alert('Ảnh đại diện tối đa 1,5 MB.');e.target.value='';return}
              const reader=new FileReader()
              reader.onload=()=>{const value=String(reader.result||'');try{localStorage.setItem('tfotc-player-avatar',value);setPlayerAvatar(value)}catch{window.alert('Không thể lưu ảnh. Vui lòng chọn ảnh nhỏ hơn.')}e.target.value=''}
              reader.readAsDataURL(file)
            }}/>
          <span className="pointer-events-none absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full border border-amber-100 bg-gradient-to-r from-amber-300 to-orange-500 px-2 text-[9px] font-black leading-[15px] text-[#2a1500]">VIP 0</span>
        </div>
        <div className="w-[190px] sm:w-[270px]">
          <div className="mb-1 flex items-baseline gap-2">
            <span className="text-[10px] font-black text-fuchsia-100 sm:text-sm">Lv.{s.level}</span>
            <p className="max-w-[135px] truncate text-xs font-black text-white sm:text-base">{s.name}</p>
            <span className="truncate text-[9px] font-bold text-fuchsia-300 sm:text-xs">{cls.name}</span>
          </div>
          <div className="relative h-[13px] overflow-hidden rounded-full border border-fuchsia-200/60 bg-[#16051e] shadow-[0_0_12px_rgba(255,50,120,.3)]">
            <div className="h-full rounded-full bg-gradient-to-r from-rose-700 via-rose-500 to-orange-300" style={{width:`${hpPct}%`}}/>
            <span className="absolute inset-0 text-center text-[9px] font-black leading-[12px] text-white">{Math.ceil(s.hp).toLocaleString('vi-VN')} / {Math.round(s.maxHp).toLocaleString('vi-VN')}</span>
          </div>
          <div className="mt-1 relative h-[11px] overflow-hidden rounded-full border border-cyan-200/60 bg-[#06152c]">
            <div className="h-full rounded-full bg-gradient-to-r from-blue-700 to-cyan-300" style={{width:`${mpPct}%`}}/>
            <span className="absolute inset-0 text-center text-[8px] font-black leading-[10px] text-white">{Math.ceil(s.mp).toLocaleString('vi-VN')} / {Math.round(s.maxMp).toLocaleString('vi-VN')}</span>
          </div>
          <div className="mt-1 flex items-center justify-between text-[9px] font-bold text-amber-200 sm:text-xs">
            <span>Lực Chiến: {Math.round(s.atk + s.def * 2 + s.maxHp * .35).toLocaleString('vi-VN')}</span>
            <span className="h-[4px] w-[38%] overflow-hidden rounded-full bg-black/70"><span className="block h-full rounded-full bg-gradient-to-r from-yellow-300 to-amber-500" style={{width:`${Math.min(100,(s.exp/expNeed)*100)}%`}}/></span>
          </div>
        </div>
      </div>

      {/* Game title and clock */}
      <div className="absolute left-1/2 top-1 -translate-x-1/2 text-center">
        <div className="font-black italic leading-none tracking-tight text-white" style={{fontSize:'clamp(12px,1.8vw,25px)',textShadow:'0 0 8px #d946ef,0 0 22px #9333ea'}}>THE FUTURE<br/>OF THE CITY</div>
        <div className="mt-1 whitespace-nowrap font-mono text-[10px] font-black text-cyan-100 sm:text-sm" style={{textShadow:'0 0 10px rgba(96,210,255,.8)'}}>{vnTime} <span className="text-[8px] text-fuchsia-200/70">VN · {dayLabel}</span></div>
      </div>

      {/* Horizontal game menu like reference */}
      <div className="pointer-events-auto absolute left-1/2 top-[62px] hidden -translate-x-1/2 items-start gap-2 sm:flex">
        {[
          ['shop',Store,'Shop'],['bag',Backpack,'Túi'],['skill',BookOpen,'Kỹ Năng'],['quest',Scroll,'Nhiệm Vụ'],['guild',Users,'Hảo Hữu'],['guild',Shield,'Bang'],['settings',Cog,'Cài Đặt']
        ].map(([key,Icon,label],i)=>(
          <button key={label} onClick={()=>onPanel(key)} className="group flex w-[52px] flex-col items-center gap-1 text-[9px] font-bold text-fuchsia-50 transition hover:-translate-y-1 hover:text-white">
            <span className="grid h-10 w-10 place-items-center rounded-full border border-fuchsia-300/70 bg-[#220b3e]/75 text-fuchsia-100 shadow-[0_0_15px_rgba(192,80,255,.55),inset_0_0_12px_rgba(216,180,254,.18)] group-hover:bg-fuchsia-500/40"><Icon size={19}/></span>
            {label}
          </button>
        ))}
      </div>

      {/* Top right currencies and network */}
      <div className="absolute right-3 top-3 flex flex-col items-end gap-1 sm:right-4">
        <div className="flex gap-1">
          <span className="hud-chip gap-1 text-amber-200"><Coins size={11}/>{s.gold.toLocaleString('vi-VN')}</span>
          <span className="hud-chip gap-1 text-sky-200"><Gem size={11}/>{s.gems}</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="hud-chip gap-1 text-emerald-200"><Wifi size={10}/>{s.onlineCount}</span>
          <span className="hud-chip text-fuchsia-200/70">{fps} FPS</span>
          <button onClick={()=>onPanel('settings')} className="pointer-events-auto grid h-6 w-6 place-items-center rounded-full border border-fuchsia-200/30 bg-[#18082b]/80 text-fuchsia-100"><Cog size={12}/></button>
        </div>
      </div>

      {/* ---------- target bar ---------- */}
      {target && target.hp > 0 && (
        <div className="absolute left-1/2 top-[112px] w-[240px] -translate-x-1/2 sm:w-[300px]">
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

      {/* Quest and party panel */}
      <div className="pointer-events-auto absolute left-3 top-[142px] w-[min(250px,34vw)] overflow-hidden rounded-xl border border-fuchsia-300/75 bg-[#18082b]/85 shadow-[0_0_20px_rgba(192,80,255,.35)] backdrop-blur-md sm:left-4 sm:top-[150px] sm:w-[300px]">
        <div className="flex border-b border-fuchsia-300/40 bg-gradient-to-r from-fuchsia-700/80 to-violet-900/80">
          <button onClick={()=>setQuestTab('quest')} className={`flex-1 py-2 text-[10px] font-black sm:text-sm ${questTab==='quest'?'bg-fuchsia-400/25 text-white':'text-fuchsia-100/65'}`}>Nhiệm Vụ</button>
          <button onClick={()=>setQuestTab('team')} className={`flex-1 border-l border-fuchsia-200/30 py-2 text-[10px] font-black sm:text-sm ${questTab==='team'?'bg-fuchsia-400/25 text-white':'text-fuchsia-100/65'}`}>Tổ Đội</button>
        </div>
        <div className="space-y-2 p-2 sm:p-3">
          {questTab==='quest' ? <>
            {(activeQuest.length?activeQuest:[{id:'guide',progress:0,def:{name:'Lời Chào Đầu Tiên',need:1}}]).map(({id,progress,def})=>(
              <div key={id} className="flex items-start gap-2">
                <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-fuchsia-300/50 bg-fuchsia-500/15 text-fuchsia-100"><Target size={15}/></span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[10px] font-black text-amber-200 sm:text-xs">[Chính] {def.name}</p>
                  <p className="truncate text-[9px] text-white/85 sm:text-[11px]">{id==='guide'?'Nói chuyện với NPC Hướng Dẫn (0/1)':`Tiến độ nhiệm vụ (${progress}/${def.need})`}</p>
                  <div className="mt-1 h-[3px] overflow-hidden rounded-full bg-black/60"><div className="h-full rounded-full bg-gradient-to-r from-fuchsia-400 to-cyan-300" style={{width:`${id==='guide'?0:Math.min(100,progress/def.need*100)}%`}}/></div>
                </div>
              </div>
            ))}
            <button onClick={()=>onPanel('quest')} className="text-[9px] font-bold text-fuchsia-200/75">Xem tất cả ›</button>
          </> : <div className="flex items-center gap-2 text-[10px] text-fuchsia-100/70"><Users size={17}/> Chưa có thành viên trong tổ đội <button onClick={()=>onPanel('guild')} className="ml-auto rounded-full border border-fuchsia-300/50 px-2 py-1 text-fuchsia-100">+</button></div>}
        </div>
      </div>

      {/* Minimap top right */}
      <div className="absolute right-3 top-[102px] flex flex-col items-end gap-1 sm:right-4 sm:top-[116px]">
        <Minimap engineRef={engineRef} region={region}/>
        <span className="rounded-full border border-fuchsia-300/40 bg-[#18082b]/85 px-3 py-1 text-[9px] font-bold text-white shadow-[0_0_12px_rgba(192,80,255,.3)]">{region}</span>
      </div>

      {/* Bottom quick inventory, party and world chat */}
      <div className="pointer-events-auto absolute bottom-3 left-1/2 flex w-[min(690px,68vw)] -translate-x-1/2 flex-col items-center gap-2 sm:bottom-3">
        <div className="flex items-center justify-center gap-2">
          <button onClick={()=>onPanel('guild')} className="grid h-9 w-9 place-items-center rounded-full border border-fuchsia-300/70 bg-[#210b3b]/85 text-fuchsia-100 shadow-[0_0_12px_rgba(192,80,255,.4)]"><Users size={17}/></button>
          {[0,1].map(i=><button key={i} onClick={()=>onPanel('bag')} className="grid h-9 w-9 place-items-center rounded-full border border-fuchsia-300/60 bg-[#160824]/85 text-fuchsia-100"><Plus size={17}/></button>)}
          {['🧪','🧴','🍲'].map((it,i)=><button key={i} onClick={()=>onPanel('bag')} className="relative grid h-9 w-9 place-items-center rounded-full border border-fuchsia-300/60 bg-[#160824]/85 text-lg">{it}<span className="absolute -bottom-1 -right-1 rounded-full bg-black px-1 text-[8px] font-black text-white">99</span></button>)}
          <button onClick={()=>onPanel('bag')} className="grid h-9 w-9 place-items-center rounded-full border border-fuchsia-300/60 bg-[#160824]/85 text-fuchsia-100"><RefreshCw size={15}/></button>
        </div>
        <form onSubmit={(e)=>{e.preventDefault();onPanel('chat')}} className="flex w-full items-center gap-2 rounded-full border border-fuchsia-300/70 bg-[#170727]/90 p-1 shadow-[0_0_18px_rgba(192,80,255,.35)] backdrop-blur-md">
          <button type="button" onClick={()=>onPanel('chat')} className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-fuchsia-500/20 text-fuchsia-100"><MessageCircle size={15}/></button>
          <span className="shrink-0 rounded bg-fuchsia-500/25 px-2 py-1 text-[8px] font-black text-fuchsia-100">Thế Giới</span>
          <input value={chatDraft} onChange={e=>setChatDraft(e.target.value)} readOnly placeholder="Trò chuyện thế giới · Nhấn để mở khung chat" className="min-w-0 flex-1 bg-transparent text-[10px] text-white outline-none placeholder:text-fuchsia-100/45"/>
          <button type="submit" className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-fuchsia-500/50 text-white"><Send size={14}/></button>
        </form>
      </div>

      {/* Skill hotkeys; MobileControls supplies the larger touch skill/action cluster */}
      <div className="pointer-events-auto absolute bottom-[88px] left-1/2 hidden -translate-x-1/2 items-end gap-2 md:flex">
        {skills.map((sk,i)=>{
          const cd=cds[i]||0, ratio=cd>0?Math.min(1,cd/(sk.cd||3)):0
          return <button key={sk.id||i} onClick={()=>engineRef.current?.useSkill(i)} title={sk.name} className="relative grid h-11 w-11 place-items-center overflow-hidden rounded-xl border text-base shadow-[0_0_12px_rgba(192,80,255,.25)]" style={{borderColor:`${sk.color}aa`,background:`radial-gradient(circle at 50% 30%, ${sk.color}55, rgba(8,3,16,.9))`}}>
            {['🗡️','✨','🔥','❄️'][i]||'✦'}<span className="absolute bottom-0.5 right-1 text-[8px] text-white/70">{i+1}</span>
            {cd>0&&<span className="absolute inset-0 grid place-items-center bg-black/65 text-[10px] font-black text-white">{cd.toFixed(1)}</span>}
          </button>
        })}
      </div>
    </div>
  )
}
