// Core engine: scene, player, mobs, combat, camera, game loop
import * as THREE from 'three'
import { terrainHeight, whiteTexture, nameSprite } from './noise'
import { buildSky, buildTerrain, buildCity, buildForest, buildPetals, buildFireflies, buildTrafficSystem, updateTrafficSystem, buildClouds, updateClouds } from './world'
import { buildCharacter, buildMob } from './character'
import { buildLunarElfCharacter } from './lunarElf'
import { loadPhotorealModel } from './photoreal'
import { loadVrmCharacter, updateVrmCharacter } from './vrmCharacters'
import { CLASSES, MOB_TYPES, NPCS, SKILLS } from '../data/gameData'
import { sfx } from '../lib/audio'
import { buildCherryBlossomTree, buildShootingStars, buildWeatherEffects, updateScenicEffects, updateWeatherEffects } from './scenicEffects'
import { buildWorldFx } from './worldFx'

const TAU = Math.PI * 2
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const VN_TIME_FORMAT = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
const VN_CLOCK_FORMAT = new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })

export class GameEngine {
  constructor(canvas, opts = {}) {
    this.canvas = canvas
    this.opts = opts
    this.classId = opts.classId || 'swordsman'
    this.skillList = (CLASSES[this.classId]?.skills || []).map((id) => ({ id, ...(SKILLS[id] || {}) }))
    this.quality = opts.quality || 'high'
    this.disposed = false
    this.elapsed = 0
    this.clock = new THREE.Clock()

    this.stats = { atk: 40, def: 5, crit: 0.1, hpMax: 400 }
    this.input = { forward: 0, right: 0, sprint: false }
    this.joy = { x: 0, y: 0 }
    this.camYaw = Math.PI
    this.camYawTarget = this.camYaw
    this.camPitch = 0.34
    this.camPitchTarget = this.camPitch
    this.camDist = 5.8
    this.camLookAt = new THREE.Vector3()
    this.velocityY = 0
    this.onGround = true
    this.attackTimer = 0
    this.comboIndex = 0
    this.cds = { 0: 0, 1: 0, 2: 0, 3: 0 }
    this.buffs = {}
    this.mobs = []
    this.characterMixers = []
    this.characterVrms = []
    this.combatEffects = []
    this.remote = new Map()
    this.colliders = []
    this.fpsAcc = 0
    this.fpsFrames = 0
    this.posAcc = 0
    this.paused = false
    this.dead = false

    this.initRenderer()
    this.initScene()
    this.buildWorld()
    this.buildPlayer()
    this.buildNpcs()
    this.spawnMobs()
    this.bindEvents()

    this.loop = this.loop.bind(this)
    this.raf = requestAnimationFrame(this.loop)
  }

