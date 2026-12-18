import { useState } from 'react'
import { ITEMS, RARITY, QUESTS, SKILLS, CLASSES, expToLevel } from '../../data/gameData'
import { useGame } from '../../lib/store'
import Panel from '../Panel'
import { User, Backpack, Sparkles, ScrollText, Zap, Heart, Shield, Swords, Camera, X, Crown, Shirt, Footprints, Gem, WandSparkles, CircleDot, Star, Lock, Package, Filter, Sparkle } from 'lucide-react'

export const itemIcon = (it) =>
  it?.type === 'weapon' ? '⚔️' : it?.type === 'armor' ? '🥋' : it?.type === 'accessory' ? '💎' : '🧪'

const SLOT_LABEL = { weapon: 'Vũ Khí', armor: 'Y Phục', accessory: 'Phụ Kiện' }

function RarityTag({ rarity }) {
  const r = RARITY[rarity] || RARITY.common
  return (
    <span className="rounded-full px-1.5 py-0.5 text-[9px] font-bold" style={{ color: r.color, background: r.glow, border: `1px solid ${r.border}` }}>
      {r.name}
    </span>
  )
}

export function CharPanel({ onClose }) {
  const s = useGame()
  const cls = CLASSES[s.cls] || CLASSES.swordsman
  const need = expToLevel(s.level)
  const [tab, setTab] = useState('bag')
  const [filter, setFilter] = useState('all')
  const [selected, setSelected] = useState(null)
  const [avatar, setAvatar] = useState(() => { try { return localStorage.getItem('tfotc-player-avatar') || '' } catch { return '' } })
  const [avatarError, setAvatarError] = useState('')
  const selectedEntry = s.inventory.find((entry) => entry.uid === selected)
  const selectedItem = selectedEntry ? ITEMS[selectedEntry.id] : null
  const slots = [
    ['weapon','Vũ khí','⚔️'],['armor','Áo giáp','🛡️'],['accessory','Phụ kiện','💎'],
    ['head','Mũ','👑'],['neck','Dây chuyền','📿'],['ring','Nhẫn','💍'],
    ['gloves','Găng tay','🧤'],['boots','Giày','👢'],['wings','Cánh','🪽'],
  ]
  const filters = [['all','Tất cả'],['equipment','Trang bị'],['consumable','Vật phẩm'],['material','Nguyên liệu']]
  const visibleItems = s.inventory.filter((entry) => {
    const it = ITEMS[entry.id]
    if (!it) return false
    if (filter === 'all') return true
    if (filter === 'equipment') return ['weapon','armor','accessory'].includes(it.type)
    if (filter === 'consumable') return it.type === 'consumable'
    return it.type === 'material'
  })
  const saveAvatar = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) { setAvatarError('Vui lòng chọn tệp ảnh.'); event.target.value=''; return }
    if (file.size > 1500000) { setAvatarError('Ảnh tối đa 1,5 MB.'); event.target.value=''; return }
    const reader = new FileReader()
    reader.onload = () => {
      const value = String(reader.result || '')
      try { localStorage.setItem('tfotc-player-avatar', value); setAvatar(value); setAvatarError('') }
      catch { setAvatarError('Không thể lưu ảnh này trên thiết bị. Hãy chọn ảnh nhỏ hơn.') }
      event.target.value = ''
    }
    reader.readAsDataURL(file)
  }
  const equipped = (slot) => {
    const id = s.equipment?.[slot]
    return id ? ITEMS[id] : null
  }
  const rarityStyle = (it) => {
    const r = RARITY[it?.rarity] || RARITY.common
    return { borderColor: r.border, boxShadow: `0 0 10px ${r.glow}` }
  }
  return (
    <div className="pointer-events-auto absolute inset-0 z-50 flex items-center justify-center bg-[#05020b]/75 p-2 backdrop-blur-sm sm:p-5">
      <div className="relative flex max-h-[94vh] w-full max-w-[1120px] flex-col overflow-hidden rounded-[22px] border border-fuchsia-300/90 bg-gradient-to-br from-[#210832]/98 via-[#10071f]/98 to-[#090513]/98 shadow-[0_0_25px_rgba(217,70,239,.55),inset_0_0_35px_rgba(147,51,234,.15)]" style={{animation:'panelIn .28s ease-out'}}>
        <div className="relative flex shrink-0 items-center justify-center border-b border-fuchsia-300/35 bg-gradient-to-r from-purple-950 via-fuchsia-900/70 to-purple-950 px-4 py-3">
          <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-fuchsia-200 to-transparent"/>
          <div className="text-center">
            <h2 className="text-lg font-black tracking-[.16em] text-white sm:text-2xl" style={{textShadow:'0 0 15px #e879f9'}}>NHÂN VẬT</h2>
            <p className="text-[9px] font-semibold text-fuchsia-200/75 sm:text-xs">{s.name} · Lv.{s.level} · {cls.name}</p>
          </div>
          <button onClick={onClose} aria-label="Đóng bảng nhân vật" className="absolute right-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full border border-fuchsia-200 bg-fuchsia-600/30 text-white shadow-[0_0_15px_rgba(217,70,239,.8)]"><X size={20}/></button>
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-1 gap-2 overflow-y-auto p-2 sm:grid-cols-[112px_minmax(250px,1fr)_minmax(270px,1.05fr)] sm:gap-3 sm:p-3">
          <nav className="flex gap-1 overflow-x-auto sm:flex-col sm:overflow-visible">
            {[
              ['bag',Backpack,'Túi Đồ'],['stats',Heart,'Thuộc Tính'],['elements',Gem,'Ngũ Hành'],['skills',Sparkles,'Kỹ Năng'],['titles',Crown,'Danh Hiệu']
            ].map(([key,Icon,label])=>(
              <button key={key} onClick={()=>setTab(key)} className={`flex min-w-[76px] flex-1 flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2 text-[9px] font-black sm:min-w-0 sm:py-3 sm:text-xs ${tab===key?'border-fuchsia-200 bg-gradient-to-br from-fuchsia-500/70 to-violet-800/80 text-white shadow-[0_0_15px_rgba(217,70,239,.55)]':'border-fuchsia-300/20 bg-black/25 text-fuchsia-100/65'}`}>
                <Icon size={17}/>{label}
              </button>
            ))}
          </nav>

          <section className="relative min-h-[250px] overflow-hidden rounded-xl border border-fuchsia-300/30 bg-[radial-gradient(ellipse_at_50%_45%,rgba(168,85,247,.28),rgba(20,6,35,.55)_65%)] p-2 sm:min-h-[390px] sm:p-3">
            <div className="absolute inset-0 opacity-40" style={{backgroundImage:'radial-gradient(circle at 20% 20%,#f0abfc 1px,transparent 2px),radial-gradient(circle at 80% 30%,#c084fc 1px,transparent 2px)',backgroundSize:'38px 38px'}}/>
            {tab==='bag' ? <>
              <div className="relative flex h-full min-h-[240px] flex-col items-center justify-center">
                <div className="absolute bottom-[12%] h-12 w-[78%] rounded-[50%] border border-fuchsia-300/80 shadow-[0_0_24px_rgba(217,70,239,.8)]" />
                <div className="absolute bottom-[17%] h-7 w-[62%] rounded-[50%] border border-violet-200/70"/>
                <div className="relative z-10 flex flex-col items-center">
                  <button onClick={()=>document.getElementById('tfotc-char-avatar-upload')?.click()} className="mb-2 grid h-24 w-24 place-items-center overflow-hidden rounded-full border-[3px] border-fuchsia-200 bg-gradient-to-br from-fuchsia-400 to-violet-950 shadow-[0_0_24px_rgba(217,70,239,.8)] sm:h-32 sm:w-32">
                    {avatar ? <img src={avatar} alt="Ảnh đại diện nhân vật" className="h-full w-full object-cover"/> : <span className="text-4xl font-black text-white">{s.name?.charAt(0)||'P'}</span>}
                  </button>
                  <input id="tfotc-char-avatar-upload" type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={saveAvatar}/>
                  <p className="text-xs font-black text-white">{s.name}</p>
                  <p className="text-[10px] font-bold text-amber-200">VIP 0 · Cấp {s.level}</p>
                  <button onClick={()=>document.getElementById('tfotc-char-avatar-upload')?.click()} className="mt-1 flex items-center gap-1 rounded-full border border-fuchsia-200/60 bg-fuchsia-500/20 px-2 py-1 text-[9px] text-fuchsia-100"><Camera size={11}/> Đổi ảnh đại diện</button>
                  {avatarError && <p className="mt-1 text-[9px] text-rose-300">{avatarError}</p>}
                </div>
                <div className="absolute inset-x-1 top-1 flex justify-between">
                  <span className="rounded-lg border border-amber-300/60 bg-black/35 px-2 py-1 text-[9px] font-black text-amber-200">LỰC CHIẾN {Math.round(s.atk+s.def*2+s.maxHp*.35).toLocaleString('vi-VN')}</span>
                  <span className="rounded-lg border border-cyan-300/40 bg-black/35 px-2 py-1 text-[9px] font-bold text-cyan-100">EXP {s.exp}/{need}</span>
                </div>
              </div>
              <div className="relative mt-2 grid grid-cols-3 gap-1.5 sm:grid-cols-3">
                {slots.map(([key,label,icon])=>{
                  const it = ['weapon','armor','accessory'].includes(key) ? equipped(key) : null
                  const active = ['weapon','armor','accessory'].includes(key)
                  return <div key={key} className="relative flex min-h-[54px] items-center gap-1 rounded-lg border border-amber-300/40 bg-black/35 p-1.5 sm:min-h-[62px]" style={it?rarityStyle(it):undefined}>
                    <span className="text-lg">{it?itemIcon(it):icon}</span>
                    <div className="min-w-0 flex-1"><p className="text-[8px] font-bold text-amber-200">{label}</p><p className="truncate text-[8px] text-white/75">{it?it.name:active?'Trống':'Chưa mở'}</p></div>
                    {!active&&<Lock size={10} className="text-white/35"/>}
                    {it&&<button onClick={()=>s.unequipItem(key)} className="absolute right-1 top-1 rounded bg-black/70 p-0.5 text-[8px] text-rose-200">×</button>}
                  </div>
                })}
              </div>
            </> : tab==='stats' ? <div className="relative space-y-2">
              <h3 className="text-sm font-black text-fuchsia-100">THUỘC TÍNH NHÂN VẬT</h3>
              {[
                ['Sinh lực',Math.round(s.maxHp),'HP'],['Linh lực',Math.round(s.maxMp),'MP'],['Công kích',Math.round(s.atk),'ATK'],['Phòng thủ',Math.round(s.def),'DEF'],['Bạo kích',(s.crit*100).toFixed(1)+'%','CRIT'],['Tốc độ',s.speed.toFixed(1),'SPD'],['Kinh nghiệm',s.exp+'/'+need,'EXP']
              ].map(([label,value,code])=><div key={code} className="flex items-center justify-between rounded-lg border border-fuchsia-300/20 bg-black/30 px-3 py-2"><span className="text-[10px] text-fuchsia-100/70">{label}</span><b className="text-xs text-white">{value}</b></div>)}
            </div> : tab==='elements' ? <div className="relative">
              <h3 className="mb-3 text-sm font-black text-fuchsia-100">NGŨ HÀNH</h3>
              <div className="grid grid-cols-5 gap-2">{[['Kim','⚔️'],['Mộc','🌿'],['Thủy','💧'],['Hỏa','🔥'],['Thổ','🪨']].map(([name,ico])=><div key={name} className="rounded-xl border border-fuchsia-300/30 bg-black/30 p-2 text-center"><div className="text-2xl">{ico}</div><p className="text-[10px] font-bold text-fuchsia-100">{name}</p><p className="text-[8px] text-white/35">Chưa kích hoạt</p></div>)}</div>
              <p className="mt-4 text-[10px] text-fuchsia-100/55">Hệ ngũ hành sẽ được mở khóa theo tiến trình nhân vật.</p>
            </div> : tab==='skills' ? <div className="relative space-y-2">
              <h3 className="text-sm font-black text-fuchsia-100">KỸ NĂNG</h3>
              {(cls.skills||[]).map((id,i)=>{const sk=SKILLS[id];return sk?<div key={id} className="flex items-center gap-2 rounded-lg border border-fuchsia-300/25 bg-black/30 p-2"><span className="grid h-8 w-8 place-items-center rounded-lg bg-fuchsia-500/20 text-sm font-black text-fuchsia-100">{i+1}</span><div className="min-w-0 flex-1"><p className="text-[10px] font-bold text-white">{sk.name}</p><p className="text-[8px] text-fuchsia-100/50">{sk.cost} MP · CD {sk.cd}s</p></div></div>:null})}
            </div> : <div className="relative text-center">
              <Crown size={34} className="mx-auto text-amber-300"/>
              <h3 className="mt-2 text-sm font-black text-fuchsia-100">DANH HIỆU</h3>
              <p className="mt-3 text-[10px] text-fuchsia-100/55">Chưa có danh hiệu. Hoàn thành nhiệm vụ để nhận danh hiệu đầu tiên.</p>
            </div>}
          </section>

          <section className="flex min-h-[250px] flex-col overflow-hidden rounded-xl border border-fuchsia-300/30 bg-[#0b0616]/75 p-2 sm:min-h-[390px] sm:p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <h3 className="text-xs font-black tracking-wide text-fuchsia-100">TÚI ĐỒ · {s.inventory.length}/60</h3>
              <span className="text-[9px] text-amber-200">{s.gold.toLocaleString('vi-VN')} vàng</span>
            </div>
            <div className="mb-2 flex gap-1 overflow-x-auto">
              {filters.map(([key,label])=><button key={key} onClick={()=>setFilter(key)} className={`shrink-0 rounded-md border px-2 py-1 text-[8px] font-bold ${filter===key?'border-fuchsia-200 bg-fuchsia-500/40 text-white':'border-fuchsia-300/20 bg-black/30 text-fuchsia-100/55'}`}>{label}</button>)}
            </div>
            <div className="grid flex-1 grid-cols-5 content-start gap-1.5 sm:grid-cols-5">
              {visibleItems.map((entry)=>{
                const it=ITEMS[entry.id]; if(!it)return null
                return <button key={entry.uid} onClick={()=>setSelected(entry.uid)} title={it.name} className={`relative aspect-square rounded-lg border bg-gradient-to-br from-[#28123b] to-[#0b0615] text-xl ${selected===entry.uid?'ring-2 ring-fuchsia-200':''}`} style={rarityStyle(it)}>
                  {itemIcon(it)}
                  {entry.qty>1&&<span className="absolute bottom-0 right-1 text-[8px] font-black text-white">{entry.qty}</span>}
                </button>
              })}
              {Array.from({length:Math.max(0,20-visibleItems.length)},(_,i)=><div key={'empty'+i} className="aspect-square rounded-lg border border-fuchsia-300/15 bg-black/20"/>)}
            </div>
            <div className="mt-2 min-h-[72px] rounded-lg border border-fuchsia-300/20 bg-black/35 p-2">
              {selectedItem&&selectedEntry ? <>
                <p className="truncate text-[10px] font-black text-white">{selectedItem.name}</p>
                <p className="mt-0.5 line-clamp-2 text-[8px] text-fuchsia-100/55">{selectedItem.desc}</p>
                <div className="mt-1 flex gap-1">
                  {selectedItem.slot&&<button onClick={()=>s.equipItem(selectedEntry.uid)} className="rounded-md bg-fuchsia-600/60 px-2 py-1 text-[8px] font-bold text-white">Trang bị</button>}
                  {selectedItem.type==='consumable'&&<button onClick={()=>s.useItem(selectedEntry.uid)} className="rounded-md bg-cyan-600/50 px-2 py-1 text-[8px] font-bold text-white">Sử dụng</button>}
                  <button onClick={()=>{const price=Math.max(1,Math.floor((selectedItem.price||10)*.4))*(selectedEntry.qty||1);s.removeItem(selectedEntry.uid,selectedEntry.qty||1);s.addGold(price);s.toastMsg(`Bán được ${price} vàng`,'info');setSelected(null)}} className="rounded-md border border-amber-300/40 px-2 py-1 text-[8px] font-bold text-amber-200">Bán</button>
                </div>
              </> : <p className="py-4 text-center text-[9px] text-fuchsia-100/40">Chọn vật phẩm để xem chi tiết</p>}
            </div>
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="text-[9px] text-fuchsia-100/70">Giới hạn: <b className="text-amber-300">{s.inventory.length}/60</b></span>
              <button onClick={()=>{if(selectedEntry){s.removeItem(selectedEntry.uid,selectedEntry.qty||1);setSelected(null);s.toastMsg('Đã phân giải vật phẩm','info')}}} disabled={!selectedEntry} className="rounded-lg border border-fuchsia-200/60 bg-fuchsia-600/35 px-3 py-1.5 text-[9px] font-black text-white disabled:opacity-30">Phân Giải</button>
              <button onClick={()=>{if(selectedItem){const price=Math.max(1,Math.floor((selectedItem.price||10)*.4))*(selectedEntry.qty||1);s.removeItem(selectedEntry.uid,selectedEntry.qty||1);s.addGold(price);setSelected(null);s.toastMsg('Đã bán vật phẩm','info')}}} disabled={!selectedEntry} className="rounded-lg border border-fuchsia-200/60 bg-fuchsia-600/35 px-3 py-1.5 text-[9px] font-black text-white disabled:opacity-30">Bày Bán</button>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}

