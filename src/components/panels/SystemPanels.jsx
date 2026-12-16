import { useEffect, useState } from 'react'
import { useGame } from '../../lib/store'
import { listAdminLogs, logAdmin, updatePlayer } from '../../lib/api'
import Panel from '../Panel'
import { Map as MapIcon, ShieldCheck, Settings as Cog, LogOut, Volume2, VolumeX, Crosshair, Crown, Coins, Zap } from 'lucide-react'

const REGIONS = [
  { id: 'plaza', name: 'Quảng Trường Nguyệt Quang', x: 0, z: 0, lv: 1, mobs: 'Thị Dân · Lính Gác' },
  { id: 'forest', name: 'Rừng Hoa Đào', x: -70, z: -40, lv: 3, mobs: 'Hoa Yêu · Bướm Ma' },
  { id: 'lake', name: 'Hồ Linh Nguyệt', x: 70, z: 30, lv: 5, mobs: 'Thuỷ Miên · Yêu Cá' },
  { id: 'ruins', name: 'Di Tích Vân Cổ', x: -20, z: 90, lv: 7, mobs: 'Cốt Binh · Thạch Khôi' },
  { id: 'peaks', name: 'Huyền Vũ Sơn', x: 100, z: -90, lv: 10, mobs: 'Hắc Lôi Thú · Sơn Vương' },
  { id: 'boss', name: 'Điện Hồng Nguyệt', x: 0, z: -120, lv: 15, mobs: 'Hồng Nguyệt Yêu Vương' },
]

export function MapPanel({ onClose }) {
  const s = useGame()
  const [pos, setPos] = useState({ x: s.x || 0, z: s.z || 0 })
  useEffect(() => {
    const t = setInterval(() => {
      const st = useGame.getState()
      setPos({ x: st.x || 0, z: st.z || 0 })
    }, 300)
    return () => clearInterval(t)
  }, [])

  const size = 300
  const scale = size / 340
  const px = size / 2 + pos.x * scale
  const py = size / 2 + pos.z * scale

  return (
    <Panel title="Bản Đồ Thế Giới" subtitle="Nhấn để dịch chuyển nhanh" icon={MapIcon} onClose={onClose}>
      <div className="relative overflow-hidden rounded-2xl border border-fuchsia-300/20 bg-[radial-gradient(circle_at_50%_50%,#2b1140,#100720)]" style={{ height: size }}>
        <div className="absolute inset-0 opacity-40" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.06) 1px,transparent 1px)', backgroundSize: '24px 24px' }} />
        <div className="absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full bg-fuchsia-500/10 blur-xl" />
        {REGIONS.map((r) => {
          const rx = size / 2 + r.x * scale
          const ry = size / 2 + r.z * scale
          const near = Math.hypot(r.x - pos.x, r.z - pos.z) < 40
          return (
            <button
              key={r.id}
              onClick={() => {
                s.teleportTo({ x: r.x, z: r.z })
                s.toastMsg(`Dịch chuyển: ${r.name}`, 'quest')
                onClose()
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2 text-center"
              style={{ left: rx, top: ry }}
            >
              <span
                className={`mx-auto block h-2.5 w-2.5 rounded-full ${r.id === 'boss' ? 'bg-rose-400' : near ? 'bg-amber-300' : 'bg-fuchsia-400'}`}
                style={{ boxShadow: `0 0 10px 2px ${r.id === 'boss' ? '#fb7185aa' : '#e879f9aa'}` }}
              />
              <span className={`mt-1 block whitespace-nowrap text-[8px] font-bold ${r.id === 'boss' ? 'text-rose-300' : 'text-fuchsia-100/70'}`}>{r.name.split(' ').slice(-2).join(' ')}</span>
            </button>
          )
        })}
        <div className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: px, top: py }}>
          <span className="block h-3 w-3 rounded-full border border-white bg-emerald-400 shadow-[0_0_12px_3px_rgba(52,211,153,.8)]" />
        </div>
        <div className="absolute bottom-2 left-2 rounded-lg bg-black/60 px-2 py-1 text-[9px] text-fuchsia-100/60">
          Toạ độ: {pos.x.toFixed(0)}, {pos.z.toFixed(0)}
        </div>
      </div>

      <div className="mt-3 space-y-1.5">
        {REGIONS.map((r) => (
          <div key={r.id} className="flex items-center gap-2 rounded-xl bg-black/25 px-3 py-2">
            <span className={`h-1.5 w-1.5 rounded-full ${r.id === 'boss' ? 'bg-rose-400' : 'bg-fuchsia-400'}`} />
            <p className="flex-1 text-[11px] text-fuchsia-50">{r.name}</p>
            <span className="text-[10px] text-fuchsia-100/40">{r.mobs}</span>
            <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[9px] font-bold text-amber-200">Lv.{r.lv}</span>
          </div>
        ))}
      </div>
    </Panel>
  )
}

