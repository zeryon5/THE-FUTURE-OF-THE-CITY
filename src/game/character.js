// 3D character + creature builders (procedural anime style, no external assets)
import * as THREE from 'three'
import { CLASSES, MOB_TYPES } from '../data/gameData'

const TAU = Math.PI * 2

export const PALETTES = {
  swordsman: { hair: '#f0c8ff', hair2: '#c77dff', cloth: '#2b1240', cloth2: '#4a1f6e', trim: '#ff6fd8', skin: '#ffe3d2', eye: '#6b1f8f' },
  mage: { hair: '#b9b2ff', hair2: '#7c6aff', cloth: '#1b1240', cloth2: '#372a78', trim: '#6ee7ff', skin: '#ffe3d2', eye: '#3b2b9c' },
  archer: { hair: '#ff9bd5', hair2: '#d94f9c', cloth: '#132a24', cloth2: '#1f4a3c', trim: '#5ee6a8', skin: '#ffe3d2', eye: '#256b4f' },
}

function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.62,
    metalness: opts.metalness ?? 0.12,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 1,
  })
}

export function buildCharacter(classId = 'swordsman', isRemote = false) {
  const p = PALETTES[classId] || PALETTES.swordsman
  const g = new THREE.Group()
  const parts = {}

  const skinMat = mat(p.skin, { roughness: 0.85 })
  const clothMat = mat(p.cloth, { roughness: 0.72 })
  const cloth2Mat = mat(p.cloth2, { roughness: 0.68 })
  const trimMat = mat(p.trim, { emissive: new THREE.Color(p.trim), emissiveIntensity: 0.55, roughness: 0.35 })
  const hairMat = mat(p.hair, { roughness: 0.55, metalness: 0.06 })
  const hair2Mat = mat(p.hair2, { roughness: 0.5 })
  const bootMat = mat('#1b1023', { roughness: 0.5, metalness: 0.25 })

  // Articulated leg chains: hip -> knee -> ankle -> foot.
  ;[-1, 1].forEach((side) => {
    const hip = new THREE.Group()
    hip.position.set(side * 0.105, 0.86, 0)
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.28, 4, 8), skinMat)
    upper.position.y = -0.18
    upper.castShadow = !isRemote
    hip.add(upper)
    const knee = new THREE.Group()
    knee.position.y = -0.39
    knee.add(new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), skinMat))
    const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.28, 4, 8), skinMat)
    lower.position.y = -0.2
    lower.castShadow = !isRemote
    knee.add(lower)
    const ankle = new THREE.Group()
    ankle.position.y = -0.39
    const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.1, 0.28, 8), bootMat)
    boot.position.set(0, -0.12, 0.035)
    ankle.add(boot)
    const foot = new THREE.Group()
    foot.position.set(0, -0.25, 0.04)
    ankle.add(foot)
    knee.add(ankle); hip.add(knee); g.add(hip)
    const suffix = side === -1 ? 'L' : 'R'
    parts['leg' + suffix] = hip; parts['knee' + suffix] = knee
    parts['ankle' + suffix] = ankle; parts['foot' + suffix] = foot
  })

  // skirt
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.36, 0.36, 14, 1, true), clothMat)
  skirt.position.y = 0.94
  skirt.castShadow = !isRemote
  g.add(skirt)
  const skirtTrim = new THREE.Mesh(new THREE.TorusGeometry(0.345, 0.016, 6, 18), trimMat)
  skirtTrim.position.y = 0.78
  skirtTrim.rotation.x = Math.PI / 2
  g.add(skirtTrim)

  // torso
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.175, 0.3, 5, 12), cloth2Mat)
  torso.position.y = 1.16
  torso.castShadow = !isRemote
  g.add(torso)
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.028, 6, 16), trimMat)
  collar.position.y = 1.36
  collar.rotation.x = Math.PI / 2
  g.add(collar)
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.03, 6, 18), trimMat)
  belt.position.y = 0.99
  belt.rotation.x = Math.PI / 2
  g.add(belt)

  // Articulated arm chains: shoulder -> elbow -> wrist, held naturally at the sides.
  ;[-1, 1].forEach((side) => {
    const shoulder = new THREE.Group()
    shoulder.position.set(side * 0.222, 1.31, 0)
    shoulder.rotation.z = -side * 0.045
    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.23, 4, 8), skinMat)
    upperArm.position.y = -0.15; upperArm.castShadow = !isRemote; shoulder.add(upperArm)
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.068, 0.16, 8), cloth2Mat)
    sleeve.position.y = -0.1; shoulder.add(sleeve)
    const elbow = new THREE.Group()
    elbow.position.y = -0.31
    elbow.add(new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), skinMat))
    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.22, 4, 8), skinMat)
    forearm.position.y = -0.15; forearm.castShadow = !isRemote; elbow.add(forearm)
    const wrist = new THREE.Group()
    wrist.position.y = -0.31
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), skinMat)
    hand.position.y = -0.035; wrist.add(hand); elbow.add(wrist)
    shoulder.add(elbow); g.add(shoulder)
    const suffix = side === -1 ? 'L' : 'R'
    parts['arm' + suffix] = shoulder; parts['elbow' + suffix] = elbow; parts['wrist' + suffix] = wrist
  })

  // Independent neck and head pivots for natural head turns.
  const neckPivot = new THREE.Group()
  neckPivot.position.y = 1.43
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.058, 0.16, 8), skinMat)
  neck.position.y = 0.05; neckPivot.add(neck)
  const headPivot = new THREE.Group()
  headPivot.position.y = 0.09; neckPivot.add(headPivot)
  parts.neck = neckPivot
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.185, 20, 18), skinMat)
  head.position.y = 0.15
  head.scale.set(1, 1.06, 0.97)
  head.castShadow = !isRemote
  headPivot.add(head)

  const eyeWhite = mat('#ffffff', { roughness: 0.3 })
  const eyeIris = mat(p.eye, { emissive: new THREE.Color(p.eye), emissiveIntensity: 0.5 })
  ;[-1, 1].forEach((side) => {
    const w = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), eyeWhite)
    w.position.set(side * 0.068, 0.16, 0.158)
    w.scale.set(1, 1.15, 0.5)
    headPivot.add(w)
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.021, 10, 10), eyeIris)
    iris.position.set(side * 0.07, 0.157, 0.176)
    iris.scale.set(1, 1.2, 0.5)
    headPivot.add(iris)
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.008, 0.008), hair2Mat)
    brow.position.set(side * 0.07, 0.212, 0.17)
    brow.rotation.z = side * 0.18
    headPivot.add(brow)
  })
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.008, 0.006), mat('#c4628a'))
  mouth.position.set(0, 0.075, 0.18)
  headPivot.add(mouth)

  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 16, 0, TAU, 0, Math.PI * 0.62), hairMat)
  hairCap.position.y = 0.18
  headPivot.add(hairCap)
  const fringe = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 0.06), hairMat)
  fringe.position.set(0, 0.235, 0.155)
  fringe.rotation.x = -0.18
  headPivot.add(fringe)

  ;[-1, 1].forEach((side) => {
    const tailPivot = new THREE.Group()
    tailPivot.position.set(side * 0.16, 0.2, -0.02)
    const t1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.32, 4, 8), hair2Mat)
    t1.position.set(side * 0.03, -0.19, -0.02)
    t1.rotation.z = side * 0.2
    tailPivot.add(t1)
    const t2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.2, 4, 8), hairMat)
    t2.position.set(side * 0.06, -0.42, -0.03)
    t2.rotation.z = side * 0.16
    tailPivot.add(t2)
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.018, 6, 12), trimMat)
    tie.rotation.y = Math.PI / 2
    tailPivot.add(tie)
    headPivot.add(tailPivot)
    parts[side === -1 ? 'tailL' : 'tailR'] = tailPivot
  })
  const orn = new THREE.Mesh(new THREE.OctahedronGeometry(0.045), trimMat)
  orn.position.set(0.13, 0.28, 0.05)
  headPivot.add(orn)
  parts.ornament = orn

  g.add(neckPivot)
  parts.head = headPivot

  // weapon
  const weapon = new THREE.Group()
  const wm = CLASSES[classId]?.weapon || 'sword'
  if (wm === 'sword') {
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.9, 0.018),
      mat('#e8e6ff', { metalness: 0.9, roughness: 0.15, emissive: new THREE.Color(p.trim), emissiveIntensity: 0.35 })
    )
    blade.position.y = 0.45
    weapon.add(blade)
    weapon.add(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.05), trimMat))
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.16, 6), mat('#2a1a33'))
    grip.position.y = -0.1
    weapon.add(grip)
  } else if (wm === 'staff') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 1.15, 8), mat('#3b2450', { metalness: 0.4 }))
    shaft.position.y = 0.42
    weapon.add(shaft)
    const orb = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.09, 1),
      new THREE.MeshStandardMaterial({ color: p.trim, emissive: new THREE.Color(p.trim), emissiveIntensity: 2.1, roughness: 0.2 })
    )
    orb.position.y = 1.02
    weapon.add(orb)
    parts.orb = orb
  } else {
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.016, 6, 20, Math.PI * 1.1), mat('#5a3a2a', { metalness: 0.5 }))
    bow.rotation.z = Math.PI / 2
    bow.position.y = 0.3
    weapon.add(bow)
    const str = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.56, 4), mat('#e9e4ff'))
    str.position.set(-0.13, 0.3, 0)
    weapon.add(str)
  }
  weapon.position.set(0.24, 0.86, 0.05)
  weapon.rotation.z = -0.22
  g.add(weapon)
  parts.weapon = weapon

  // aura ring
  const aura = new THREE.Mesh(
    new THREE.RingGeometry(0.34, 0.52, 32),
    new THREE.MeshBasicMaterial({ color: p.trim, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false })
  )
  aura.rotation.x = -Math.PI / 2
  aura.position.y = 0.03
  g.add(aura)
  parts.aura = aura

  g.traverse((o) => {
    if (o.isMesh) o.frustumCulled = false
  })

  return { group: g, parts, palette: p }
}