export function BagPanel({ onClose }) {
  const s = useGame()
  const [sel, setSel] = useState(null)
  const entry = s.inventory.find((i) => i.uid === sel)
  const item = entry ? ITEMS[entry.id] : null

  return (
    <Panel title="Túi Đồ" subtitle={`${s.inventory.length} ô · ${s.gold} vàng`} icon={Backpack} onClose={onClose} wide>
      <div className="grid gap-4 sm:grid-cols-[1fr_260px]">
        <div>
          {s.inventory.length === 0 && <p className="rounded-xl bg-black/25 px-3 py-8 text-center text-xs text-fuchsia-100/40">Túi đồ trống. Hạ quái để nhặt vật phẩm.</p>}
          <div className="grid grid-cols-5 gap-2 sm:grid-cols-6">
            {s.inventory.map((e) => {
              const it = ITEMS[e.id]
              if (!it) return null
              const r = RARITY[it.rarity] || RARITY.common
              return (
                <button
                  key={e.uid}
                  onClick={() => setSel(e.uid)}
                  className={`slot relative flex aspect-square items-center justify-center text-xl ${sel === e.uid ? 'ring-2 ring-fuchsia-300' : ''}`}
                  style={{ borderColor: r.border, boxShadow: sel === e.uid ? `0 0 16px ${r.glow}` : undefined }}
                >
                  {itemIcon(it)}
                  {e.qty > 1 && <span className="absolute bottom-0.5 right-1 text-[9px] font-bold text-fuchsia-100/80">x{e.qty}</span>}
                </button>
              )
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-black/30 p-3">
          {!item && <p className="py-10 text-center text-[11px] text-fuchsia-100/40">Chọn một vật phẩm để xem chi tiết</p>}
          {item && (
            <>
              <div className="flex items-center gap-2">
                <span className="text-2xl">{itemIcon(item)}</span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold text-fuchsia-50">{item.name}</p>
                  <div className="mt-0.5 flex items-center gap-1.5">
                    <RarityTag rarity={item.rarity} />
                    {item.lv > 1 && <span className="text-[9px] text-fuchsia-100/50">Lv.{item.lv}</span>}
                  </div>
                </div>
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-fuchsia-100/60">{item.desc}</p>
              {item.stats && (
                <div className="mt-2 space-y-0.5 rounded-lg bg-black/30 p-2 text-[11px]">
                  {Object.entries(item.stats).map(([k, v]) => (
                    <p key={k} className="text-emerald-300">
                      +{k === 'crit' ? (v * 100).toFixed(1) + '%' : v} {k.toUpperCase()}
                    </p>
                  ))}
                </div>
              )}
              {item.effect && (
                <div className="mt-2 space-y-0.5 rounded-lg bg-black/30 p-2 text-[11px]">
                  {Object.entries(item.effect).map(([k, v]) => (
                    <p key={k} className="text-sky-300">
                      +{v} {k.toUpperCase()}
                    </p>
                  ))}
                </div>
              )}
              <div className="mt-3 space-y-1.5">
                {item.slot && (
                  <button onClick={() => s.equipItem(entry.uid)} className="btn-mystic w-full py-2 text-[11px]">
                    Trang bị
                  </button>
                )}
                {item.type === 'consumable' && (
                  <button onClick={() => s.useItem(entry.uid)} className="btn-mystic w-full py-2 text-[11px]">
                    Sử dụng
                  </button>
                )}
                <button
                  onClick={() => {
                    const price = Math.max(1, Math.floor((item.price || 10) * 0.4)) * (entry.qty || 1)
                    s.removeItem(entry.uid, entry.qty || 1)
                    s.addGold(price)
                    s.toastMsg(`Bán được ${price} vàng`, 'info')
                    setSel(null)
                  }}
                  className="btn-ghost-mystic w-full py-2 text-[11px]"
                >
                  Bán ({Math.max(1, Math.floor((item.price || 10) * 0.4)) * (entry.qty || 1)} vàng)
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </Panel>
  )
}

export function SkillPanel({ onClose }) {
  const s = useGame()
  const ids = CLASSES[s.cls]?.skills || []
  return (
    <Panel title="Kỹ Năng" subtitle="Nhấn 1-4 khi chiến đấu" icon={Sparkles} onClose={onClose}>
      <div className="space-y-2.5">
        {ids.map((id, i) => {
          const sk = SKILLS[id]
          if (!sk) return null
          return (
            <div key={id} className="rounded-2xl border border-white/10 bg-black/25 p-3">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg text-xs font-black" style={{ background: `${sk.color}33`, border: `1px solid ${sk.color}77`, color: sk.color }}>
                  {i + 1}
                </span>
                <p className="flex-1 text-sm font-bold" style={{ color: sk.color }}>
                  {sk.name}
                </p>
                <span className="hud-chip text-[10px]">CD {sk.cd}s</span>
                <span className="hud-chip text-[10px] text-sky-300">{sk.cost} MP</span>
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-fuchsia-100/60">{sk.desc}</p>
              <div className="mt-1.5 flex gap-3 text-[10px] text-fuchsia-100/40">
                <span>Hệ số: x{sk.power}</span>
                <span>Tầm: {sk.range}m</span>
                <span>Loại: {sk.type}</span>
              </div>
            </div>
          )
        })}
      </div>
    </Panel>
  )
}

export function QuestPanel({ onClose }) {
  const s = useGame()
  const active = s.quests.map((q) => ({ ...q, def: QUESTS.find((d) => d.id === q.id) })).filter((q) => q.def)
  const done = s.completed.map((id) => QUESTS.find((d) => d.id === id)).filter(Boolean)
  return (
    <Panel title="Nhiệm Vụ" subtitle={`${active.length} đang làm · ${done.length} hoàn thành`} icon={ScrollText} onClose={onClose}>
      <p className="panel-title mb-2">Đang thực hiện</p>
      {active.length === 0 && <p className="mb-4 rounded-xl bg-black/25 px-3 py-6 text-center text-[11px] text-fuchsia-100/40">Không có nhiệm vụ. Nói chuyện với Trưởng Lão ở quảng trường để nhận.</p>}
      <div className="space-y-2">
        {active.map(({ id, progress, def }) => (
          <div key={id} className="rounded-2xl border border-amber-300/25 bg-amber-300/[0.06] p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-bold text-amber-100">{def.name}</p>
              <span className="text-[10px] text-amber-200/70">
                {progress}/{def.need}
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-fuchsia-100/55">{def.text}</p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-black/50">
              <div className="h-full rounded-full bg-gradient-to-r from-amber-300 to-orange-400" style={{ width: `${Math.min(100, (progress / def.need) * 100)}%` }} />
            </div>
            <p className="mt-2 text-[10px] text-fuchsia-100/45">
              Thưởng: {def.reward.exp} EXP · {def.reward.gold} vàng{def.reward.gems ? ` · ${def.reward.gems} KC` : ''}
            </p>
          </div>
        ))}
      </div>

      {done.length > 0 && (
        <>
          <p className="panel-title mb-2 mt-4">Đã hoàn thành</p>
          <div className="space-y-1">
            {done.map((d) => (
              <div key={d.id} className="flex items-center gap-2 rounded-xl bg-black/20 px-3 py-2 text-[11px] text-fuchsia-100/50">
                <span className="text-emerald-400">✓</span>
                <span className="flex-1">{d.name}</span>
                <span className="text-[10px]">+{d.reward.exp} EXP</span>
              </div>
            ))}
          </div>
        </>
      )}
    </Panel>
  )
}
