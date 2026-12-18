import { useEffect, useState } from 'react'
import { ITEMS, RARITY, SHOP_ITEMS } from '../../data/gameData'
import { useGame } from '../../lib/store'
import { listGuilds, createGuild, sendChat } from '../../lib/api'
import Panel from '../Panel'
import { itemIcon } from './CorePanels'
import { ShoppingBag, Users, MessageCircle, Send, Plus, Coins } from 'lucide-react'

export function ShopPanel({ onClose }) {
  const s = useGame()
  const [tab, setTab] = useState('buy')
  const [category, setCategory] = useState('all')
  const categories = [
    ['all', 'Tất cả'],
    ['weapon', 'Vũ khí'],
    ['armor', 'Giáp'],
    ['accessory', 'Phụ kiện'],
    ['consumable', 'Dược phẩm'],
  ]
  const products = SHOP_ITEMS
    .map((id) => ({ id, item: ITEMS[id] }))
    .filter(({ item }) => item && (category === 'all' || item.type === category))

  const buy = (id) => {
    const it = ITEMS[id]
    if (!it) return
    if (s.level < (it.lv || 1)) return s.toastMsg(`Cần đạt cấp ${it.lv} để mua vật phẩm này`, 'warn')
    if (s.gold < it.price) return s.toastMsg('Không đủ vàng', 'warn')
    s.addGold(-it.price)
    s.addItem(id, 1)
    s.toastMsg(`Mua ${it.name} (-${it.price} vàng)`, 'info')
  }

  const statsLabel = (stats = {}) => Object.entries(stats)
    .map(([key, value]) => `${({ atk: 'Công', def: 'Thủ', hp: 'HP', mp: 'MP', crit: 'Chí mạng', speed: 'Tốc độ' })[key] || key} +${key === 'crit' ? Math.round(value * 100) + '%' : value}`)
    .join(' · ')

  return (
    <Panel title="Cửa Hàng Thành Phố" subtitle={`Ví: ${s.gold.toLocaleString('vi-VN')} vàng · Cấp ${s.level}`} icon={ShoppingBag} onClose={onClose}>
      <div className="mb-3 grid grid-cols-2 gap-1 rounded-full bg-black/30 p-1">
        {[
          ['buy', 'Mua vật phẩm'],
          ['sell', 'Bán đồ'],
        ].map(([k, label]) => (
          <button key={k} onClick={() => setTab(k)} className={`rounded-full py-1.5 text-[11px] font-bold transition ${tab === k ? 'bg-gradient-to-r from-fuchsia-500 to-pink-400 text-[#210a32]' : 'text-fuchsia-100/60'}`}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'buy' && (
        <>
          <div className="mb-3 flex gap-1.5 overflow-x-auto pb-1">
            {categories.map(([key, label]) => (
              <button key={key} onClick={() => setCategory(key)} className={`shrink-0 rounded-full border px-3 py-1.5 text-[10px] font-bold ${category === key ? 'border-fuchsia-300/60 bg-fuchsia-500/20 text-fuchsia-100' : 'border-white/10 bg-black/25 text-fuchsia-100/50'}`}>
                {label}
              </button>
            ))}
          </div>
          <div className="space-y-2">
            {products.length === 0 && <p className="py-8 text-center text-[11px] text-fuchsia-100/40">Danh mục hiện chưa có hàng.</p>}
            {products.map(({ id, item: it }) => {
              const r = RARITY[it.rarity] || RARITY.common
              const locked = s.level < (it.lv || 1)
              const can = s.gold >= it.price && !locked
              return (
                <div key={id} className="rounded-xl border border-white/10 bg-black/25 px-3 py-2.5">
                  <div className="flex items-center gap-3">
                    <span className="text-xl">{itemIcon(it)}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold" style={{ color: r.color }}>{it.name}</p>
                      <p className="text-[10px] text-fuchsia-100/45">{it.rarity ? r.name : 'Vật phẩm'} · {it.type === 'consumable' ? 'Dùng một lần' : `Yêu cầu cấp ${it.lv || 1}`}</p>
                    </div>
                    <button onClick={() => buy(id)} disabled={!can} className={`flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-bold ${can ? 'bg-gradient-to-r from-amber-400 to-orange-400 text-[#2a1500]' : 'bg-white/10 text-white/30'}`}>
                      <Coins size={12} /> {it.price}
                    </button>
                  </div>
                  <p className="mt-1 pl-9 text-[10px] leading-relaxed text-fuchsia-100/55">{it.desc}</p>
                  {it.stats && <p className="mt-1 pl-9 text-[10px] font-semibold text-cyan-200/80">{statsLabel(it.stats)}</p>}
                  {it.effect && <p className="mt-1 pl-9 text-[10px] font-semibold text-emerald-200/80">{statsLabel(it.effect).replace('Công', 'EXP')}</p>}
                  {locked && <p className="mt-1 pl-9 text-[9px] text-rose-300">Mở khóa ở cấp {it.lv}</p>}
                  {!locked && s.gold < it.price && <p className="mt-1 pl-9 text-[9px] text-rose-300">Bạn còn thiếu {(it.price - s.gold).toLocaleString('vi-VN')} vàng</p>}
                </div>
              )
            })}
          </div>
        </>
      )}

      {tab === 'sell' && (
        <div className="space-y-2">
          {s.inventory.length === 0 && <p className="py-8 text-center text-[11px] text-fuchsia-100/40">Không có gì để bán</p>}
          {s.inventory.map((entry) => {
            const it = ITEMS[entry.id]
            if (!it) return null
            const price = Math.max(1, Math.floor((it.price || 10) * 0.4))
            return (
              <div key={entry.uid} className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/25 px-3 py-2">
                <span className="text-lg">{itemIcon(it)}</span>
                <p className="flex-1 truncate text-xs text-fuchsia-50">{it.name} {entry.qty > 1 ? `x${entry.qty}` : ''}</p>
                <button onClick={() => { s.removeItem(entry.uid, 1); s.addGold(price); s.toastMsg(`Đã bán ${it.name}: +${price} vàng`, 'info') }} className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold hover:bg-white/20">
                  +{price}
                </button>
              </div>
            )
          })}
        </div>
      )}
    </Panel>
  )
}

export function GuildPanel({ onClose }) {
  const s = useGame()
  const [guilds, setGuilds] = useState([])
  const [name, setName] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  const load = async () => {
    try {
      setGuilds(await listGuilds())
    } catch {
      setGuilds([])
    }
  }
  useEffect(() => {
    load()
  }, [])

  const create = async () => {
    const nm = name.trim()
    if (nm.length < 2) return s.toastMsg('Tên bang hội quá ngắn', 'warn')
    if (s.gold < 1000) return s.toastMsg('Cần 1000 vàng để lập bang', 'warn')
    setBusy(true)
    try {
      await createGuild({ name: nm, owner: s.name || 'Bang Chủ', notice: notice.trim() || 'Chào mừng đến bang hội!' })
      s.addGold(-1000)
      s.setGuild(nm)
      s.toastMsg(`Đã lập bang ${nm}`, 'quest')
      load()
    } catch (e) {
      s.toastMsg('Không tạo được bang hội', 'warn')
    } finally {
      setBusy(false)
    }
  }

  if (s.guild) {
    return (
      <Panel title="Bang Hội" subtitle={s.guild} icon={Users} onClose={onClose}>
        <div className="rounded-2xl border border-fuchsia-300/30 bg-gradient-to-br from-fuchsia-500/15 to-purple-700/10 p-4 text-center">
          <p className="text-[10px] uppercase tracking-[0.35em] text-fuchsia-200/50">Bang hội của bạn</p>
          <p className="mt-1 text-xl font-black grad-text">{s.guild}</p>
          <p className="mt-1 text-[11px] text-fuchsia-100/50">Bang chủ: {s.name}</p>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          {[
            ['Cấp bang', 1],
            ['Thành viên', 1],
            ['Danh vọng', 0],
          ].map(([k, v]) => (
            <div key={k} className="rounded-xl border border-white/10 bg-black/25 py-2.5">
              <p className="text-[10px] text-fuchsia-100/40">{k}</p>
              <p className="text-sm font-bold text-fuchsia-50">{v}</p>
            </div>
          ))}
        </div>
        <p className="panel-title mb-2 mt-4">Thông báo bang</p>
        <p className="rounded-xl bg-black/25 px-3 py-3 text-[11px] leading-relaxed text-fuchsia-100/60">
          Chào mừng đến {s.guild}! Cùng nhau cày quái, săn boss Hồng Nguyệt Yêu Vương và leo bảng xếp hạng.
        </p>
        <button onClick={() => { s.setGuild(null); s.toastMsg('Đã rời bang hội', 'warn') }} className="btn-ghost-mystic mt-4 w-full py-2 text-[11px]">
          Rời bang hội
        </button>
      </Panel>
    )
  }

  return (
    <Panel title="Bang Hội" subtitle="Lập bang hoặc gia nhập" icon={Users} onClose={onClose}>
      <div className="rounded-2xl border border-white/10 bg-black/25 p-3">
        <p className="panel-title mb-2">Lập bang hội mới (1000 vàng)</p>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Tên bang hội"
          maxLength={16}
          className="mb-2 w-full rounded-xl border border-fuchsia-300/25 bg-black/40 px-3 py-2.5 text-xs outline-none placeholder:text-fuchsia-100/30 focus:border-fuchsia-300/70"
        />
        <input
          value={notice}
          onChange={(e) => setNotice(e.target.value)}
          placeholder="Thông báo bang (tuỳ chọn)"
          maxLength={80}
          className="mb-2 w-full rounded-xl border border-fuchsia-300/25 bg-black/40 px-3 py-2.5 text-xs outline-none placeholder:text-fuchsia-100/30 focus:border-fuchsia-300/70"
        />
        <button onClick={create} disabled={busy} className="btn-mystic w-full py-2 text-[11px] disabled:opacity-60">
          <Plus size={13} className="mr-1 inline" /> Lập bang
        </button>
      </div>

      <p className="panel-title mb-2 mt-4">Bang hội trên máy chủ</p>
      {guilds.length === 0 && <p className="py-6 text-center text-[11px] text-fuchsia-100/40">Chưa có bang hội nào. Hãy là người đầu tiên!</p>}
      <div className="space-y-2">
        {guilds.map((g) => (
          <div key={g.id} className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/25 px-3 py-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-fuchsia-500/25 text-xs font-black text-fuchsia-200">{(g.name || '?')[0]}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-fuchsia-50">{g.name}</p>
              <p className="truncate text-[10px] text-fuchsia-100/45">
                Bang chủ {g.owner} · Lv.{g.level} · {g.members} thành viên
              </p>
            </div>
            <button
              onClick={() => {
                s.setGuild(g.name)
                s.toastMsg(`Đã gia nhập ${g.name}`, 'quest')
              }}
              className="rounded-full bg-white/10 px-3 py-1 text-[10px] font-bold hover:bg-white/20"
            >
              Gia nhập
            </button>
          </div>
        ))}
      </div>
    </Panel>
  )
}

export function ChatPanel({ onClose }) {
  const s = useGame()
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const list = s.chatLog.filter((m) => s.chatTab === 'system' || m.channel === s.chatTab)

  const send = async () => {
    const t = text.trim()
    if (!t || busy) return
    setBusy(true)
    setText('')
    try {
      await sendChat({ user: s.user?.id, name: s.name || 'Đạo Hữu', channel: s.chatTab === 'guild' ? 'guild' : 'world', text: t, guild: s.guild || '' })
    } catch {
      s.toastMsg('Không gửi được tin nhắn', 'warn')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Panel title="Trò Chuyện" subtitle={`${s.onlineCount} người đang online`} icon={MessageCircle} onClose={onClose}>
      <div className="mb-3 grid grid-cols-3 gap-1 rounded-full bg-black/30 p-1">
        {[
          ['world', 'Thế giới'],
          ['guild', 'Bang hội'],
          ['system', 'Hệ thống'],
        ].map(([k, label]) => (
          <button
            key={k}
            onClick={() => s.setChatTab(k)}
            className={`rounded-full py-1.5 text-[11px] font-bold transition ${s.chatTab === k ? 'bg-gradient-to-r from-fuchsia-500 to-pink-400 text-[#210a32]' : 'text-fuchsia-100/60'}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mb-3 h-[46vh] space-y-1.5 overflow-y-auto rounded-xl bg-black/25 p-2.5">
        {list.length === 0 && <p className="py-10 text-center text-[11px] text-fuchsia-100/35">Chưa có tin nhắn nào</p>}
        {list.map((m) => (
          <div key={m._k || m.id} className="text-[11px] leading-relaxed">
            <span className={`font-bold ${m.channel === 'system' ? 'text-amber-300' : 'text-fuchsia-300'}`}>{m.name}</span>
            <span className="text-fuchsia-100/30">: </span>
            <span className="text-fuchsia-50/85">{m.text}</span>
          </div>
        ))}
      </div>

      <div className="flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && send()}
          placeholder={s.chatTab === 'guild' && !s.guild ? 'Bạn chưa có bang hội' : 'Nhập tin nhắn...'}
          disabled={s.chatTab === 'system'}
          maxLength={120}
          className="flex-1 rounded-xl border border-fuchsia-300/25 bg-black/40 px-3 py-2.5 text-xs outline-none placeholder:text-fuchsia-100/30 focus:border-fuchsia-300/70 disabled:opacity-40"
        />
        <button onClick={send} disabled={busy || s.chatTab === 'system'} className="btn-mystic px-4 py-2.5 text-xs disabled:opacity-50">
          <Send size={14} />
        </button>
      </div>
    </Panel>
  )
}