export function buildMob(type) {
  const def = MOB_TYPES[type]
  const g = new THREE.Group()
  const c = new THREE.Color(def.color)
  const bodyMat = new THREE.MeshStandardMaterial({ color: c, roughness: 0.62, metalness: 0.08 })
  const darkMat = new THREE.MeshStandardMaterial({ color: c.clone().multiplyScalar(0.55), roughness: 0.7 })
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#fff1a8', emissive: new THREE.Color('#ffdd55'), emissiveIntensity: 2.4 })
  const parts = {}

  if (type === 'fox') {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 12), bodyMat)
    body.scale.set(1.15, 0.9, 1.35)
    body.position.y = 0.5
    body.castShadow = true
    g.add(body)
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 12), bodyMat)
    head.position.set(0, 0.72, 0.42)
    g.add(head)
    ;[-1, 1].forEach((s) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.24, 6), darkMat)
      ear.position.set(s * 0.15, 0.95, 0.4)
      ear.rotation.z = s * 0.24
      g.add(ear)
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), eyeMat)
      eye.position.set(s * 0.1, 0.75, 0.62)
      g.add(eye)
    })
    const tail = new THREE.Mesh(
      new THREE.ConeGeometry(0.16, 0.85, 8),
      new THREE.MeshStandardMaterial({ color: c.clone().lerp(new THREE.Color('#ffffff'), 0.35), roughness: 0.8 })
    )
    tail.position.set(0, 0.72, -0.62)
    tail.rotation.x = -0.85
    g.add(tail)
    parts.tail = tail
    parts.legs = []
    ;[[-0.18, 0.24], [0.18, 0.24], [-0.18, -0.24], [0.18, -0.24]].forEach(([x, z], index) => {
      const hip = new THREE.Group()
      hip.position.set(x, 0.32, z)
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.18, 6), darkMat)
      upper.position.y = -0.08; hip.add(upper)
      const knee = new THREE.Group(); knee.position.y = -0.17
      const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.16, 6), darkMat)
      lower.position.y = -0.08; knee.add(lower); hip.add(knee); g.add(hip)
      parts.legs.push({ hip, knee, phase: index % 2 ? Math.PI : 0 })
    })
  } else if (type === 'wolf') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.46, 1.14), bodyMat)
    body.position.y = 0.66
    body.castShadow = true
    g.add(body)
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.36, 0.46), bodyMat)
    head.position.set(0, 0.82, 0.66)
    g.add(head)
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.17, 0.3), darkMat)
    snout.position.set(0, 0.74, 0.95)
    g.add(snout)
    ;[-1, 1].forEach((s) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.2, 4), darkMat)
      ear.position.set(s * 0.14, 1.02, 0.6)
      g.add(ear)
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), eyeMat)
      eye.position.set(s * 0.12, 0.87, 0.86)
      g.add(eye)
      ;[-0.36, 0.36].forEach((z, zi) => {
        const hip = new THREE.Group()
        hip.position.set(s * 0.18, 0.48, z)
        const upper = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.25, 0.1), darkMat)
        upper.position.y = -0.1; hip.add(upper)
        const knee = new THREE.Group(); knee.position.y = -0.22
        const lower = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.22, 0.085), darkMat)
        lower.position.y = -0.1; knee.add(lower); hip.add(knee); g.add(hip)
        parts.legs = parts.legs || []
        parts.legs.push({ hip, knee, phase: (s < 0 ? 0 : Math.PI) + (zi ? Math.PI : 0) })
      })
    })
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.62, 6), darkMat)
    tail.position.set(0, 0.86, -0.7)
    tail.rotation.x = -0.6
    g.add(tail)
    parts.tail = tail
  } else if (type === 'golem') {
    const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(0.72, 0), new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, metalness: 0.15 }))
    torso.position.y = 1.12
    torso.castShadow = true
    g.add(torso)
    const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 0), darkMat)
    head.position.y = 1.92
    g.add(head)
    ;[-1, 1].forEach((s) => {
      const eye = new THREE.Mesh(
        new THREE.SphereGeometry(0.06, 8, 8),
        new THREE.MeshStandardMaterial({ color: '#7dfcff', emissive: new THREE.Color('#7dfcff'), emissiveIntensity: 2.6 })
      )
      eye.position.set(s * 0.14, 1.95, 0.3)
      g.add(eye)
      const shoulder = new THREE.Group(); shoulder.position.set(s * 0.68, 1.38, 0)
      const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.28, 4, 8), bodyMat)
      upperArm.position.y = -0.16; shoulder.add(upperArm)
      const elbow = new THREE.Group(); elbow.position.y = -0.32
      const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.3, 4, 8), bodyMat)
      forearm.position.y = -0.18; elbow.add(forearm); shoulder.add(elbow); g.add(shoulder)
      parts.arms = parts.arms || []; parts.arms.push({ shoulder, elbow, side: s })
      const hip = new THREE.Group(); hip.position.set(s * 0.3, 0.62, 0)
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.24, 4, 8), darkMat)
      thigh.position.y = -0.12; hip.add(thigh)
      const knee = new THREE.Group(); knee.position.y = -0.27
      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.24, 4, 8), darkMat)
      shin.position.y = -0.13; knee.add(shin); hip.add(knee); g.add(hip)
      parts.legs = parts.legs || []; parts.legs.push({ hip, knee, phase: s < 0 ? 0 : Math.PI })
    })
  } else if (type === 'vampire') {
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.5, 5, 10), bodyMat)
    torso.position.y = 1.1
    torso.castShadow = true
    g.add(torso)
    const cape = new THREE.Mesh(
      new THREE.ConeGeometry(0.5, 1.25, 10, 1, true),
      new THREE.MeshStandardMaterial({ color: '#3d0722', roughness: 0.9, side: THREE.DoubleSide })
    )
    cape.position.set(0, 1.05, -0.12)
    g.add(cape)
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), new THREE.MeshStandardMaterial({ color: '#f0dcd8', roughness: 0.7 }))
    head.position.y = 1.62
    g.add(head)
    ;[-1, 1].forEach((s) => {
      const eye = new THREE.Mesh(
        new THREE.SphereGeometry(0.042, 8, 8),
        new THREE.MeshStandardMaterial({ color: '#ff2d55', emissive: new THREE.Color('#ff2d55'), emissiveIntensity: 3 })
      )
      eye.position.set(s * 0.08, 1.65, 0.19)
      g.add(eye)
      const shoulder = new THREE.Group(); shoulder.position.set(s * 0.27, 1.32, 0)
      const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.22, 4, 8), bodyMat)
      upperArm.position.y = -0.12; shoulder.add(upperArm)
      const elbow = new THREE.Group(); elbow.position.y = -0.27
      const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.24, 4, 8), bodyMat)
      forearm.position.y = -0.14; elbow.add(forearm); shoulder.add(elbow); g.add(shoulder)
      parts.arms = parts.arms || []; parts.arms.push({ shoulder, elbow, side: s })
      const hip = new THREE.Group(); hip.position.set(s * 0.12, 0.68, 0)
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.25, 4, 8), new THREE.MeshStandardMaterial({ color: '#1a0512' }))
      thigh.position.y = -0.13; hip.add(thigh)
      const knee = new THREE.Group(); knee.position.y = -0.28
      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.24, 4, 8), new THREE.MeshStandardMaterial({ color: '#1a0512' }))
      shin.position.y = -0.13; knee.add(shin); hip.add(knee); g.add(hip)
      parts.legs = parts.legs || []; parts.legs.push({ hip, knee, phase: s < 0 ? 0 : Math.PI })
    })
  } else {
    const torso = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.05, 1),
      new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, metalness: 0.35, emissive: new THREE.Color('#5c0030'), emissiveIntensity: 0.7 })
    )
    torso.position.y = 2.1
    torso.castShadow = true
    g.add(torso)
    const head = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.5, 0),
      new THREE.MeshStandardMaterial({ color: '#2a0318', roughness: 0.4, metalness: 0.5 })
    )
    head.position.y = 3.35
    g.add(head)
    ;[-1, 1].forEach((s) => {
      const horn = new THREE.Mesh(
        new THREE.ConeGeometry(0.13, 0.8, 6),
        new THREE.MeshStandardMaterial({ color: '#ffd166', metalness: 0.8, roughness: 0.25 })
      )
      horn.position.set(s * 0.32, 3.85, 0)
      horn.rotation.z = s * 0.42
      g.add(horn)
      const eye = new THREE.Mesh(
        new THREE.SphereGeometry(0.1, 10, 10),
        new THREE.MeshStandardMaterial({ color: '#fff', emissive: new THREE.Color('#ff3d9a'), emissiveIntensity: 4 })
      )
      eye.position.set(s * 0.2, 3.4, 0.4)
      g.add(eye)
      const shoulder = new THREE.Group(); shoulder.position.set(s * 0.95, 2.62, 0)
      const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.55, 4, 8), new THREE.MeshStandardMaterial({ color: '#4a0526', roughness: 0.6 }))
      upperArm.position.y = -0.28; shoulder.add(upperArm)
      const elbow = new THREE.Group(); elbow.position.y = -0.58
      const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.55, 4, 8), new THREE.MeshStandardMaterial({ color: '#4a0526', roughness: 0.6 }))
      forearm.position.y = -0.28; elbow.add(forearm); shoulder.add(elbow); g.add(shoulder)
      parts.arms = parts.arms || []; parts.arms.push({ shoulder, elbow, side: s })
      const hip = new THREE.Group(); hip.position.set(s * 0.42, 1.02, 0)
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.34, 4, 8), new THREE.MeshStandardMaterial({ color: '#2a0318' }))
      thigh.position.y = -0.17; hip.add(thigh)
      const knee = new THREE.Group(); knee.position.y = -0.36
      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.32, 4, 8), new THREE.MeshStandardMaterial({ color: '#2a0318' }))
      shin.position.y = -0.17; knee.add(shin); hip.add(knee); g.add(hip)
      parts.legs = parts.legs || []; parts.legs.push({ hip, knee, phase: s < 0 ? 0 : Math.PI })
    })
    const aura = new THREE.Mesh(
      new THREE.RingGeometry(1.5, 2.3, 40),
      new THREE.MeshBasicMaterial({ color: '#ff2d95', transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false })
    )
    aura.rotation.x = -Math.PI / 2
    aura.position.y = 0.05
    g.add(aura)
    parts.aura = aura
  }

  g.scale.setScalar(def.scale)
  g.traverse((o) => {
    if (o.isMesh) o.frustumCulled = false
  })
  return { group: g, parts, def }
}
