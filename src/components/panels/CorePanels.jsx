import { useState } from 'react'
import { ITEMS, RARITY, QUESTS, SKILLS, CLASSES, expToLevel } from '../../data/gameData'
import { useGame } from '../../lib/store'
import Panel from '../Panel'
import { User, Backpack, Sparkles, ScrollText, Zap, Heart, Shield, Swords } from 'lucide-react'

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
  const stats = [
    ['Sinh lực', Math.round(s.maxHp), Heart, 'text-rose-300'],
    ['Linh lực', Math.round(s.maxMp), Zap, 'text-sky-300'],
    ['Công kích', Math.round(s.atk), Swords, 'text-amber-300'],
    ['Phòng thủ', Math.round(s.def), Shield, 'text-emerald-300'],
    ['Bạo kích', (s.crit * 100).toFixed(1) + '%', Sparkles, 'text-fuchsia-300'],
    ['Tốc độ', s.speed.toFixed(1), Zap, 'text-violet-300'],
  ]
  return (
    <Panel title="Nhân Vật" subtitle={`${cls.name} · Cấp ${s.level}`} icon={User} onClose={onClose}>
      <div className="mb-4 rounded-2xl border border-white/10 bg-gradient-to-br from-fuchsia-500/15 to-purple-700/10 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-black/40 text-2xl" style={{ border: `1px solid ${cls.color}66` }}>
            {cls.weapon === 'sword' ? '⚔️' : cls.weapon === 'staff' ? '🔮' : '🏹'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-base font-black text-fuchsia-50">{s.name || 'Vô Danh'}</p>
            <p className="text-[11px]" style={{ color: cls.color }}>
              {cls.name} · {cls.tagline}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[10px] uppercase tracking-widest text-fuchsia-100/40">Cấp</p>
            <p className="text-xl font-black gold-text">{s.level}</p>
          </div>
        </div>
        <div className="mt-3">
          <div className="mb-1 flex justify-between text-[10px] text-fuchsia-100/50">
            <span>Kinh nghiệm</span>
            <span>
              {s.exp} / {need}
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-black/50">
            <div className="xp-bar h-full rounded-full" style={{ width: `${Math.min(100, (s.exp / need) * 100)}%` }} />
          </div>
        </div>
      </div>

      <p className="panel-title mb-2">Thuộc tính</p>
      <div className="mb-4 grid grid-cols-2 gap-2">
        {stats.map(([label, val, Icon, tone]) => (
          <div key={label} className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/25 px-3 py-2.5">
            <Icon size={14} className={tone} />
            <span className="flex-1 text-[11px] text-fuchsia-100/60">{label}</span>
            <span className="text-sm font-bold text-fuchsia-50">{val}</span>
          </div>
        ))}
      </div>

      <p className="panel-title mb-2">Trang bị</p>
      <div className="space-y-2">
        {['weapon', 'armor', 'accessory'].map((slot) => {
          const it = ITEMS[s.equipment[slot]]
          return (
            <div key={slot} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 ${it ? 'slot slot-equipped' : 'slot'}`}>
              <span className="text-lg">{it ? itemIcon(it) : '➕'}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-fuchsia-50">{it ? it.name : `Ô ${SLOT_LABEL[slot]} trống`}</p>
                {it && (
                  <p className="mt-0.5 text-[10px] text-fuchsia-100/50">
                    {Object.entries(it.stats || {})
                      .map(([k, v]) => `+${k === 'crit' ? (v * 100).toFixed(0) + '%' : v} ${k.toUpperCase()}`)
                      .join(' · ')}
                  </p>
                )}
              </div>
              {it && <RarityTag rarity={it.rarity} />}
              {it && (
                <button onClick={() => s.unequipItem(slot)} className="rounded-lg bg-white/10 px-2 py-1 text-[10px] font-bold hover:bg-white/20">
                  Tháo
                </button>
              )}
            </div>
          )
        })}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 text-[11px]">
        <div className="rounded-xl border border-white/10 bg-black/25 px-3 py-2">
          <span className="text-fuchsia-100/50">Vàng</span>
          <p className="text-sm font-bold text-amber-300">{s.gold.toLocaleString('vi-VN')}</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-black/25 px-3 py-2">
          <span className="text-fuchsia-100/50">Kim cương</span>
          <p className="text-sm font-bold text-sky-300">{s.gems}</p>
        </div>
      </div>
    </Panel>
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