  // ---------- setup ----------
  initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: this.quality !== 'low',
      powerPreference: 'high-performance',
    })
    this.renderer.setSize(window.innerWidth, window.innerHeight)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.quality === 'high' ? 1.5 : 1.0))
    this.renderer.shadowMap.enabled = this.quality === 'high'
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.12
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
  }

  initScene() {
    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color('#12061f')
    this.scene.fog = new THREE.FogExp2('#160b2b', this.quality === 'high' ? 0.009 : 0.012)

    this.camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.1, 640)
    this.camera.position.set(0, 8, 20)

    this.hemiLight = new THREE.HemisphereLight('#c7a4ff', '#102638', 1.05)
    this.scene.add(this.hemiLight)

    const moon = new THREE.DirectionalLight('#d9c2ff', 1.35)
    moon.position.set(-52, 74, 38)
    moon.castShadow = this.quality === 'high'
    if (moon.castShadow) {
      moon.shadow.mapSize.set(1024, 1024)
      const s = 44
      moon.shadow.camera.left = -s
      moon.shadow.camera.right = s
      moon.shadow.camera.top = s
      moon.shadow.camera.bottom = -s
      moon.shadow.camera.far = 220
      moon.shadow.bias = -0.0009
    }
    this.scene.add(moon)
    this.moonLight = moon
    this.moonOffset = moon.position.clone()

    const rim = new THREE.DirectionalLight('#ff78d9', 1.0)
    rim.position.set(40, 26, -46)
    this.scene.add(rim)

    const fill = new THREE.PointLight('#8b5cff', 1.0, 60)
    fill.position.set(0, 12, 0)
    this.scene.add(fill)

    const sky = buildSky(this.scene)
    this.starField = sky.starField
    this.moonSprite = sky.moonSprite
    this.skyMaterial = sky.skyMaterial
  }

  buildWorld() {
    const t = buildTerrain(this.scene, this.quality)
    this.ground = t.ground
    this.waterMat = t.waterMat
    const c = buildCity(this.scene, this.colliders, this.quality)
    this.trafficSystem = buildTrafficSystem(this.scene, this.quality)
    this.clouds = buildClouds(this.scene, this.quality)
    this.waterfallMat = c.waterfallMat
    buildForest(this.scene, this.quality)
    const p = buildPetals(this.scene, this.quality)
    this.petals = p.points
    this.petalData = p.data
    const f = buildFireflies(this.scene)
    this.fireflies = f.points
    this.fireflyData = f.data
    const cherry = buildCherryBlossomTree(this.scene, this.quality)
    const shooting = buildShootingStars(this.scene, this.quality)
    const weather = buildWeatherEffects(this.scene, this.quality)
    this.weatherEffects = weather
    this.scenicEffects = { ...cherry, streaks: shooting.streaks, shootingGroup: shooting.group }
    this.worldFx = buildWorldFx(this.scene, terrainHeight)
  }

  buildPlayer() {
    const { group: fallback, parts } = buildLunarElfCharacter(false)
    // Keep the procedural rig as a safe fallback while an optional photoreal GLB loads.
    this.player = new THREE.Group()
    this.player.add(fallback)
    this.parts = parts
    this.player.position.set(0, terrainHeight(0, 16) + 0.1, 16)
    this.scene.add(this.player)
    loadVrmCharacter(this.player, '/models/characters/darkness.vrm', { height: 1.8 })
      .then(({ model, vrm, bones }) => {
        if (this.disposed) return
        this.playerModel = model
        this.playerVrm = vrm
        this.playerBones = bones
        this.characterVrms.push(vrm)
        fallback.visible = false
      })
      .catch((error) => {
        console.warn('[Player VRM] Hero VRM missing or invalid; trying legacy GLB.', error)
        return loadPhotorealModel(this.player, '/models/hero-rigged.glb', { fallback, height: 1.8 })
          .then(({ model, mixer }) => {
            if (this.disposed) return
            this.playerModel = model
            this.playerBones = {}
            model.traverse((node) => {
              if (node.isBone) this.playerBones[node.name.replace(/^mixamorig/i, '').toLowerCase()] = node
            })
            if (mixer) this.characterMixers.push(mixer)
          })
      })
      .catch((error) => console.warn('[Player] No external character asset loaded; procedural safety fallback remains visible.', error))
    this.walkPhase = 0
    this.speedNow = 0

    // selection ring for target
    this.targetRing = new THREE.Mesh(
      new THREE.RingGeometry(0.8, 1.0, 28),
      new THREE.MeshBasicMaterial({ color: '#ff4d8d', transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })
    )
    this.targetRing.rotation.x = -Math.PI / 2
    this.targetRing.visible = false
    this.scene.add(this.targetRing)
  }

  buildNpcs() {
    this.npcs = []
    NPCS.forEach((n, index) => {
      const classId = ['swordsman', 'mage', 'archer'][index % 3]
      const { group: fallback, parts: npcParts } = buildCharacter(classId, true)
      if (npcParts.weapon) npcParts.weapon.visible = false
      if (npcParts.aura) npcParts.aura.visible = false
      fallback.traverse((o) => {
        if (o.isMesh && o.material) {
          o.castShadow = true
          o.receiveShadow = true
        }
      })
      if (fallback.children.length) {
        // NPCs share the human character rig but do not display player combat props.
        fallback.children.forEach((child) => {
          if (child.name === 'weapon' || child.name === 'aura') child.visible = false
        })
      }
      const g = new THREE.Group()
      g.add(fallback)
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.62, 0.9, 24),
        new THREE.MeshBasicMaterial({ color: n.color, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false })
      )
      ring.rotation.x = -Math.PI / 2
      ring.position.y = 0.05
      g.add(ring)
      const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: nameSprite(n.name, '#ffe08a'), transparent: true, depthWrite: false }))
      tag.scale.set(2.4, 0.45, 1)
      tag.position.y = 2.4
      g.add(tag)
      g.position.set(n.x, terrainHeight(n.x, n.z) + 0.1, n.z)
      g.traverse((o) => { if (o.isMesh) o.frustumCulled = false })
      this.scene.add(g)
      const npcAsset = `/models/characters/npc-${n.id}.vrm`
      loadVrmCharacter(g, npcAsset, { height: 1.82 })
        .catch(() => loadVrmCharacter(g, '/models/characters/npc-default.vrm', { height: 1.82 }))
        .then(({ model, vrm, bones }) => {
          if (this.disposed) return
          fallback.visible = false
          this.characterVrms.push(vrm)
          const npc = this.npcs.find((entry) => entry.id === n.id)
          if (npc) { npc.vrmModel = model; npc.vrm = vrm; npc.vrmBones = bones }
        })
        .catch((error) => console.warn(`[NPC ${n.id}] VRM missing or invalid; keeping safety fallback.`, error))
      this.colliders.push({ x: n.x, z: n.z, r: 0.9 })
      this.npcs.push({ ...n, group: g, ring, parts: npcParts, home: new THREE.Vector3(n.x, g.position.y, n.z), wanderTarget: new THREE.Vector3(n.x, 0, n.z), wanderTimer: 1 + Math.random() * 3, walkPhase: Math.random() * TAU, speed: 0.65 + Math.random() * 0.3, reacting: false })
    })
  }

  spawnMobs() {
    ;[
      ['fox', 9, 40, 30],
      ['wolf', 7, 54, 46],
      ['golem', 5, 72, 44],
      ['vampire', 4, 92, 56],
    ].forEach(([type, count, dist, spread]) => {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * TAU
        const d = dist + (Math.random() - 0.5) * spread
        this.spawnMob(type, Math.cos(a) * d, Math.sin(a) * d)
      }
    })
    this.boss = this.spawnMob('boss', 0, -112, true)
  }

  spawnMob(type, x, z, isBoss = false) {
    const { group, parts, def } = buildMob(type)
    group.position.set(x, terrainHeight(x, z), z)
    this.scene.add(group)

    const w = isBoss ? 4.4 : Math.min(1.8, 1.0 * def.scale)
    const barH = isBoss ? 0.28 : 0.13
    const hpBg = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: whiteTexture(), color: '#1a0a20', transparent: true, opacity: 0.8, depthTest: false })
    )
    hpBg.scale.set(w + 0.08, barH + 0.06, 1)
    hpBg.position.y = (isBoss ? 5.6 : 1.9 * def.scale) + 0.45
    hpBg.renderOrder = 9
    group.add(hpBg)

    const hpBar = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: whiteTexture(), color: '#ff3d6e', transparent: true, opacity: 0.95, depthTest: false })
    )
    hpBar.scale.set(w, barH, 1)
    hpBar.position.copy(hpBg.position)
    hpBar.position.z += 0.01
    hpBar.renderOrder = 10
    group.add(hpBar)

    const tag = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: nameSprite(`Lv.${def.lv} ${def.name}`, isBoss ? '#ffd166' : '#ffd7ec'), transparent: true, depthWrite: false })
    )
    tag.scale.set(isBoss ? 4.2 : 2.2, isBoss ? 0.78 : 0.42, 1)
    tag.position.copy(hpBg.position)
    tag.position.y += isBoss ? 0.55 : 0.32
    group.add(tag)

    const mob = {
      type,
      def,
      group,
      parts,
      hp: def.hp,
      maxHp: def.hp,
      hpBar,
      hpBg,
      barW: w,
      state: 'idle',
      spawn: new THREE.Vector3(x, terrainHeight(x, z), z),
      atkTimer: 0,
      wanderTimer: Math.random() * 3,
      moveDir: new THREE.Vector3(),
      alive: true,
      respawn: 0,
      isBoss,
      lv: def.lv,
      name: def.name,
      walkPhase: Math.random() * TAU,
    }
    this.mobs.push(mob)
    return mob
  }

  setStats(s) {
    this.stats = { ...this.stats, ...s }
  }

  setPaused(v) {
    this.paused = v
  }

  // ---------- input ----------
  bindEvents() {
    this.onResize = () => {
      const w = window.innerWidth
      const h = window.innerHeight
      this.camera.aspect = w / h
      this.camera.updateProjectionMatrix()
      this.renderer.setSize(w, h)
    }
    window.addEventListener('resize', this.onResize)

    const activePointers = new Map()
    let lastPinchDistance = 0
    let orbitPointer = null
    let lx = 0
    let ly = 0
    this.canvas.style.touchAction = 'none'
    this.onDown = (e) => {
      // Ignore HUD buttons, joystick and menus; drag directly on the 3D canvas to orbit.
      if (e.target !== this.canvas) return
      e.preventDefault?.()
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      try { this.canvas.setPointerCapture?.(e.pointerId) } catch {}
      if (activePointers.size === 1) {
        orbitPointer = e.pointerId
        lx = e.clientX
        ly = e.clientY
      } else if (activePointers.size === 2) {
        const pts = [...activePointers.values()]
        lastPinchDistance = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y)
        orbitPointer = null
      }
    }
    this.onMove = (e) => {
      if (!activePointers.has(e.pointerId)) return
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (activePointers.size >= 2) {
        const pts = [...activePointers.values()]
        const distance = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y)
        if (lastPinchDistance > 0 && distance > 0) {
          this.camDist = clamp(this.camDist - (distance - lastPinchDistance) * 0.018, 2.4, 22)
        }
        lastPinchDistance = distance
        orbitPointer = null
        return
      }
      if (orbitPointer !== e.pointerId) return
      const dx = e.clientX - lx
      const dy = e.clientY - ly
      // Intentionally unbounded yaw: repeated horizontal swipes can orbit through 360° and beyond.
      this.camYawTarget -= dx * 0.007
      this.camPitchTarget = clamp(this.camPitchTarget + dy * 0.004, -0.22, 1.15)
      lx = e.clientX
      ly = e.clientY
    }
    this.onUp = (e) => {
      if (!activePointers.has(e.pointerId)) return
      activePointers.delete(e.pointerId)
      if (activePointers.size < 2) lastPinchDistance = 0
      if (activePointers.size === 1) {
        const remaining = [...activePointers.entries()][0]
        orbitPointer = remaining[0]
        lx = remaining[1].x
        ly = remaining[1].y
      } else {
        orbitPointer = null
      }
    }
    this.onCancel = (e) => this.onUp(e)
    this.onWheel = (e) => {
      e.preventDefault()
      this.camDist = clamp(this.camDist + e.deltaY * 0.0075, 3.4, 16)
    }
    this.canvas.addEventListener('pointerdown', this.onDown)
    window.addEventListener('pointermove', this.onMove)
    window.addEventListener('pointerup', this.onUp)
    window.addEventListener('pointercancel', this.onCancel)
    this.canvas.addEventListener('wheel', this.onWheel, { passive: false })
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault())

    // Pointer Events handle mouse, touch and pen uniformly; avoid duplicate touch listeners on iPhone.

    // keyboard
    this.keys = {}
    this.onKeyDown = (e) => {
      this.keys[e.code] = true
      if (['Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault()
      if (e.code === 'KeyJ' || e.code === 'Space') this.attack()
      if (e.code === 'KeyQ') this.useSkill(0)
      if (e.code === 'KeyE') this.useSkill(1)
      if (e.code === 'KeyR') this.useSkill(2)
      if (e.code === 'KeyF') this.useSkill(3)
    }
    this.onKeyUp = (e) => {
      this.keys[e.code] = false
    }
    window.addEventListener('keydown', this.onKeyDown)
    window.addEventListener('keyup', this.onKeyUp)
  }

  setJoystick(x, y) {
    this.joy.x = x
    this.joy.y = y
  }

  // ---------- combat ----------
  findTarget(maxDist = 4.2) {
    const p = this.player.position
    let best = null
    let bestD = maxDist
    for (const m of this.mobs) {
      if (!m.alive) continue
      const d = m.group.position.distanceTo(p)
      if (d < bestD) {
        bestD = d
        best = m
      }
    }
    return best
  }

  attack() {
    if (this.paused || this.dead) return
    if (this.attackTimer > 0) return
    this.attackTimer = 0.46
    this.comboIndex = (this.comboIndex + 1) % 3
    sfx.swing()
    // swing animation
    this.swingT = 0.3
    this.spawnSlashFx(this.classId === 'mage' ? '#b794ff' : this.classId === 'archer' ? '#76e7ff' : '#ff72c6', 1.8)
    this.swingArm = this.comboIndex % 2 === 0 ? 'armR' : 'armL'

    const target = this.findTarget(this.stats.range || 3.6)
    if (target) {
      const crit = Math.random() < (this.stats.crit || 0.1)
      const base = this.stats.atk || 40
      const dmg = Math.round(base * (0.85 + Math.random() * 0.35) * (crit ? 1.9 : 1))
      this.damageMob(target, dmg, crit)
    }
  }

  useSkill(idx) {
    if (this.paused || this.dead) return
    const cls = CLASSES[this.classId]
    const sk = this.skillList[idx]
    if (!sk) return
    if ((this.cds[idx] || 0) > 0) return
    if (this.opts.onSpendMp) {
      const ok = this.opts.onSpendMp(sk.cost || 0)
      if (!ok) {
        this.opts.onNotice?.('Khong du linh luc')
        return
      }
    }
    this.cds[idx] = sk.cd || 3
    sfx.skill()
    this.opts.onSkill?.({ skill: sk, index: idx })
    const color = sk.color || cls?.color || '#ff6fd8'
    const atk = this.stats.atk || 40
    const crit = Math.random() < (this.stats.crit || 0.1)

    if (sk.type === 'aoe') {
      const targets = this.mobs.filter((m) => m.alive && m.group.position.distanceTo(this.player.position) <= (sk.range || 7))
      this.spawnAoeFx(sk.range || 7, color)
      this.spawnImpactFx(this.player.position, color, 24)
      targets.forEach((m, i) => {
        setTimeout(() => {
          if (this.disposed || !m.alive) return
          const c2 = Math.random() < (this.stats.crit || 0.1)
          this.damageMob(m, Math.round(atk * (sk.power || 2) * (c2 ? 1.8 : 1)), c2)
        }, i * 90)
      })
      if (!targets.length) this.opts.onNotice?.('Khong co muc tieu trong tam')
    } else if (sk.type === 'buff') {
      this.spawnShieldFx(color)
      this.buffs[sk.id] = sk.duration || 10
      this.spawnAoeFx(3, color)
      this.opts.onNotice?.(`${sk.name} kich hoat`)
    } else if (sk.type === 'dash') {
      this.spawnSlashFx(color, 2.6)
      const d = 4.5
      const p0 = this.player.position
      p0.x += Math.sin(this.player.rotation.y) * d
      p0.z += Math.cos(this.player.rotation.y) * d
      this.spawnAoeFx(2.4, color)
      const target = this.findTarget(5)
      if (target) this.damageMob(target, Math.round(atk * (sk.power || 0.6)), false)
    } else {
      const target = this.findTarget(sk.range || 4)
      if (sk.type === 'melee') this.spawnSlashFx(color, 2.1)
      if (target) {
        this.damageMob(target, Math.round(atk * (sk.power || 1.5) * (crit ? 1.9 : 1)), crit)
        this.spawnImpactFx(target.group.position, color, crit ? 26 : 14)
        this.spawnBeam(target.group.position, color)
      } else {
        this.spawnBeam(this.player.position.clone().add(new THREE.Vector3(Math.sin(this.player.rotation.y) * 6, 0, Math.cos(this.player.rotation.y) * 6)), color)
      }
    }
  }

  spawnSlashFx(color = '#ff72c6', reach = 1.8) {
    const p = this.player.position
    const forward = new THREE.Vector3(Math.sin(this.player.rotation.y), 0, Math.cos(this.player.rotation.y))
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(0.72, 0.055, 8, 36, Math.PI * 1.28),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false })
    )
    arc.position.copy(p).add(forward.clone().multiplyScalar(reach * 0.52))
    arc.position.y += 1.15
    arc.rotation.set(Math.PI / 2, 0, this.player.rotation.y - Math.PI * 0.64)
    this.scene.add(arc)
    this.combatEffects.push({ object: arc, age: 0, life: 0.28, kind: 'slash' })
  }

  spawnImpactFx(position, color = '#ff72c6', count = 12) {
    const group = new THREE.Group()
    const origin = position.clone()
    origin.y += 0.9
    const material = new THREE.MeshBasicMaterial({ color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
    for (let i = 0; i < count; i++) {
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.035 + Math.random() * 0.035, 6, 6), material)
      dot.position.set((Math.random() - 0.5) * 0.42, (Math.random() - 0.5) * 0.55, (Math.random() - 0.5) * 0.42)
      dot.userData.velocity = new THREE.Vector3((Math.random() - 0.5) * 3.8, 1.2 + Math.random() * 3.2, (Math.random() - 0.5) * 3.8)
      group.add(dot)
    }
    group.position.copy(origin)
    this.scene.add(group)
    this.combatEffects.push({ object: group, age: 0, life: 0.55, kind: 'particles', material })
  }

  spawnShieldFx(color = '#a78bfa') {
    const shield = new THREE.Mesh(
      new THREE.SphereGeometry(1.05, 18, 14),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.22, wireframe: true, blending: THREE.AdditiveBlending, depthWrite: false })
    )
    shield.position.copy(this.player.position); shield.position.y += 1
    this.scene.add(shield)
    this.combatEffects.push({ object: shield, age: 0, life: 1.1, kind: 'shield' })
  }

  updateCombatEffects(dt) {
    if (!this.combatEffects?.length) return
    for (let i = this.combatEffects.length - 1; i >= 0; i--) {
      const fx = this.combatEffects[i]
      fx.age += dt
      const k = Math.min(1, fx.age / fx.life)
      if (fx.kind === 'slash') {
        fx.object.scale.setScalar(0.65 + k * 1.05)
        fx.object.material.opacity = (1 - k) * 0.95
      } else if (fx.kind === 'particles') {
        fx.object.children.forEach((dot) => {
          dot.position.addScaledVector(dot.userData.velocity, dt)
          dot.userData.velocity.y -= 5.5 * dt
          dot.scale.setScalar(1 - k * 0.65)
        })
        fx.material.opacity = 1 - k
      } else if (fx.kind === 'shield') {
        fx.object.scale.setScalar(0.9 + Math.sin(fx.age * 18) * 0.06 + k * 0.18)
        fx.object.material.opacity = (1 - k) * 0.24
      }
      if (fx.age >= fx.life) {
        this.scene.remove(fx.object)
        fx.object.traverse?.((node) => { node.geometry?.dispose() })
        if (fx.material) fx.material.dispose()
        else fx.object.material?.dispose()
        this.combatEffects.splice(i, 1)
      }
    }
  }

  spawnAoeFx(radius, color) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.4, 0.6, 40),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false })
    )
    ring.rotation.x = -Math.PI / 2
    ring.position.copy(this.player.position)
    ring.position.y += 0.1
    this.scene.add(ring)
    const t0 = performance.now()
    const grow = () => {
      if (this.disposed) return
      const k = (performance.now() - t0) / 520
      if (k >= 1) {
        this.scene.remove(ring)
        ring.geometry.dispose()
        ring.material.dispose()
        return
      }
      const s = 1 + k * radius * 1.6
      ring.scale.setScalar(s)
      ring.material.opacity = 0.9 * (1 - k)
      requestAnimationFrame(grow)
    }
    grow()
  }

  spawnBeam(from, color) {
    const geo = new THREE.BufferGeometry().setFromPoints([this.player.position.clone().setY(1.3), from.clone().setY(1.2)])
    const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.95 }))
    this.scene.add(line)
    let a = 1
    const fade = () => {
      if (this.disposed) return
      a -= 0.08
      if (a <= 0) {
        this.scene.remove(line)
        geo.dispose()
        line.material.dispose()
        return
      }
      line.material.opacity = a
      setTimeout(fade, 16)
    }
    fade()
  }

  damageMob(mob, dmg, crit) {
    if (!mob.alive) return
    mob.hp -= dmg
    mob.hitFlash = 0.16
    mob.state = 'chase'
    this.spawnImpactFx(mob.group.position, crit ? '#fff1a8' : '#ff6bba', crit ? 18 : 10)
    sfx.hit(crit)
    const ratio = Math.max(0, mob.hp / mob.maxHp)
    mob.hpBar.scale.x = mob.barW * ratio
    mob.hpBar.position.x = -(mob.barW * (1 - ratio)) / 2
    mob.hpBg.visible = true
    mob.hpBar.visible = true

    const wp = mob.group.position.clone()
    wp.y += (mob.isBoss ? 5.6 : 1.9 * mob.def.scale) + 0.2
    const sp = this.toScreen(wp)
    this.opts.onDamage?.({ ...sp, amount: dmg, crit, kind: 'mob' })

    if (mob.hp <= 0) this.killMob(mob)
    else if (this.opts.onTargetInfo) this.opts.onTargetInfo({ name: mob.name, lv: mob.lv, hp: mob.hp, maxHp: mob.maxHp })
  }

  killMob(mob) {
    mob.alive = false
    mob.hp = 0
    mob.state = 'dead'
    mob.respawn = mob.isBoss ? 90 : 22
    mob.group.visible = false
    sfx.kill()
    this.opts.onKill?.({
      type: mob.type,
      name: mob.name,
      lv: mob.lv,
      exp: mob.def.exp,
      gold: mob.def.gold,
      isBoss: mob.isBoss,
      drops: this.rollDrops(mob),
    })
    if (this.targetMob === mob) {
      this.targetMob = null
      this.targetRing.visible = false
    }
  }

  rollDrops(mob) {
    const pool = mob.def.drops || []
    const out = []
    pool.forEach((d) => {
      if (Math.random() < (d.chance || 0)) out.push(d.id)
    })
    if (!out.length && Math.random() < 0.5) out.push('p_hp_s')
    return out
  }

  toScreen(v3) {
    const p = v3.project(this.camera)
    return {
      x: (p.x * 0.5 + 0.5) * window.innerWidth,
      y: (-p.y * 0.5 + 0.5) * window.innerHeight,
      visible: p.z < 1,
    }
  }

  // ---------- remote players ----------
  syncRemote(players, selfId) {
    const seen = new Set()
    players.forEach((pl) => {
      if (pl.id === selfId) return
      seen.add(pl.id)
      let entry = this.remote.get(pl.id)
      if (!entry) {
        const { group: fallback } = buildCharacter(pl.cls || 'swordsman', true)
        const group = new THREE.Group()
        group.add(fallback)
        const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: nameSprite(pl.name || 'Player', '#9fe8ff'), transparent: true, depthWrite: false }))
        tag.scale.set(2.6, 0.48, 1)
        tag.position.y = 2.35
        group.add(tag)
        group.position.set(pl.x || 0, terrainHeight(pl.x || 0, pl.z || 0), pl.z || 0)
        this.scene.add(group)
        loadPhotorealModel(group, '/models/characters/player.glb', { fallback, height: 1.9 })
          .then(({ mixer }) => { if (mixer && !this.disposed) this.characterMixers.push(mixer) })
          .catch(() => {})
        entry = { group, target: new THREE.Vector3(pl.x || 0, 0, pl.z || 0), targetRot: 0, walk: 0 }
        this.remote.set(pl.id, entry)
      }
      entry.target.set(pl.x || 0, 0, pl.z || 0)
      entry.targetRot = pl.rot || 0
      entry.lastY = pl.y || 0
    })
    ;[...this.remote.keys()].forEach((id) => {
      if (!seen.has(id)) {
        const e = this.remote.get(id)
        this.scene.remove(e.group)
        this.remote.delete(id)
      }
    })
  }

  // ---------- minimap ----------
  getMinimap() {
    const p = this.player.position
    return {
      px: p.x,
      pz: p.z,
      rot: this.player.rotation.y,
      mobs: this.mobs.filter((m) => m.alive && m.group.position.distanceTo(p) < 95).map((m) => ({
        x: m.group.position.x,
        z: m.group.position.z,
        boss: !!m.isBoss,
        type: m.type,
      })),
      npcs: this.npcs.map((n) => ({ x: n.x, z: n.z, color: n.color })),
      others: [...this.remote.values()].map((r) => ({ x: r.group.position.x, z: r.group.position.z })),
    }
  }

  nearestNpc() {
    const p = this.player.position
    let best = null
    let bd = 5
    this.npcs.forEach((n) => {
      const d = Math.hypot(n.x - p.x, n.z - p.z)
      if (d < bd) {
        bd = d
        best = n
      }
    })
    return best
  }

  // ---------- loop ----------
  loop() {
    if (this.disposed) return
    this.raf = requestAnimationFrame(this.loop)
    const dt = Math.min(0.05, this.clock.getDelta())
    this.elapsed += dt
    this.update(dt)
    updateScenicEffects(this.scenicEffects, dt, this.elapsed)
    updateWeatherEffects(this.weatherEffects, dt, this.elapsed, this.player.position)
    updateTrafficSystem(this.trafficSystem, dt, this.elapsed)
    updateClouds(this.clouds, dt, this.elapsed)
    this.worldFx?.update(dt, this.elapsed)
    this.updateCombatEffects(dt)
    this.updateVietnamDayNight()
    this.renderer.render(this.scene, this.camera)

    this.fpsAcc += dt
    this.fpsFrames++
    if (this.fpsAcc >= 0.5) {
      this.opts.onFps?.(Math.round(this.fpsFrames / this.fpsAcc))
      this.fpsAcc = 0
      this.fpsFrames = 0
    }
  }


  updateVietnamDayNight() {
    const now = new Date()
    const parts = VN_TIME_FORMAT.formatToParts(now)
    const hour = Number(parts.find((p) => p.type === 'hour')?.value || 0)
    const minute = Number(parts.find((p) => p.type === 'minute')?.value || 0)
    const time = hour * 60 + minute
    const phase = time < 330 ? 'night' : time < 780 ? 'sunny' : time < 1060 ? 'cool' : 'dusk'
    if (phase !== this.dayPhase) {
      const settings = {
        night: { sky: '#100824', fog: '#160b2b', hemi: 0.48, sun: 0.28, exposure: 0.88, colors: ['#08020f', '#3b0f5e', '#83308f'] },
        sunny: { sky: '#79bce8', fog: '#b9d7e8', hemi: 1.35, sun: 1.55, exposure: 1.18, colors: ['#3987c7', '#70b7e5', '#c4e7ff'] },
        cool: { sky: '#9bc9e8', fog: '#c5dceb', hemi: 1.28, sun: 1.32, exposure: 1.16, colors: ['#4b86bd', '#8fc5e8', '#d9efff'] },
        dusk: { sky: '#28183e', fog: '#38204b', hemi: 0.66, sun: 0.42, exposure: 0.94, colors: ['#100824', '#633a80', '#d0789e'] },
      }
      const cfg = settings[phase]
      this.scene?.background?.set(cfg.sky)
      if (this.skyMaterial?.uniforms) {
        this.skyMaterial.uniforms.top.value.set(cfg.colors[0])
        this.skyMaterial.uniforms.mid.value.set(cfg.colors[1])
        this.skyMaterial.uniforms.bottom.value.set(cfg.colors[2])
      }
      this.scene?.fog?.color?.set(cfg.fog)
      if (this.moonLight) this.moonLight.intensity = cfg.sun
      if (this.hemiLight) this.hemiLight.intensity = cfg.hemi
      if (this.renderer) this.renderer.toneMappingExposure = cfg.exposure
      if (this.starField) this.starField.visible = phase === 'night' || phase === 'dusk'
      if (this.moonSprite) this.moonSprite.visible = phase === 'night' || phase === 'dusk'
      if (this.scenicEffects?.shootingGroup) this.scenicEffects.shootingGroup.visible = phase === 'night' || phase === 'dusk'
      this.dayPhase = phase
    }
    const second = Math.floor(now.getTime() / 1000)
    if (second !== this.lastVietnamClockSecond) {
      this.lastVietnamClockSecond = second
      this.vietnamClock = VN_CLOCK_FORMAT.format(now)
    }
  }

  update(dt) {
    const p = this.player.position
    const cameraBlend = 1 - Math.exp(-dt * 14)
    this.camYaw += (this.camYawTarget - this.camYaw) * cameraBlend
    this.camPitch += (this.camPitchTarget - this.camPitch) * cameraBlend

    // ---- buffs / cooldowns ----
    Object.keys(this.buffs).forEach((k) => {
      this.buffs[k] -= dt
      if (this.buffs[k] <= 0) delete this.buffs[k]
    })
    Object.keys(this.cds).forEach((k) => {
      if (this.cds[k] > 0) this.cds[k] = Math.max(0, this.cds[k] - dt)
    })
    if (this.attackTimer > 0) this.attackTimer -= dt

    // ---- movement ----
    let fwd = 0
    let right = 0
    if (!this.paused && !this.dead) {
      if (this.keys) {
        if (this.keys.KeyW || this.keys.ArrowUp) fwd += 1
        if (this.keys.KeyS || this.keys.ArrowDown) fwd -= 1
        if (this.keys.KeyA || this.keys.ArrowLeft) right -= 1
        if (this.keys.KeyD || this.keys.ArrowRight) right += 1
      }
      if (this.joy.x || this.joy.y) {
        right += this.joy.x
        fwd += this.joy.y
      }
    }
    const mag = Math.hypot(fwd, right)
    if (mag > 1) {
      fwd /= mag
      right /= mag
    }
    const sprint = !!this.touchSprint || !!(this.keys && (this.keys.ShiftLeft || this.keys.ShiftRight))
    const speedMul = this.buffs.speed ? 1.45 : 1
    const speed = (sprint ? 11.5 : 7.2) * speedMul
    let moving = false
    if (mag > 0.05) {
      const sinY = Math.sin(this.camYaw)
      const cosY = Math.cos(this.camYaw)
      const dx = right * cosY - fwd * sinY
      const dz = -right * sinY - fwd * cosY
      const nx = p.x + dx * speed * dt
      const nz = p.z + dz * speed * dt
      const dist = Math.hypot(nx, nz)
      const capped = dist > 172 ? 172 / dist : 1
      let tx = nx * capped
      let tz = nz * capped

      // Terrain is now generated with gentler slopes; allow free movement
      // across the whole traversable radius instead of freezing on height changes.
      // collider push-out
      for (const c of this.colliders) {
        const ddx = tx - c.x
        const ddz = tz - c.z
        const d = Math.hypot(ddx, ddz)
        if (d < c.r + 0.4 && d > 0.001) {
          tx = c.x + (ddx / d) * (c.r + 0.4)
          tz = c.z + (ddz / d) * (c.r + 0.4)
        }
      }
      p.x = tx
      p.z = tz
      this.player.rotation.y = Math.atan2(dx, dz)
      moving = true
      this.walkPhase += dt * (sprint ? 13 : 9)
      this.speedNow = 1
    } else {
      this.speedNow += (0 - this.speedNow) * Math.min(1, dt * 10)
    }

    // ---- gravity / ground ----
    const gh = terrainHeight(p.x, p.z)
    const onPlaza = Math.hypot(p.x, p.z) < 22 ? -0.03 : gh
    const groundY = Math.max(onPlaza, gh)
    if (!this.onGround) {
      this.velocityY -= 26 * dt
      p.y += this.velocityY * dt
      if (p.y <= groundY) {
        p.y = groundY
        this.onGround = true
        this.velocityY = 0
      }
    } else {
      // Keep the feet exactly on the sampled terrain surface. Smoothing the
      // vertical position caused the avatar to sink into steep slopes while walking.
      p.y = groundY + 0.035
      if (this.keys && this.keys.Space && !this.paused && !this.dead) {
        this.onGround = false
        this.velocityY = 9.4
        this.keys.Space = false
      }
    }

    // Townspeople wander within their home radius and acknowledge nearby players.
    this.npcs?.forEach((npc, index) => {
      const parts = npc.parts
      const dxPlayer = p.x - npc.group.position.x
      const dzPlayer = p.z - npc.group.position.z
      const playerDist = Math.hypot(dxPlayer, dzPlayer)
      npc.reacting = playerDist < 6
      npc.wanderTimer -= dt
      const dxTarget = npc.wanderTarget.x - npc.group.position.x
      const dzTarget = npc.wanderTarget.z - npc.group.position.z
      const targetDist = Math.hypot(dxTarget, dzTarget)
      if (npc.reacting) {
        npc.group.rotation.y = Math.atan2(dxPlayer, dzPlayer)
      } else if (targetDist < 0.7 || npc.wanderTimer <= 0) {
        npc.wanderTimer = 2.5 + Math.random() * 4
        if (Math.random() < 0.28) {
          npc.wanderTarget.set(npc.home.x, 0, npc.home.z)
        } else {
          const a = Math.random() * TAU
          const radius = 1.5 + Math.random() * 4
          npc.wanderTarget.set(npc.home.x + Math.cos(a) * radius, 0, npc.home.z + Math.sin(a) * radius)
        }
      }
      let moving = false
      if (!npc.reacting && targetDist > 0.7) {
        const step = Math.min(targetDist, npc.speed * dt)
        npc.group.position.x += dxTarget / targetDist * step
        npc.group.position.z += dzTarget / targetDist * step
        npc.group.position.y = terrainHeight(npc.group.position.x, npc.group.position.z) + 0.1
        npc.group.rotation.y = Math.atan2(dxTarget, dzTarget)
        npc.walkPhase += dt * 6.5
        moving = true
      }
      npc.x = npc.group.position.x
      npc.z = npc.group.position.z
      if (npc.ring?.material) npc.ring.material.opacity = npc.reacting ? 0.72 : 0.42
      const phase = moving ? npc.walkPhase : this.elapsed * 1.25 + index * 0.9
      const sway = moving ? Math.sin(phase) * 0.42 : Math.sin(phase) * 0.035
      if (npc.vrmBones) {
        const bones = npc.vrmBones
        if (bones.leftupleg) bones.leftupleg.rotation.x = moving ? sway * 0.72 : 0
        if (bones.rightupleg) bones.rightupleg.rotation.x = moving ? -sway * 0.72 : 0
        if (bones.leftleg) bones.leftleg.rotation.x = moving ? Math.max(0, -sway) * 0.45 : 0
        if (bones.rightleg) bones.rightleg.rotation.x = moving ? Math.max(0, sway) * 0.45 : 0
        if (bones.leftarm) bones.leftarm.rotation.z = -1.05 + (moving ? sway * 0.25 : 0)
        if (bones.rightarm) bones.rightarm.rotation.z = 1.05 - (moving ? sway * 0.25 : 0)
        if (bones.leftforearm) bones.leftforearm.rotation.z = -0.12
        if (bones.rightforearm) bones.rightforearm.rotation.z = 0.12
        if (bones.head) bones.head.rotation.y = npc.reacting ? Math.sin(this.elapsed * 2.4) * 0.06 : Math.sin(phase * 0.4) * 0.035
      }
      if (parts) {
        if (parts.legL) parts.legL.rotation.x = moving ? sway : 0
        if (parts.legR) parts.legR.rotation.x = moving ? -sway : 0
        if (parts.kneeL) parts.kneeL.rotation.x = moving ? Math.max(0, -sway) * 0.6 : 0
        if (parts.kneeR) parts.kneeR.rotation.x = moving ? Math.max(0, sway) * 0.6 : 0
        if (parts.armL) parts.armL.rotation.x = moving ? -sway * 0.55 : -0.04 + sway
        if (parts.armR) parts.armR.rotation.x = moving ? sway * 0.55 : -0.04 - sway
        if (parts.elbowL) parts.elbowL.rotation.x = 0.12 + Math.max(0, sway) * 0.5
        if (parts.elbowR) parts.elbowR.rotation.x = 0.12 + Math.max(0, -sway) * 0.5
        if (parts.wristL) parts.wristL.rotation.z = Math.sin(phase * 0.7) * 0.025
        if (parts.wristR) parts.wristR.rotation.z = -Math.sin(phase * 0.7) * 0.025
        if (parts.neck) parts.neck.rotation.y = npc.reacting ? Math.sin(this.elapsed * 2) * 0.04 : Math.sin(phase * 0.45) * 0.035
        if (parts.head) parts.head.rotation.y = npc.reacting ? Math.sin(this.elapsed * 2.4) * 0.06 : Math.sin(phase * 0.4) * 0.045
      }
    })

    // Advance imported GLB animation clips without changing the legacy movement rig.
    this.characterMixers?.forEach((mixer) => mixer.update(dt))
    this.characterVrms?.forEach((vrm) => updateVrmCharacter(vrm, dt))

    // ---- character anim ----
    const w = Math.sin(this.walkPhase)
    const sp = this.speedNow
    if (this.parts) {
      this.parts.legL.rotation.x = w * 0.72 * sp
      this.parts.legR.rotation.x = -w * 0.72 * sp
      if (this.parts.kneeL) this.parts.kneeL.rotation.x = Math.max(0, -w) * 0.5 * sp
      if (this.parts.kneeR) this.parts.kneeR.rotation.x = Math.max(0, w) * 0.5 * sp
      if (this.parts.ankleL) this.parts.ankleL.rotation.x = -w * 0.12 * sp
      if (this.parts.ankleR) this.parts.ankleR.rotation.x = w * 0.12 * sp
      if (this.parts.footL) this.parts.footL.rotation.x = -w * 0.2 * sp
      if (this.parts.footR) this.parts.footR.rotation.x = w * 0.2 * sp
      if (this.parts.toeL) this.parts.toeL.rotation.x = Math.max(0, w) * 0.12 * sp
      if (this.parts.toeR) this.parts.toeR.rotation.x = Math.max(0, -w) * 0.12 * sp
      this.parts.armL.rotation.x = -w * 0.62 * sp
      this.parts.armR.rotation.x = w * 0.62 * sp + (this.attackTimer > 0.15 ? -1.9 : 0)
      if (this.parts.elbowL) this.parts.elbowL.rotation.x = 0.12 + Math.max(0, w) * 0.32 * sp
      if (this.parts.elbowR) this.parts.elbowR.rotation.x = this.attackTimer > 0.15 ? -0.8 : 0.12 + Math.max(0, -w) * 0.32 * sp
      // Secondary motion: breathing, torso counter-swing and a light airborne pose.
      const airborne = this.onGround ? 0 : 1
      const breath = Math.sin(this.elapsed * 2.1) * 0.012
      if (this.parts.pelvis) this.parts.pelvis.position.y = 0.98 + Math.abs(w) * 0.025 * sp + breath
      if (this.parts.spine) this.parts.spine.rotation.x = -0.035 * sp - airborne * 0.08
      if (this.parts.chest) {
        this.parts.chest.rotation.x = 0.025 + 0.045 * sp + airborne * 0.12
        this.parts.chest.rotation.z = -w * 0.025 * sp
      }
      if (this.parts.neck) this.parts.neck.rotation.x = -airborne * 0.06
      if (this.parts.armL) this.parts.armL.rotation.z = airborne * 0.18
      if (this.parts.armR) this.parts.armR.rotation.z = -airborne * 0.18
      if (this.parts.wristL) this.parts.wristL.rotation.x = Math.sin(this.elapsed * 2.4) * 0.025
      if (this.parts.wristR) this.parts.wristR.rotation.x = this.attackTimer > 0.15 ? -0.2 : Math.sin(this.elapsed * 2.4 + 0.5) * 0.025
      if (this.parts.headBone) {
        this.parts.headBone.rotation.y = Math.sin(this.elapsed * 1.2) * 0.08 * (1 - sp)
        this.parts.headBone.rotation.x = this.attackTimer > 0.15 ? -0.08 : 0
      }
      // Subtle finger articulation on the procedural skinned rig.
      if (this.parts.skeleton?.bones) {
        const fingerFlex = this.attackTimer > 0.15 ? -0.24 : Math.sin(this.elapsed * 1.8) * 0.035
        this.parts.skeleton.bones.forEach((joint) => {
          if (/^(Thumb|Index|Middle|Ring|Pinky)[123]_[LR]$/.test(joint.name)) {
            joint.rotation.x = fingerFlex * (joint.name.startsWith('Thumb') ? 0.7 : 1)
          }
        })
      }
      this.parts.tailL.rotation.z = Math.sin(this.elapsed * 2.1) * 0.12
      this.parts.tailR.rotation.z = -Math.sin(this.elapsed * 2.1 + 0.4) * 0.12
      if (this.parts.capeL) this.parts.capeL.rotation.z = -0.12 + Math.sin(this.elapsed * 2.2) * 0.055 * (0.35 + sp)
      if (this.parts.capeR) this.parts.capeR.rotation.z = 0.12 - Math.sin(this.elapsed * 2.2 + 0.5) * 0.055 * (0.35 + sp)
      if (this.parts.aura) {
        this.parts.aura.material.opacity = 0.22 + Math.sin(this.elapsed * 2.4) * 0.1
        this.parts.aura.rotation.z += dt * 0.6
      }
      if (this.parts.orb) this.parts.orb.rotation.y += dt * 2
    }
    // Procedural idle/walk pose for the imported Mixamo-rigged GLB (the source ships in T-pose).
    if (this.playerBones) {
      const bones = this.playerBones
      const bone = (name) => bones[name]
      const idle = 1 - Math.min(1, sp)
      const swing = w * 0.48 * sp
      const airborne = this.onGround ? 0 : 1
      const leftArm = bone('leftarm')
      const rightArm = bone('rightarm')
      const leftForeArm = bone('leftforearm')
      const rightForeArm = bone('rightforearm')
      const leftUpLeg = bone('leftupleg')
      const rightUpLeg = bone('rightupleg')
      const leftLeg = bone('leftleg')
      const rightLeg = bone('rightleg')
      if (leftArm) leftArm.rotation.z = 1.15 + swing * 0.22 + airborne * 0.08
      if (rightArm) rightArm.rotation.z = -1.15 - swing * 0.22 - airborne * 0.08
      if (leftForeArm) leftForeArm.rotation.z = -0.12 - Math.max(0, -swing) * 0.35
      if (rightForeArm) rightForeArm.rotation.z = 0.12 + Math.max(0, swing) * 0.35
      if (leftUpLeg) leftUpLeg.rotation.x = swing
      if (rightUpLeg) rightUpLeg.rotation.x = -swing
      if (leftLeg) leftLeg.rotation.x = Math.max(0, -swing) * 0.55
      if (rightLeg) rightLeg.rotation.x = Math.max(0, swing) * 0.55
      const spine = bone('spine')
      const head = bone('head')
      if (spine) spine.rotation.x = -0.035 * sp - airborne * 0.08
      if (head) head.rotation.y = Math.sin(this.elapsed * 1.15) * 0.045 * idle
    }
    this.player.position.set(p.x, p.y, p.z)

    // ---- camera ----
    const cp = this.camPitch
    const horiz = Math.cos(cp) * this.camDist
    const desired = new THREE.Vector3(
      p.x + Math.sin(this.camYaw) * horiz,
      p.y + 1.55 + Math.sin(cp) * this.camDist,
      p.z + Math.cos(this.camYaw) * horiz
    )
    desired.y = Math.max(desired.y, terrainHeight(desired.x, desired.z) + 1.1)
    this.camera.position.lerp(desired, Math.min(1, dt * 7))
    this.camLookAt.lerp(new THREE.Vector3(p.x, p.y + 1.4, p.z), Math.min(1, dt * 9))
    this.camera.lookAt(this.camLookAt)

    // shadow follow
    if (this.moonLight) {
      this.moonLight.position.copy(p).add(this.moonOffset)
      this.moonLight.target.position.copy(p)
      this.moonLight.target.updateMatrixWorld()
      this.scene.add(this.moonLight.target)
    }

    // ---- mobs ----
    for (const m of this.mobs) {
      if (!m.alive) {
        m.respawn -= dt
        if (m.respawn <= 0) {
          m.alive = true
          m.hp = m.maxHp
          m.group.visible = true
          m.group.position.copy(m.spawn)
          m.hpBar.scale.x = m.barW
          m.hpBar.position.x = 0
          m.state = 'idle'
        }
        continue
      }
      const mp = m.group.position
      const dPlayer = Math.hypot(mp.x - p.x, mp.z - p.z)
      const aggroR = m.isBoss ? 16 : m.def.aggro
      if (m.hitFlash > 0) {
        m.hitFlash -= dt
        m.group.scale.setScalar(m.def.scale * (1 + m.hitFlash * 0.7))
      }

      if (this.dead) {
        m.state = 'idle'
      } else if (dPlayer < aggroR) {
        m.state = 'chase'
      } else if (m.state === 'chase' && dPlayer > aggroR * 1.9) {
        m.state = 'return'
      }

      if (m.state === 'chase') {
        const atkRange = m.def.atkRange || 2.0
        if (dPlayer > atkRange) {
          const dx = (p.x - mp.x) / dPlayer
          const dz = (p.z - mp.z) / dPlayer
          const sp2 = m.def.speed
          mp.x += dx * sp2 * dt
          mp.z += dz * sp2 * dt
          mp.y = terrainHeight(mp.x, mp.z)
          m.group.rotation.y = Math.atan2(dx, dz)
          m.walkPhase += dt * 7
          this.animMob(m, dt, 1)
        } else {
          this.animMob(m, dt, 0)
          m.atkTimer -= dt
          if (m.atkTimer <= 0) {
            m.atkTimer = m.def.atkCd || 1.6
            const dmg = Math.round(m.def.atk * (0.85 + Math.random() * 0.4))
            this.opts.onPlayerHit?.({ amount: dmg, from: m.name })
            sfx.playerHurt()
            if (m.parts && m.parts.tail) m.parts.tail.rotation.x = -1.4
          }
        }
      } else if (m.state === 'return') {
        const dx = m.spawn.x - mp.x
        const dz = m.spawn.z - mp.z
        const d = Math.hypot(dx, dz)
        if (d < 0.6) m.state = 'idle'
        else {
          mp.x += (dx / d) * m.def.speed * 0.8 * dt
          mp.z += (dz / d) * m.def.speed * 0.8 * dt
          mp.y = terrainHeight(mp.x, mp.z)
          m.group.rotation.y = Math.atan2(dx, dz)
          m.walkPhase += dt * 6
          this.animMob(m, dt, 1)
        }
        if (m.hp < m.maxHp) {
          m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.05 * dt)
          m.hpBar.scale.x = m.barW * (m.hp / m.maxHp)
        }
      } else {
        // idle wander
        m.wanderTimer -= dt
        if (m.wanderTimer <= 0) {
          m.wanderTimer = 2.5 + Math.random() * 4
          const a = Math.random() * TAU
          m.moveDir.set(Math.cos(a), 0, Math.sin(a))
          m.wanderActive = Math.random() > 0.35
        }
        if (m.wanderActive && m.moveDir.length() > 0) {
          const nx = mp.x + m.moveDir.x * m.def.speed * 0.35 * dt
          const nz = mp.z + m.moveDir.z * m.def.speed * 0.35 * dt
          if (Math.hypot(nx - m.spawn.x, nz - m.spawn.z) < 12) {
            mp.x = nx
            mp.z = nz
            mp.y = terrainHeight(nx, nz)
            m.group.rotation.y = Math.atan2(m.moveDir.x, m.moveDir.z)
            m.walkPhase += dt * 5
            this.animMob(m, dt, 0.6)
          }
        } else {
          this.animMob(m, dt, 0)
        }
      }
    }

    // ---- target ring ----
    const nt = this.findTarget(6)
    if (nt) {
      this.targetMob = nt
      this.targetRing.visible = true
      const rr = nt.isBoss ? 1.9 : 0.95
      this.targetRing.scale.setScalar(rr)
      this.targetRing.position.set(nt.group.position.x, nt.group.position.y + 0.05, nt.group.position.z)
      this.targetRing.rotation.z += dt * 0.8
    } else {
      this.targetMob = null
      this.targetRing.visible = false
    }

    // ---- npc idle ----
    this.npcs?.forEach((n) => {
      n.ring.material.opacity = 0.3 + Math.sin(this.elapsed * 2 + n.x) * 0.15
      n.group.position.y = terrainHeight(n.x, n.z) + 0.1 + Math.sin(this.elapsed * 1.4 + n.z) * 0.04
    })

    // ---- remote players ----
    this.remote.forEach((r) => {
      r.group.position.lerp(new THREE.Vector3(r.target.x, terrainHeight(r.target.x, r.target.z), r.target.z), Math.min(1, dt * 6))
      r.group.rotation.y += ((r.targetRot - r.group.rotation.y + Math.PI * 3) % TAU - Math.PI) * Math.min(1, dt * 8)
    })

    // ---- particles ----
    if (this.petals) {
      const arr = this.petals.geometry.attributes.position.array
      for (let i = 0; i < this.petalData.length; i++) {
        const d = this.petalData[i]
        arr[i * 3 + 1] -= d.vy * dt
        arr[i * 3] += Math.sin(this.elapsed * d.swaySpd + d.sway) * dt * 0.9
        if (arr[i * 3 + 1] < -1) {
          arr[i * 3 + 1] = 44
          arr[i * 3] = p.x + (Math.random() - 0.5) * 120
          arr[i * 3 + 2] = p.z + (Math.random() - 0.5) * 120
        }
      }
      this.petals.geometry.attributes.position.needsUpdate = true
    }
    if (this.fireflies) {
      const arr = this.fireflies.geometry.attributes.position.array
      for (let i = 0; i < this.fireflyData.length; i++) {
        const f = this.fireflyData[i]
        arr[i * 3 + 1] = f.base + Math.sin(this.elapsed * f.spd + f.t) * 0.7
      }
      this.fireflies.geometry.attributes.position.needsUpdate = true
    }
    if (this.waterMat) this.waterMat.uniforms.uTime.value = this.elapsed
    if (this.waterfallMat) this.waterfallMat.uniforms.uTime.value = this.elapsed
    if (this.starField) this.starField.rotation.y += dt * 0.004

    // ---- sanitize (guard against undefined coords) ----
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y) || !Number.isFinite(p.z)) {
      if (!Number.isFinite(p.x)) p.x = 0
      if (!Number.isFinite(p.z)) p.z = 16
      if (!Number.isFinite(p.y)) p.y = terrainHeight(p.x, p.z) + 0.1
      this.player.position.set(p.x, p.y, p.z)
    }

    // ---- emit position ----
    this.posAcc += dt
    if (this.posAcc > 0.12) {
      this.posAcc = 0
      this.opts.onPos?.({
        x: +p.x.toFixed(2),
        y: +p.y.toFixed(2),
        z: +p.z.toFixed(2),
        rot: +this.player.rotation.y.toFixed(2),
      })
    }
  }

  animMob(m, dt, amount) {
    if (!m.parts) return
    const s = Math.sin(m.walkPhase) * amount
    if (m.parts.tail) m.parts.tail.rotation.x = -0.85 + s * 0.2
    // Four-legged creatures use diagonal gait pairs; humanoid monsters articulate shoulders, elbows, hips and knees.
    if (m.parts.legs) {
      m.parts.legs.forEach((leg) => {
        const swing = Math.sin(m.walkPhase + (leg.phase || 0)) * amount
        if (leg.hip) leg.hip.rotation.x = swing * 0.48
        if (leg.knee) leg.knee.rotation.x = Math.max(0, -swing) * 0.62
      })
    }
    if (m.parts.arms) {
      m.parts.arms.forEach((arm) => {
        arm.shoulder.rotation.x = Math.sin(m.walkPhase + (arm.side < 0 ? 0 : Math.PI)) * amount * 0.24
        arm.elbow.rotation.x = 0.12 + Math.max(0, amount) * 0.12
      })
    }
    if (m.parts.aura) m.parts.aura.rotation.z += dt * 0.5
    if (amount > 0.5) m.group.position.y = terrainHeight(m.group.position.x, m.group.position.z) + Math.abs(s) * 0.06
  }

  respawnPlayer() {
    this.dead = false
    this.player.position.set(0, terrainHeight(0, 16) + 0.1, 16)
  }

  setDead(v) {
    this.dead = v
  }

  dispose() {
    this.disposed = true
    cancelAnimationFrame(this.raf)
    window.removeEventListener('resize', this.onResize)
    window.removeEventListener('pointermove', this.onMove)
    window.removeEventListener('pointerup', this.onUp)
    window.removeEventListener('keydown', this.onKeyDown)
    window.removeEventListener('keyup', this.onKeyUp)
    this.canvas.removeEventListener('pointerdown', this.onDown)
    this.canvas.removeEventListener('wheel', this.onWheel)
    this.canvas.style.touchAction = ''
    this.scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose()
      if (o.material) {
        if (Array.isArray(o.material)) o.material.forEach((mm) => mm.dispose())
        else o.material.dispose()
      }
    })
    this.renderer.dispose()
  }
}