export function AdminPanel({ onClose }) {
  const s = useGame()
  const [code, setCode] = useState('')
  const [ok, setOk] = useState(false)
  const [logs, setLogs] = useState([])

  useEffect(() => {
    if (!ok) return
    listAdminLogs()
      .then(setLogs)
      .catch(() => {})
  }, [ok])

  if (!ok) {
    return (
      <Panel title="Quản Trị Hệ Thống" subtitle="Khu vực hạn chế" icon={ShieldCheck} onClose={onClose}>
        <p className="mb-3 text-[11px] leading-relaxed text-fuchsia-100/55">
          Nhập mã quản trị để mở bảng điều khiển GM. Mã mặc định được cấu hình cho máy chủ demo: <span className="font-bold text-amber-300">8888</span>
        </p>
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Mã quản trị"
          type="password"
          className="mb-2 w-full rounded-xl border border-fuchsia-300/25 bg-black/40 px-3 py-2.5 text-xs outline-none focus:border-fuchsia-300/70"
        />
        <button
          onClick={() => {
            if (code.trim() === '8888') {
              setOk(true)
              logAdmin({ user: s.user?.id, action: 'login_admin', note: s.name })
            } else s.toastMsg('Sai mã quản trị', 'warn')
          }}
          className="btn-mystic w-full py-2 text-[11px]"
        >
          Mở khoá
        </button>
      </Panel>
    )
  }

  const gm = async (action, note) => {
    await logAdmin({ user: s.user?.id, action, note })
    listAdminLogs()
      .then(setLogs)
      .catch(() => {})
  }

  return (
    <Panel title="Bảng Điều Khiển GM" subtitle={`Server: Hồng Nguyệt · Online ${s.onlineCount}`} icon={Crown} onClose={onClose}>
      <div className="mb-3 grid grid-cols-2 gap-2">
        {[
          ['Người online', s.onlineCount, Users2],
          ['Cấp nhân vật', s.level, Zap],
          ['Vàng', s.gold, Coins],
          ['Bang hội', s.guild || '—', ShieldCheck],
        ].map(([k, v, Icon]) => (
          <div key={k} className="rounded-xl border border-white/10 bg-black/25 px-3 py-2">
            <p className="text-[10px] text-fuchsia-100/40">{k}</p>
            <p className="truncate text-sm font-bold text-fuchsia-50">{v}</p>
          </div>
        ))}
      </div>

      <p className="panel-title mb-2">Lệnh GM (tài khoản hiện tại)</p>
      <div className="grid grid-cols-2 gap-2">
        <button
          onClick={() => {
            s.fullHeal()
            gm('gm_heal', 'Full HP/MP')
            s.toastMsg('Đã hồi đầy máu và linh lực', 'quest')
          }}
          className="btn-ghost-mystic py-2 text-[11px]"
        >
          Hồi đầy HP/MP
        </button>
        <button
          onClick={() => {
            s.addGold(10000)
            gm('gm_gold', '+10000 vàng')
            s.toastMsg('+10.000 vàng', 'info')
          }}
          className="btn-ghost-mystic py-2 text-[11px]"
        >
          +10.000 vàng
        </button>
        <button
          onClick={() => {
            s.addExp(5000)
            gm('gm_exp', '+5000 EXP')
            s.toastMsg('+5000 EXP', 'info')
          }}
          className="btn-ghost-mystic py-2 text-[11px]"
        >
          +5000 EXP
        </button>
        <button
          onClick={() => {
            s.addItem('p_hp_s', 10)
            gm('gm_item', 'p_hp_s x10')
            s.toastMsg('Nhận 10 bình máu', 'info')
          }}
          className="btn-ghost-mystic py-2 text-[11px]"
        >
          10 bình máu
        </button>
      </div>

      <p className="panel-title mb-2 mt-4">Nhật ký quản trị</p>
      <div className="max-h-40 space-y-1 overflow-y-auto">
        {logs.length === 0 && <p className="py-4 text-center text-[10px] text-fuchsia-100/35">Chưa có bản ghi</p>}
        {logs.map((l) => (
          <div key={l.id} className="flex items-center gap-2 rounded-lg bg-black/25 px-2 py-1.5 text-[10px]">
            <span className="text-fuchsia-300">{l.action}</span>
            <span className="flex-1 truncate text-fuchsia-100/45">{l.note}</span>
            <span className="text-fuchsia-100/25">{new Date(l.created).toLocaleTimeString('vi-VN')}</span>
          </div>
        ))}
      </div>
    </Panel>
  )
}

