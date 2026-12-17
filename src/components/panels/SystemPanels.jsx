import { useEffect, useState } from 'react'
import { useGame } from '../../lib/store'
import { listAdminLogs, logAdmin, updatePlayer } from '../../lib/api'
import Panel from '../Panel'
import { Map as MapIcon, ShieldCheck, Settings as Cog, LogOut, Volume2, VolumeX, Crosshair, Crown, Coins, Zap } from 'lucide-react'

const REGIONS = [
  {id:'central',name:'Trung Tâm Thành Phố',type:'Thành phố',zone:'Khu lõi đô thị',x:0,z:0,sx:500,sy:325,lv:1,color:'#d946ef',detail:'Future Tower, quảng trường trung tâm, trung tâm hành chính và ga metro.'},
  {id:'shopping',name:'Khu Thương Mại',type:'Phường',zone:'Mua sắm · Thời trang · Công nghệ',x:-26,z:12,sx:390,sy:345,lv:2,color:'#ec4899',detail:'Trung tâm mua sắm, chợ đêm, cửa hàng và dịch vụ.'},
  {id:'fun',name:'Khu Giải Trí',type:'Phường',zone:'Arcade · Nightlife · Sự kiện',x:28,z:8,sx:620,sy:350,lv:3,color:'#d946ef',detail:'Khu trò chơi, sân khấu, rạp chiếu phim và sự kiện.'},
  {id:'school',name:'Khu Trường Học',type:'Phường',zone:'Học viện · Campus · Thể thao',x:30,z:-65,sx:690,sy:185,lv:2,color:'#38bdf8',detail:'Trường học, học viện, sân vận động và nhiệm vụ học đường.'},
  {id:'factory',name:'Khu Công Nghiệp',type:'Phường',zone:'Sản xuất · Kho vận · R&D',x:48,z:65,sx:690,sy:475,lv:5,color:'#60a5fa',detail:'Nhà máy, kho hàng, trung tâm nghiên cứu và nhiệm vụ sản xuất.'},
  {id:'sakura',name:'Công Viên Hoa Anh Đào',type:'Phường',zone:'Đền Nhật · Công viên · Văn hóa',x:-72,z:48,sx:300,sy:440,lv:2,color:'#4ade80',detail:'Rừng sakura, cổng Torii, đền cổ và khu dã ngoại.'},
  {id:'harbor',name:'Cảng Tokyo Bay',type:'Thị trấn',zone:'Cảng · Phà · Du lịch',x:90,z:125,sx:820,sy:555,lv:4,color:'#38bdf8',detail:'Cảng biển, bến phà, sân bay và tuyến vận tải đường thủy.'},
  {id:'sakura-town',name:'Thị Trấn Sakura',type:'Thị trấn',zone:'Phố Nhật · Nhà thấp tầng',x:-100,z:-30,sx:230,sy:245,lv:3,color:'#f59e0b',detail:'Phố Nhật truyền thống, quán ăn, nhà trọ và lễ hội hoa anh đào.'},
  {id:'minami',name:'Thị Trấn Minami',type:'Thị trấn',zone:'Khu dân cư · Chợ địa phương',x:-105,z:100,sx:360,sy:555,lv:3,color:'#f59e0b',detail:'Khu dân cư yên bình, chợ địa phương và nhiệm vụ cộng đồng.'},
  {id:'north',name:'Phường Bắc',type:'Phường',zone:'Khu dân cư W-03',x:0,z:-140,sx:500,sy:95,lv:2,color:'#38bdf8',detail:'Khu dân cư phía bắc, chung cư và dịch vụ công cộng.'},
  {id:'west',name:'Phường Tây',type:'Phường',zone:'Khu dân cư W-02',x:-150,z:-55,sx:100,sy:240,lv:2,color:'#38bdf8',detail:'Khu dân cư phía tây và tuyến đường kết nối ngoại ô.'},
  {id:'east',name:'Phường Đông',type:'Phường',zone:'Khu dân cư W-04',x:150,z:-30,sx:900,sy:255,lv:2,color:'#38bdf8',detail:'Khu dân cư phía đông, trung tâm dịch vụ và công viên ven sông.'},
  {id:'southwest',name:'Phường Tây Nam',type:'Phường',zone:'Khu dân cư W-01',x:-145,z:110,sx:100,sy:510,lv:2,color:'#38bdf8',detail:'Khu dân cư mới, công viên và khu vui chơi gia đình.'},
  {id:'southeast',name:'Phường Đông Nam',type:'Phường',zone:'Khu dân cư W-05',x:150,z:110,sx:900,sy:505,lv:2,color:'#38bdf8',detail:'Khu dân cư ven vịnh và các tuyến đường cảng.'},
  {id:'north-village',name:'Xã Ngoại Ô Bắc',type:'Xã',zone:'Nông trại · Sinh thái',x:-165,z:-150,sx:170,sy:100,lv:1,color:'#84cc16',detail:'Nông trại, cối xay gió, khu sinh thái và nghỉ dưỡng.'},
  {id:'west-village',name:'Xã Ngoại Ô Tây',type:'Xã',zone:'Thị trấn vệ tinh · Công nghiệp nhẹ',x:-190,z:-5,sx:55,sy:365,lv:1,color:'#84cc16',detail:'Cụm dân cư vệ tinh, xưởng thủ công và đường kết nối.'},
  {id:'east-village',name:'Xã Ngoại Ô Đông',type:'Xã',zone:'Nông nghiệp · Ven sông',x:190,z:20,sx:955,sy:390,lv:1,color:'#84cc16',detail:'Vùng ven sông, nông nghiệp và làng nghề.'},
  {id:'south-village',name:'Xã Ngoại Ô Nam',type:'Xã',zone:'Trang trại · Cộng đồng',x:-40,z:185,sx:480,sy:625,lv:1,color:'#84cc16',detail:'Trang trại, nhà ở cộng đồng và khu nghỉ dưỡng.'},
  {id:'highland',name:'Xã Cao Nguyên',type:'Xã',zone:'Núi · Thiên nhiên · Khám phá',x:115,z:-180,sx:850,sy:90,lv:7,color:'#84cc16',detail:'Đồi núi, rừng sâu, điểm ngắm cảnh và nhiệm vụ khám phá.'},
]
const DISTRICTS = [['Thành phố','#d946ef'],['Thị trấn','#f59e0b'],['Phường','#38bdf8'],['Xã','#84cc16'],['Công viên / Thiên nhiên','#4ade80'],['Sông / Vịnh','#38bdf8']]

