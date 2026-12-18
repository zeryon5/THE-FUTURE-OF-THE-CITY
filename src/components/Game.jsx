import { useEffect, useRef, useState } from 'react'
import { useGame } from '../lib/store'
import { GameEngine } from '../game/engine'
import { CLASSES, NPCS, QUESTS, SKILLS, expToLevel } from '../data/gameData'
import { listOnlinePlayers, listChat, updatePlayer, getMyPlayer, sendChat } from '../lib/api'
import Hud from './Hud'
import MobileControls from './MobileControls'
import { CharPanel, BagPanel, SkillPanel, QuestPanel } from './panels/CorePanels'
import { ShopPanel, GuildPanel, ChatPanel } from './panels/SocialPanels'
import { MapPanel, AdminPanel, SettingsPanel } from './panels/SystemPanels'
import { MessageSquare, X } from 'lucide-react'

const PANELS = {
  char: CharPanel,
  bag: BagPanel,
  quest: QuestPanel,
  skill: SkillPanel,
  shop: ShopPanel,
  guild: GuildPanel,
  chat: ChatPanel,
  map: MapPanel,
  admin: AdminPanel,
  settings: SettingsPanel,
}

const REGION_NAMES = [
  [70, 'Quảng Trường Nguyệt Quang'],
  [40, 'Rừng Hoa Đào'],
  [70, 'Hồ Linh Nguyệt'],
  [95, 'Di Tích Vân Cổ'],
  [120, 'Huyền Vũ Sơn'],
  [999, 'Điện Hồng Nguyệt'],
]

const regionOf = (x, z) => {
  const d = Math.hypot(x, z)
  if (z < -95 && Math.abs(x) < 40) return 'Điện Hồng Nguyệt'
  for (const [r, name] of REGION_NAMES) if (d < r) return name
  return 'Huyền Vũ Sơn'
}