function Users2(props) {
  return <ShieldCheck {...props} />
}

export function SettingsPanel({ onClose }) {
  const s = useGame()
  const [saving, setSaving] = useState(false)

  return (
    <Panel title="Cài Đặt" subtitle="Đồ hoạ · Âm thanh · Tài khoản" icon={Cog} onClose={onClose}>
      <p className="panel-title mb-2">Chất lượng đồ hoạ</p>
      <div className="mb-4 grid grid-cols-3 gap-1 rounded-full bg-black/30 p-1">
        {[
          ['low', 'Thấp'],
          ['medium', 'Vừa'],
          ['high', 'Cao'],
        ].map(([k, label]) => (
          <button
            key={k}
            onClick={() => s.setQuality(k)}
            className={`rounded-full py-1.5 text-[11px] font-bold transition ${s.quality === k ? 'bg-gradient-to-r from-fuchsia-500 to-pink-400 text-[#210a32]' : 'text-fuchsia-100/60'}`}
          >
            {label}
          </button>
        ))}
      </div>

      <p className="panel-title mb-2">Âm thanh</p>
      <button onClick={() => s.toggleSound()} className="mb-4 flex w-full items-center gap-3 rounded-xl bg-black/25 px-3 py-2.5">
        {s.sound ? <Volume2 size={15} className="text-fuchsia-300" /> : <VolumeX size={15} className="text-fuchsia-100/40" />}
        <span className="flex-1 text-left text-[11px] text-fuchsia-50">Hiệu ứng & nhạc nền</span>
        <span className={`h-5 w-9 rounded-full p-0.5 transition ${s.sound ? 'bg-fuchsia-400' : 'bg-white/15'}`}>
          <span className={`block h-4 w-4 rounded-full bg-white transition ${s.sound ? 'translate-x-4' : ''}`} />
        </span>
      </button>

      <p className="panel-title mb-2">Tài khoản</p>
      <div className="mb-4 rounded-xl bg-black/25 px-3 py-2.5">
        <p className="truncate text-[11px] text-fuchsia-50">{s.user?.email || 'Khách'}</p>
        <p className="mt-0.5 text-[10px] text-fuchsia-100/40">ID: {s.user?.id || '—'}</p>
      </div>

      <button
        onClick={async () => {
          setSaving(true)
          try {
            await updatePlayer(s.playerId, { x: s.x, z: s.z, gold: s.gold, level: s.level, exp: s.exp })
            s.toastMsg('Đã lưu tiến trình', 'quest')
          } catch {
            s.toastMsg('Lưu thất bại', 'warn')
          } finally {
            setSaving(false)
          }
        }}
        className="btn-mystic mb-2 w-full py-2 text-[11px] disabled:opacity-60"
        disabled={saving}
      >
        Lưu tiến trình ngay
      </button>
      <button onClick={() => s.logoutGame()} className="btn-ghost-mystic flex w-full items-center justify-center gap-1.5 py-2 text-[11px]">
        <LogOut size={12} /> Đăng xuất
      </button>
      <p className="mt-3 text-center text-[9px] leading-relaxed text-fuchsia-100/25">Hồng Nguyệt 4D · phiên bản 1.0.0 · Tiến trình tự động lưu mỗi 10 giây</p>
    </Panel>
  )
}
