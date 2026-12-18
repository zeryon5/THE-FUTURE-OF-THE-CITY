import { create } from 'zustand'
import { ITEMS, CLASSES, QUESTS, expToLevel, computeStats } from '../data/gameData'

let uidSeq = 1
const nextUid = () => `u${Date.now().toString(36)}${uidSeq++}`

function loadLocal(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

export const useGame = create((set, get) => ({
  // ---- session ----
  screen: 'loading', // loading | auth | create | game
  user: null,
  playerId: null,
  saving: false,
  lastSaved: null,

  // ---- character ----
  name: '',
  cls: 'swordsman',
  level: 1,
  exp: 0,
  gold: 500,
  gems: 50,
  hp: 320,
  mp: 80,
  maxHp: 320,
  maxMp: 80,
  atk: 24,
  def: 14,
  crit: 0.12,
  speed: 6.4,

  // ---- inventory ----
  inventory: [],
  equipment: { weapon: null, armor: null, accessory: null },

  // ---- quests ----
  quests: [],
  completed: [],
  killCount: {},

  // ---- ui ----
  panel: null,
  chatTab: 'world',
  chatLog: [],
  onlineCount: 0,
  onlinePlayers: [],
  guild: null,
  target: null,
  targetHp: 0,
  targetMaxHp: 0,
  targetName: '',
  targetLv: 1,
  skillCds: [0, 0, 0, 0],
  toast: null,
  levelUpFx: 0,
  settings: { quality: 'high', sound: true, showDmg: true, autoAttack: true },
  quality: 'high',
  sound: true,
  fps: 60,
  isMobile: typeof window !== 'undefined' && window.innerWidth < 900,
  position: { x: 0, z: 0 },
  x: 0,
  z: 16,
  teleportTo: null,
  unreadChat: 0,
  chatTab: 'world',

  // ============ actions ============
  setScreen: (s) => set({ screen: s }),
  setUser: (u) => set({ user: u }),

  setPanel: (p) => set({ panel: p === get().panel ? null : p }),

  toastMsg: (msg, type = 'info') => {
    set({ toast: { msg, type, id: Date.now() } })
    setTimeout(() => {
      if (get().toast?.msg === msg) set({ toast: null })
    }, 2800)
  },

  recompute: () => {
    const st = get()
    const cls = CLASSES[st.cls] || CLASSES.swordsman
    const s = computeStats(cls.base, cls.growth, st.level, st.equipment, st.inventory)
    set({
      maxHp: Math.round(s.hp),
      maxMp: Math.round(s.mp),
      atk: Math.round(s.atk),
      def: Math.round(s.def),
      crit: s.crit,
      speed: s.speed,
      hp: Math.min(st.hp || Math.round(s.hp), Math.round(s.hp)),
      mp: Math.min(st.mp || Math.round(s.mp), Math.round(s.mp)),
    })
  },

  initCharacter: (data) => {
    const cls = data.cls || data.class || 'swordsman'
    set({
      playerId: data.id || null,
      name: data.name || 'Vô Danh',
      cls,
      level: data.level || 1,
      exp: data.exp || 0,
      gold: data.gold ?? 500,
      gems: data.gems ?? 50,
      inventory: data.inventory || [],
      equipment: data.equipment || { weapon: null, armor: null, accessory: null },
      quests: data.quests?.active || [],
      completed: data.quests?.completed || [],
      killCount: data.quests?.killCount || {},
      guild: data.guild || null,
      x: data.x ?? 0,
      z: data.z ?? 16,
      position: { x: data.x ?? 0, z: data.z ?? 16 },
    })
    get().recompute()
    set({ hp: get().maxHp, mp: get().maxMp })
  },

  setPosition: (x, z) => set({ position: { x, z } }),
  setFps: (f) => set({ fps: f }),

  addItem: (itemId, qty = 1) => {
    const item = ITEMS[itemId]
    if (!item) return
    const inv = [...get().inventory]
    if (item.type === 'consumable') {
      const found = inv.find((i) => i.id === itemId)
      if (found) found.qty = Math.min(item.stack || 99, found.qty + qty)
      else inv.push({ uid: nextUid(), id: itemId, qty })
    } else {
      for (let i = 0; i < qty; i++) inv.push({ uid: nextUid(), id: itemId, qty: 1 })
    }
    set({ inventory: inv })
  },

  removeItem: (uid, qty = 1) => {
    const inv = get()
      .inventory.map((i) => ({ ...i }))
      .filter((i) => {
        if (i.uid !== uid) return true
        i.qty -= qty
        return i.qty > 0
      })
    set({ inventory: inv })
  },

  useItem: (uid) => {
    const inv = get().inventory
    const entry = inv.find((i) => i.uid === uid)
    if (!entry) return
    const item = ITEMS[entry.id]
    if (!item || item.type !== 'consumable') return
    const eff = item.effect || {}
    const st = get()
    if (eff.hp) {
      const nhp = Math.min(st.maxHp, st.hp + eff.hp)
      if (nhp === st.hp) {
        st.toastMsg('Máu đã đầy', 'warn')
        return
      }
      set({ hp: nhp })
      st.toastMsg(`+${Math.min(eff.hp, st.maxHp - st.hp)} HP`, 'heal')
    }
    if (eff.mp) {
      set({ mp: Math.min(st.maxMp, st.mp + eff.mp) })
      st.toastMsg(`+${eff.mp} MP`, 'mana')
    }
    if (eff.exp) {
      get().addExp(eff.exp)
    }
    get().removeItem(uid, 1)
  },

  equipItem: (uid) => {
    const entry = get().inventory.find((i) => i.uid === uid)
    if (!entry) return
    const item = ITEMS[entry.id]
    if (!item || !item.slot) return
    if (item.lv && item.lv > get().level) {
      get().toastMsg(`Cần đạt cấp ${item.lv} để trang bị`, 'warn')
      return
    }
    const eq = { ...get().equipment }
    const prev = eq[item.slot]
    eq[item.slot] = entry.id
    // remove new item from inventory, put prev back
    let inv = get().inventory.filter((i) => i.uid !== uid)
    if (prev) inv = [...inv, { uid: nextUid(), id: prev, qty: 1 }]
    set({ equipment: eq, inventory: inv })
    get().recompute()
  },

  unequipItem: (slot) => {
    const eq = { ...get().equipment }
    const cur = eq[slot]
    if (!cur) return
    eq[slot] = null
    set({ equipment: eq, inventory: [...get().inventory, { uid: nextUid(), id: cur, qty: 1 }] })
    get().recompute()
  },

  addExp: (amount) => {
    let { exp, level } = get()
    exp += amount
    let leveled = false
    while (exp >= expToLevel(level) && level < 65) {
      exp -= expToLevel(level)
      level++
      leveled = true
    }
    set({ exp, level })
    if (leveled) {
      get().recompute()
      set({ hp: get().maxHp, mp: get().maxMp, levelUpFx: Date.now() })
      get().toastMsg(`🎉 Lên cấp ${level}!`, 'levelup')
    }
  },

  addGold: (n) => set({ gold: Math.max(0, get().gold + n) }),
  addGems: (n) => set({ gems: Math.max(0, get().gems + n) }),

  pushChat: (msg) =>
    set((s) => ({ chatLog: [...s.chatLog.slice(-120), { ...msg, _k: nextUid() }] })),

  setChatLog: (log) => set({ chatLog: log.slice(-120) }),

  addQuest: (questId) => {
    const q = QUESTS.find((x) => x.id === questId)
    if (!q) return
    if (get().quests.some((x) => x.id === questId) || get().completed.includes(questId)) return
    set({ quests: [...get().quests, { id: questId, progress: 0 }] })
    get().toastMsg(`📜 Nhận nhiệm vụ: ${q.name}`, 'quest')
  },

  progressQuest: (mobId) => {
    const st = get()
    const updated = st.quests.map((q) => {
      const def = QUESTS.find((x) => x.id === q.id)
      if (!def) return q
      const targetMatch =
        def.target === mobId || (def.type === 'boss' && mobId === 'boss') || def.target === 'any'
      if (!targetMatch) return q
      return { ...q, progress: Math.min(def.need, q.progress + 1) }
    })
    const completedNow = []
    const remaining = []
    updated.forEach((q) => {
      const def = QUESTS.find((x) => x.id === q.id)
      if (def && q.progress >= def.need) completedNow.push(def)
      else remaining.push(q)
    })
    set({ quests: remaining })
    completedNow.forEach((def) => {
      set({ completed: [...get().completed, def.id] })
      get().addExp(def.reward.exp || 0)
      get().addGold(def.reward.gold || 0)
      get().addGems(def.reward.gems || 0)
      ;(def.reward.items || []).forEach((it) => get().addItem(it, 1))
      get().toastMsg(`✅ Hoàn thành: ${def.name} (+${def.reward.exp} EXP)`, 'quest')
      if (def.next) setTimeout(() => get().addQuest(def.next), 1200)
    })
  },

  setTarget: (t) => set({ target: t }),

  setGuild: (g) => set({ guild: g }),

  setChatTab: (tab) => set({ chatTab: tab, unreadChat: tab === 'world' ? 0 : get().unreadChat }),

  bumpUnread: (n = 1) => set({ unreadChat: get().unreadChat + n }),

  setQuality: (q) => {
    set({ quality: q, settings: { ...get().settings, quality: q } })
    try {
      localStorage.setItem('hn_settings', JSON.stringify({ quality: q, sound: get().sound }))
    } catch {
      /* ignore */
    }
  },

  toggleSound: () => {
    const v = !get().sound
    set({ sound: v, settings: { ...get().settings, sound: v } })
    try {
      localStorage.setItem('hn_settings', JSON.stringify({ quality: get().quality, sound: v }))
    } catch {
      /* ignore */
    }
  },

  fullHeal: () => set({ hp: get().maxHp, mp: get().maxMp }),

  teleportTo: ({ x, z }) => set({ teleportTo: { x, z, t: Date.now() } }),

  logoutGame: () => {
    try {
      localStorage.removeItem('hn4d_token')
      localStorage.removeItem('hn4d_refresh_token')
      localStorage.removeItem('hn4d_user')
      localStorage.removeItem('hn_token')
      localStorage.removeItem('hn_user')
    } catch {
      /* ignore */
    }
    set({ screen: 'auth', user: null, playerId: null, panel: null, chatLog: [], onlineCount: 0 })
  },

  setSettings: (s) => set({ settings: { ...get().settings, ...s } }),

  resetSave: () =>
    set({
      screen: 'auth',
      user: null,
      playerId: null,
      inventory: [],
      equipment: { weapon: null, armor: null, accessory: null },
      quests: [],
      completed: [],
      level: 1,
      exp: 0,
      gold: 500,
      gems: 50,
      chatLog: [],
      guild: null,
      panel: null,
    }),
}))

export { loadLocal }