export default function Game() {
  const canvasRef = useRef(null)
  const engineRef = useRef(null)
  const lastPos = useRef({ x: 0, z: 16 })
  const saveRef = useRef(0)

  const s = useGame()
  const cls = CLASSES[s.cls] || CLASSES.swordsman
  const skills = (cls.skills || []).map((id) => SKILLS[id]).filter(Boolean)

  const [dmgs, setDmgs] = useState([])
  const [fps, setFps] = useState(60)
  const [target, setTarget] = useState(null)
  const [dead, setDead] = useState(false)
  const [flash, setFlash] = useState(0)
  const [banner, setBanner] = useState(null)
  const [region, setRegion] = useState('Quảng Trường Nguyệt Quang')
  const [npcNear, setNpcNear] = useState(null)
  const [dialog, setDialog] = useState(null)
  const [clock, setClock] = useState(0)
  const [isPortraitMobile, setIsPortraitMobile] = useState(() => window.matchMedia('(max-width: 900px) and (orientation: portrait)').matches)

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 900px) and (orientation: portrait)')
    const update = () => setIsPortraitMobile(mq.matches)
    update()
    mq.addEventListener?.('change', update)
    window.addEventListener('orientationchange', update)
    window.addEventListener('resize', update)
    return () => { mq.removeEventListener?.('change', update); window.removeEventListener('orientationchange', update); window.removeEventListener('resize', update) }
  }, [])

  // ---------- engine bootstrap ----------
  useEffect(() => {
    const st = useGame.getState()
    const eng = new GameEngine(canvasRef.current, {
      classId: st.cls,
      quality: st.quality,
      onDamage: ({ x, y, amount, crit, visible }) => {
        if (!visible) return
        const id = `${Date.now()}-${Math.random()}`
        setDmgs((d) => [...d.slice(-24), { id, x, y, amount, crit }])
        setTimeout(() => setDmgs((d) => d.filter((i) => i.id !== id)), 950)
      },
      onKill: ({ type, name, exp, gold, drops, isBoss }) => {
        const S = useGame.getState()
        S.addExp(exp)
        S.addGold(gold)
        S.progressQuest(type)
        if (isBoss) {
          S.addGems(5)
          S.toastMsg(`⚔️ Hạ gục ${name}! +5 kim cương`, 'levelup')
        }
        ;(drops || []).forEach((id) => {
          S.addItem(id, 1)
        })
        if (drops?.length) S.toastMsg(`Nhặt được ${drops.length} vật phẩm`, 'info')
      },
      onPlayerHit: ({ amount }) => {
        const S = useGame.getState()
        const nhp = Math.max(0, S.hp - amount)
        useGame.setState({ hp: nhp })
        setFlash(1)
        setTimeout(() => setFlash(0), 180)
        if (nhp <= 0) {
          setDead(true)
          eng.setDead(true)
          eng.setPaused(true)
        }
      },
      onPos: ({ x, z }) => {
        lastPos.current = { x, z }
        useGame.setState({ x, z, position: { x, z } })
      },
      onFps: (f) => setFps(f),
      onNotice: (msg) => useGame.getState().toastMsg(msg, 'warn'),
      onSpendMp: (cost) => {
        const S = useGame.getState()
        if (S.mp < cost) return false
        useGame.setState({ mp: S.mp - cost })
        return true
      },
      onSkill: ({ skill }) => {
        setBanner({ name: skill.name, color: skill.color, id: Date.now() })
        setTimeout(() => setBanner((b) => (b && Date.now() - b.id > 1000 ? null : b)), 1100)
      },
      onTargetInfo: (t) => setTarget(t),
    })
    engineRef.current = eng
    eng.setStats({ atk: st.atk, def: st.def, crit: st.crit, hpMax: st.maxHp })
    if (Number.isFinite(st.x) && Number.isFinite(st.z)) {
      eng.player.position.x = st.x
      eng.player.position.z = st.z
    }

    return () => {
      eng.dispose()
      engineRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ---------- sync stats ----------
  useEffect(() => {
    engineRef.current?.setStats({ atk: s.atk, def: s.def, crit: s.crit, hpMax: s.maxHp })
  }, [s.atk, s.def, s.crit, s.maxHp])

  // ---------- quality ----------
  useEffect(() => {
    const eng = engineRef.current
    if (!eng) return
    eng.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, s.quality === 'high' ? 2 : 1.35))
    eng.renderer.shadowMap.enabled = s.quality === 'high'
    eng.scene.traverse((o) => {
      if (o.isMesh && o.material) o.material.needsUpdate = true
    })
  }, [s.quality])

  // ---------- teleport ----------
  useEffect(() => {
    if (!s.teleportTo || !engineRef.current) return
    const eng = engineRef.current
    if (Number.isFinite(s.teleportTo.x) && Number.isFinite(s.teleportTo.z)) {
      eng.player.position.x = s.teleportTo.x
      eng.player.position.z = s.teleportTo.z
    }
  }, [s.teleportTo])

  // ---------- pause when panel/dialog open ----------
  useEffect(() => {
    const eng = engineRef.current
    if (eng && !dead) eng.setPaused(!!s.panel)
  }, [s.panel, dead])

  // ---------- region + npc proximity ----------
  useEffect(() => {
    const t = setInterval(() => {
      const st = useGame.getState()
      setRegion(regionOf(st.x, st.z))
      const eng = engineRef.current
      if (!eng) return
      const p = eng.player.position
      let near = null
      eng.npcs?.forEach((n) => {
        if (Math.hypot(n.group.position.x - p.x, n.group.position.z - p.z) < 4.5) near = n
      })
      setNpcNear(near)
      setClock((c) => c + 1)
    }, 500)
    return () => clearInterval(t)
  }, [])

  // ---------- multiplayer + chat + autosave ----------
  useEffect(() => {
    if (!s.user?.id) return
    let alive = true

    const syncPlayers = async () => {
      try {
        const players = await listOnlinePlayers()
        if (!alive) return
        const S = useGame.getState()
        useGame.setState({ onlinePlayers: players, onlineCount: players.filter((p) => p.online).length })
        engineRef.current?.syncRemote(players, S.playerId)
      } catch {
        /* offline */
      }
    }

    const syncChat = async () => {
      try {
        const list = await listChat(40)
        if (!alive) return
        const S = useGame.getState()
        const prevLen = S.chatLog.length
        useGame.setState({ chatLog: list })
        if (list.length > prevLen && S.chatTab !== 'world' && S.panel !== 'chat') S.bumpUnread(list.length - prevLen)
      } catch {
        /* offline */
      }
    }

    const save = async () => {
      const S = useGame.getState()
      if (!S.playerId) return
      try {
        await updatePlayer(S.playerId, {
          name: S.name,
          class: S.cls,
          level: S.level,
          exp: S.exp,
          gold: S.gold,
          gems: S.gems,
          inventory: S.inventory,
          equipment: S.equipment,
          quests: { active: S.quests, completed: S.completed, killCount: S.killCount },
          x: Math.round(lastPos.current.x),
          z: Math.round(lastPos.current.z),
          guild: S.guild || '',
          online: true,
        })
      } catch {
        /* silent */
      }
    }

    syncPlayers()
    syncChat()
    const t1 = setInterval(syncPlayers, 3200)
    const t2 = setInterval(syncChat, 4200)
    const t3 = setInterval(save, 10000)
    return () => {
      alive = false
      clearInterval(t1)
      clearInterval(t2)
      clearInterval(t3)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.user?.id, s.playerId])

  // ---------- keyboard ----------
  useEffect(() => {
    const onKey = (e) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      const S = useGame.getState()
      const map = { KeyB: 'bag', KeyC: 'char', KeyL: 'quest', KeyK: 'skill', KeyM: 'map', KeyU: 'shop', KeyG: 'guild' }
      if (map[e.code]) {
        e.preventDefault()
        S.setPanel(map[e.code])
      }
      if (e.code === 'Enter' && !S.panel) S.setPanel('chat')
      if (e.code === 'Escape') S.setPanel(null)
      if (['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(e.code)) {
        e.preventDefault()
        engineRef.current?.useSkill(Number(e.code.slice(-1)) - 1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const attack = () => engineRef.current?.attack()

  const talk = () => {
    if (!npcNear) return
    const S = useGame.getState()
    const offer = QUESTS.find((q) => q.giver === npcNear.id && !S.completed.includes(q.id) && !S.quests.some((a) => a.id === q.id))
    setDialog({ npc: npcNear, quest: offer || null })
    const talkQuest = S.quests.find((q) => {
      const def = QUESTS.find((d) => d.id === q.id)
      return def?.type === 'talk' && def.target === npcNear.id
    })
    if (talkQuest) S.progressQuest(npcNear.id)
    if (offer) {
      S.addQuest(offer.id)
      const def = QUESTS.find((d) => d.id === offer.id)
      if (def?.type === 'talk') S.progressQuest(offer.target)
    }
  }

  useEffect(() => {
    const onInteractKey = (e) => {
      if (e.code !== 'KeyE' || e.repeat || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (npcNear && !dialog && !s.panel) {
        e.preventDefault()
        talk()
      }
    }
    window.addEventListener('keydown', onInteractKey)
    return () => window.removeEventListener('keydown', onInteractKey)
  }, [npcNear, dialog, s.panel])

  const AtkPanel = s.panel ? PANELS[s.panel] : null

  return (
    <div className="tfc-game-world fixed inset-0 overflow-hidden bg-[#080513]"><div className="pointer-events-none absolute inset-0 z-[2]" style={{ background: "radial-gradient(ellipse at 50% 0%, rgba(139,45,210,.16), transparent 55%), linear-gradient(180deg, rgba(12,5,28,.12), transparent 35%, rgba(8,3,20,.2))" }} /><div className="pointer-events-none absolute right-4 top-3 z-[3] hidden sm:block text-right" style={{ textShadow: "0 0 14px rgba(195,95,255,.8)" }}><p className="text-[10px] font-black tracking-[.28em] text-fuchsia-100/65">THE FUTURE</p><p className="text-[9px] tracking-[.35em] text-violet-200/45">OF THE CITY</p></div>
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full touch-none" />

      {/* hit flash */}
      <div
        className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-200"
        style={{ opacity: flash, background: 'radial-gradient(circle at 50% 55%, transparent 35%, rgba(244,63,94,.45) 100%)' }}
      />

      <Hud engineRef={engineRef} onPanel={(p) => s.setPanel(p)} onAttack={attack} target={target} fps={fps} region={region} />
      <MobileControls engineRef={engineRef} onAttack={attack} />

      {/* damage numbers */}
      <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
        {dmgs.map((d) => (
          <span
            key={d.id}
            className={`absolute -translate-x-1/2 font-black ${d.crit ? 'text-[19px] text-amber-300' : 'text-[14px] text-rose-100'}`}
            style={{ left: d.x, top: d.y, textShadow: '0 2px 6px rgba(0,0,0,.9)', animation: 'dmgFloat .95s ease-out forwards' }}
          >
            {d.amount}
            {d.crit ? '!' : ''}
          </span>
        ))}
      </div>

      {/* skill banner */}
      {banner && (
        <div className="pointer-events-none absolute left-1/2 top-[26%] z-30 -translate-x-1/2 text-center" style={{ animation: 'bannerIn .5s ease-out' }}>
          <p className="text-2xl font-black tracking-widest" style={{ color: banner.color, textShadow: `0 0 24px ${banner.color}` }}>
            {banner.name}
          </p>
        </div>
      )}

      {/* npc talk prompt */}
      {npcNear && !s.panel && !dialog && (
        <button
          onClick={talk}
          className="pointer-events-auto absolute bottom-[132px] left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full border border-amber-300/50 bg-black/70 px-4 py-2 text-[11px] font-bold text-amber-200 backdrop-blur hover:border-amber-300"
        >
          <MessageSquare size={13} /> Nói chuyện với {npcNear.name} <span className="rounded bg-amber-300/15 px-1.5 py-0.5 text-[9px]">E</span>
        </button>
      )}

      {/* npc dialog */}
      {dialog && (
        <div className="pointer-events-auto absolute inset-0 z-40 flex items-end justify-center bg-black/40 p-3 sm:items-center">
          <div className="glass w-full max-w-md rounded-2xl p-4" style={{ animation: 'panelIn .25s ease-out' }}>
            <div className="flex items-start gap-3">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-lg" style={{ background: `${dialog.npc.color}33`, border: `1px solid ${dialog.npc.color}88` }}>
                🧙
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-black" style={{ color: dialog.npc.color }}>
                  {dialog.npc.name}
                </p>
                <p className="text-[10px] text-fuchsia-100/45">{dialog.npc.role}</p>
              </div>
              <button onClick={() => setDialog(null)} className="text-fuchsia-100/50 hover:text-fuchsia-50">
                <X size={16} />
              </button>
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-fuchsia-100/75">
              {dialog.quest
                ? `Đạo hữu đã đến đúng lúc. Ta đang cần người giúp: ${dialog.quest.text}`
                : 'Đạo hữu cứ tự nhiên. Hồng Nguyệt giới này còn nhiều bí mật chờ ngươi khám phá.'}
            </p>
            {dialog.quest && (
              <div className="mt-3 rounded-xl border border-amber-300/25 bg-amber-300/[0.07] px-3 py-2">
                <p className="text-[11px] font-bold text-amber-100">📜 {dialog.quest.name}</p>
                <p className="mt-0.5 text-[10px] text-fuchsia-100/55">
                  Thưởng {dialog.quest.reward.exp} EXP · {dialog.quest.reward.gold} vàng
                </p>
              </div>
            )}
            <div className="mt-3 flex gap-2">
              <button onClick={() => setDialog(null)} className="btn-mystic flex-1 py-2 text-[11px]">
                Đã rõ
              </button>
              {dialog.npc.id === 'merchant' && (
                <button
                  onClick={() => {
                    setDialog(null)
                    s.setPanel('shop')
                  }}
                  className="btn-ghost-mystic flex-1 py-2 text-[11px]"
                >
                  Mở cửa hàng
                </button>
              )}
              {dialog.npc.id === 'guildmaster' && (
                <button
                  onClick={() => {
                    setDialog(null)
                    s.setPanel('guild')
                  }}
                  className="btn-ghost-mystic flex-1 py-2 text-[11px]"
                >
                  Bang hội
                </button>
              )}
              {dialog.npc.id === 'smith' && (
                <button
                  onClick={() => {
                    setDialog(null)
                    s.setPanel('shop')
                  }}
                  className="btn-ghost-mystic flex-1 py-2 text-[11px]"
                >
                  Cửa hàng rèn
                </button>
              )}
              {dialog.npc.id === 'elder' && (
                <button
                  onClick={() => {
                    setDialog(null)
                    s.setPanel('quest')
                  }}
                  className="btn-ghost-mystic flex-1 py-2 text-[11px]"
                >
                  Xem nhiệm vụ
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* death overlay */}
      {dead && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-black/75 backdrop-blur-sm">
          <p className="text-3xl font-black tracking-[0.3em] text-rose-400" style={{ textShadow: '0 0 30px rgba(244,63,94,.8)' }}>
            TỬ TRẬN
          </p>
          <p className="text-[11px] text-fuchsia-100/60">Ngươi đã gục ngã tại {region}</p>
          <button
            onClick={() => {
              const eng = engineRef.current
              eng?.respawnPlayer()
              eng?.setDead(false)
              eng?.setPaused(false)
              const S = useGame.getState()
              useGame.setState({ hp: S.maxHp, mp: S.maxMp })
              setDead(false)
            }}
            className="btn-mystic px-6 py-2.5 text-xs"
          >
            Hồi sinh tại Quảng Trường
          </button>
        </div>
      )}

      {/* panels */}
      {AtkPanel && <AtkPanel onClose={() => s.setPanel(null)} />}

      {isPortraitMobile && (
        <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-5 bg-[#10051d] px-8 text-center text-white">
          <div className="relative flex h-24 w-24 items-center justify-center rounded-3xl border border-fuchsia-300/60 bg-fuchsia-500/10 shadow-[0_0_40px_rgba(217,70,239,.3)]"><span className="text-5xl">📱</span><span className="absolute -right-3 -top-3 text-3xl">↻</span></div>
          <div><p className="text-xl font-black tracking-wide text-fuchsia-200">VUI LÒNG XOAY NGANG</p><p className="mt-2 max-w-xs text-sm text-fuchsia-100/65">THE FUTURE OF THE CITY được tối ưu để chơi ở chế độ màn hình ngang.</p></div>
        </div>
      )}

      <style>{`
        @keyframes dmgFloat { 0%{opacity:1;transform:translate(-50%,0) scale(.8)} 25%{transform:translate(-50%,-14px) scale(1.15)} 100%{opacity:0;transform:translate(-50%,-46px) scale(1)} }
        @keyframes bannerIn { from{opacity:0;transform:translate(-50%,10px) scale(.9)} to{opacity:1;transform:translate(-50%,0) scale(1)} }
      `}</style>
    </div>
  )
}