export function MapPanel({ onClose }) {
  const s = useGame()
  const [pos, setPos] = useState({x:s.x||0,z:s.z||0})
  const [selected, setSelected] = useState(REGIONS[0])
  const [filter, setFilter] = useState('Tất cả')
  useEffect(() => {
    const t = setInterval(() => { const st=useGame.getState(); setPos({x:st.x||0,z:st.z||0}) }, 350)
    return () => clearInterval(t)
  }, [])
  const visible = filter === 'Tất cả' ? REGIONS : REGIONS.filter((r) => r.type === filter)
  const playerX = 500 + pos.x * 2
  const playerY = 325 + pos.z * 1.35
  const travel = () => {
    s.teleportTo({x:selected.x,z:selected.z})
    s.toastMsg('Đang di chuyển đến ' + selected.name,'quest')
    onClose()
  }

  return (
    <Panel title="Bản Đồ Thế Giới Mở" subtitle="Tokyo Metropolitan Region · Chọn khu vực để xem thông tin và dịch chuyển" icon={MapIcon} onClose={onClose} wide>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {['Tất cả','Thành phố','Thị trấn','Phường','Xã'].map((v) => <button key={v} onClick={() => setFilter(v)} className={'rounded-full border px-3 py-1.5 text-[10px] font-bold ' + (filter===v?'border-fuchsia-300 bg-fuchsia-500/25 text-white':'border-white/10 bg-black/20 text-fuchsia-100/55')}>{v}</button>)}
      </div>
      <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_210px]">
        <div className="min-w-0 overflow-hidden rounded-2xl border border-fuchsia-300/30 bg-[#071629]">
          <svg viewBox="0 0 1000 650" role="img" aria-label="Bản đồ thành phố, thị trấn, xã và phường" className="block h-auto w-full">
            <defs>
              <linearGradient id="cityLand" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#174d4a"/><stop offset="1" stopColor="#10283e"/></linearGradient>
              <linearGradient id="citySea" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#075985"/><stop offset="1" stopColor="#082f49"/></linearGradient>
              <pattern id="cityGrid" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M28 0H0V28" fill="none" stroke="#a5f3fc" strokeOpacity=".08"/></pattern>
              <filter id="cityGlow"><feGaussianBlur stdDeviation="3" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
            </defs>
            <rect width="1000" height="650" fill="url(#cityLand)"/><rect width="1000" height="650" fill="url(#cityGrid)"/>
            <path d="M0 0H1000V70L900 95 780 65 650 90 510 55 380 90 240 58 100 100 0 72Z" fill="#285b48"/>
            <path d="M0 565Q130 530 230 580T470 590Q620 550 740 590T1000 555V650H0Z" fill="#1b594b"/>
            <path d="M760 650Q720 585 785 540T820 455Q855 400 1000 415V650Z" fill="url(#citySea)" stroke="#38bdf8" strokeOpacity=".7" strokeWidth="3"/>
            <path d="M80 330Q180 275 250 320T420 300Q540 250 650 300T890 260" fill="none" stroke="#38bdf8" strokeWidth="16" opacity=".3"/>
            <path d="M80 330Q180 275 250 320T420 300Q540 250 650 300T890 260" fill="none" stroke="#7dd3fc" strokeWidth="2"/>
            <g fill="none" strokeLinecap="round">
              <path d="M35 330Q150 160 300 220T520 165T950 225" stroke="#e879f9" strokeWidth="8"/>
              <path d="M50 470Q230 390 330 420T590 420T900 320" stroke="#e879f9" strokeWidth="7"/>
              <path d="M180 40Q260 160 420 210T650 300T790 500" stroke="#67e8f9" strokeWidth="6"/>
              <path d="M80 570Q240 500 330 420T500 320T720 130" stroke="#67e8f9" strokeWidth="5"/>
              <path d="M500 30V610M100 325H920" stroke="#e2e8f0" strokeWidth="3" strokeDasharray="12 9" opacity=".65"/>
              <path d="M250 80L360 570M750 65L620 565" stroke="#fbbf24" strokeWidth="3" strokeDasharray="16 10" opacity=".75"/>
            </g>
            <g fill="#1e3a5f" stroke="#67e8f9" strokeOpacity=".3" opacity=".65">{Array.from({length:18},(_,i)=><rect key={i} x={250+(i%6)*82} y={220+Math.floor(i/6)*64} width="62" height="42" rx="6"/>)}</g>
            <g filter="url(#cityGlow)"><circle cx="500" cy="325" r="83" fill="#c026d3" fillOpacity=".13" stroke="#e879f9" strokeWidth="3"/><circle cx="500" cy="325" r="62" fill="none" stroke="#f0abfc" strokeDasharray="5 8" strokeWidth="2"/><path d="M500 260L510 315L500 325L490 315Z" fill="#fb7185"/></g>
            <g fontFamily="Arial,sans-serif" fontWeight="700" textAnchor="middle" fill="#f8fafc" stroke="#071629" strokeWidth="4" paintOrder="stroke"><text x="500" y="385" fontSize="20">TRUNG TÂM THÀNH PHỐ</text><text x="500" y="407" fontSize="11" fill="#f5d0fe">FUTURE TOWER · CENTRAL PLAZA</text><text x="880" y="605" fontSize="18" fill="#bae6fd">TOKYO BAY</text><text x="500" y="38" fontSize="14" fill="#d9f99d">VÙNG NGOẠI Ô & CAO NGUYÊN</text></g>
            {visible.map((r) => <g key={r.id} onClick={() => setSelected(r)} style={{cursor:'pointer'}}><circle cx={r.sx} cy={r.sy} r={selected.id===r.id?17:11} fill={r.color} fillOpacity=".25" stroke={r.color} strokeWidth={selected.id===r.id?4:2} filter="url(#cityGlow)"/><circle cx={r.sx} cy={r.sy} r="4.5" fill={r.color} stroke="#fff" strokeWidth="1.2"/><text x={r.sx} y={r.sy-20} textAnchor="middle" fontSize="12" fontWeight="700" fill="#fff" stroke="#071629" strokeWidth="3" paintOrder="stroke">{r.name}</text></g>)}
            <g><circle cx={playerX} cy={playerY} r="12" fill="#34d399" fillOpacity=".22"/><circle cx={playerX} cy={playerY} r="5" fill="#34d399" stroke="#fff" strokeWidth="2"/></g>
            <g transform="translate(955 40)" fill="#e0f2fe" textAnchor="middle"><path d="M0 -22L8 0L0 22L-8 0Z"/><text y="38" fontSize="12">N</text></g>
          </svg>
          <div className="flex flex-wrap justify-between gap-2 border-t border-white/10 bg-black/25 px-3 py-2 text-[9px] text-cyan-100/65"><span>Vị trí: X {pos.x.toFixed(0)} · Z {pos.z.toFixed(0)}</span><span>● Người chơi　● Khu vực　━ Đường chính　┄ Đường sắt</span></div>
        </div>
        <div className="space-y-3">
          <div className="rounded-xl border border-white/10 bg-black/25 p-3"><p className="mb-2 text-[10px] font-black uppercase tracking-widest text-fuchsia-200">Chú thích khu vực</p>{DISTRICTS.map(([name,color])=><div key={name} className="mb-2 flex items-center gap-2 text-[10px] text-fuchsia-50/75"><span className="h-2.5 w-2.5 rounded-sm" style={{background:color,boxShadow:'0 0 8px '+color}}/>{name}</div>)}</div>
          <div className="rounded-xl border border-fuchsia-300/25 bg-fuchsia-500/[.07] p-3"><p className="text-[9px] font-bold uppercase tracking-widest text-fuchsia-200/60">Khu vực đang chọn</p><p className="mt-1 text-sm font-black text-white">{selected.name}</p><p className="mt-1 text-[10px] font-bold" style={{color:selected.color}}>{selected.type} · {selected.zone}</p><p className="mt-2 text-[10px] leading-relaxed text-fuchsia-100/65">{selected.detail}</p><p className="mt-2 text-[9px] text-fuchsia-100/45">Cấp đề xuất: Lv.{selected.lv}</p><button onClick={travel} className="btn-mystic mt-3 w-full py-2 text-[10px]">Di chuyển đến đây</button></div>
          <div className="rounded-xl border border-white/10 bg-black/25 p-3"><p className="mb-2 text-[10px] font-black uppercase tracking-widest text-fuchsia-200">Quy mô thế giới</p><p className="text-[10px] text-fuchsia-100/65">• Thành phố lõi: 25–30 km²</p><p className="text-[10px] text-fuchsia-100/65">• Thị trấn: 15–20 km²</p><p className="text-[10px] text-fuchsia-100/65">• Phường & xã: các vùng ngoại vi</p><p className="mt-2 text-[9px] text-amber-200/70">Sơ đồ gameplay; tỷ lệ và địa hình sẽ tiếp tục mở rộng.</p></div>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">{visible.map((r)=><button key={r.id} onClick={()=>setSelected(r)} className={'min-w-0 rounded-xl border px-2.5 py-2 text-left '+(selected.id===r.id?'border-fuchsia-300/60 bg-fuchsia-500/15':'border-white/10 bg-black/20')}><span className="block truncate text-[10px] font-bold text-white">{r.name}</span><span className="mt-0.5 block truncate text-[9px]" style={{color:r.color}}>{r.type} · Lv.{r.lv}</span></button>)}</div>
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
