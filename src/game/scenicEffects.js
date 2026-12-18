import * as THREE from 'three'
import { terrainHeight } from './noise'

const TAU = Math.PI * 2

export function buildCherryBlossomTree(scene, quality = 'high') {
  const tree = new THREE.Group()
  const bark = new THREE.MeshStandardMaterial({ color: '#493047', roughness: 0.92 })
  const barkLight = new THREE.MeshStandardMaterial({ color: '#76506a', roughness: 0.88 })
  const blossomColors = ['#ffd4ee', '#ffb9e2', '#f58bc9', '#fff0fa']
  const blossomMats = blossomColors.map((color) => new THREE.MeshStandardMaterial({
    color, roughness: 0.72, emissive: color, emissiveIntensity: 0.22
  }))
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.58, 6.6, 10), bark)
  trunk.position.y = 3.3
  trunk.rotation.z = -0.08
  trunk.castShadow = true
  tree.add(trunk)

  const branchData = [
    [-1.5, 3.1, -0.2, -0.55, 0.2, 2.7],
    [1.25, 3.7, 0.1, 0.62, -0.15, 2.5],
    [-0.9, 4.6, 0, -0.35, 0.1, 2.1],
    [0.8, 5.0, -0.1, 0.4, 0.08, 2.2],
    [0, 5.5, 0, 0.05, 0, 2.0],
    [-2.1, 4.0, 0.2, -0.8, 0.1, 1.4],
    [2.0, 4.35, 0.1, 0.75, 0.1, 1.5],
  ]
  branchData.forEach(([x,y,z,rx,rz,len], i) => {
    const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.16, len, 7), i % 2 ? bark : barkLight)
    branch.position.set(x * 0.5, y, z)
    branch.rotation.z = rz
    branch.rotation.x = rx * 0.25
    branch.castShadow = true
    tree.add(branch)
  })

  const clusters = quality === 'high' ? 32 : 19
  const blossomGeo = new THREE.IcosahedronGeometry(1, 1)
  for (let i = 0; i < clusters; i++) {
    const a = i * 2.399
    const ring = 1.1 + (i % 5) * 0.38
    const y = 4.2 + (i % 4) * 0.65 + Math.sin(a) * 0.45
    const puff = new THREE.Mesh(blossomGeo, blossomMats[i % blossomMats.length])
    puff.position.set(Math.cos(a) * ring, y, Math.sin(a) * ring * 0.72)
    puff.scale.set(1.05 + (i % 3) * 0.16, 0.72 + (i % 4) * 0.12, 0.95 + (i % 2) * 0.2)
    puff.castShadow = quality === 'high'
    tree.add(puff)
  }

  tree.position.set(34, terrainHeight(34, -43), -43)
  tree.scale.setScalar(1.45)
  scene.add(tree)

  const petalCount = quality === 'high' ? 170 : 90
  const petalGeo = new THREE.BufferGeometry()
  const positions = new Float32Array(petalCount * 3)
  const motion = []
  for (let i = 0; i < petalCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 30
    positions[i * 3 + 1] = 1 + Math.random() * 13
    positions[i * 3 + 2] = (Math.random() - 0.5) * 26
    motion.push({ phase: Math.random() * TAU, fall: 0.5 + Math.random() * 1.1, drift: 0.25 + Math.random() * 0.65 })
  }
  petalGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  const petals = new THREE.Points(petalGeo, new THREE.PointsMaterial({
    color: '#ffc8e9', size: 0.24, transparent: true, opacity: 0.88,
    depthWrite: false, blending: THREE.AdditiveBlending
  }))
  petals.position.copy(tree.position)
  scene.add(petals)
  return { tree, petals, motion, petalGeo }
}

export function buildShootingStars(scene, quality = 'high') {
  const count = quality === 'high' ? 18 : 9
  const group = new THREE.Group()
  const streaks = []
  for (let i = 0; i < count; i++) {
    const length = 5 + Math.random() * 9
    const material = new THREE.LineBasicMaterial({
      color: i % 3 === 0 ? '#ffd7ff' : '#a88cff',
      transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending,
      depthWrite: false
    })
    const geometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0), new THREE.Vector3(-length, length * 0.22, 0)
    ])
    const line = new THREE.Line(geometry, material)
    group.add(line)
    streaks.push({
      line, speed: 24 + Math.random() * 22,
      delay: Math.random() * 12, life: 0, length,
      x: (Math.random() - 0.5) * 260,
      y: 65 + Math.random() * 115,
      z: -155 - Math.random() * 70
    })
  }
  scene.add(group)
  return { group, streaks }
}

export function updateScenicEffects(effects, dt, elapsed) {
  if (!effects) return
  if (effects.tree) {
    effects.tree.rotation.z = Math.sin(elapsed * 0.55) * 0.012
    effects.tree.rotation.x = Math.sin(elapsed * 0.42) * 0.008
  }
  if (effects.petals && effects.motion) {
    const pos = effects.petals.geometry.attributes.position
    for (let i = 0; i < effects.motion.length; i++) {
      const m = effects.motion[i]
      const k = i * 3
      pos.array[k] += Math.sin(elapsed * 0.7 + m.phase) * m.drift * dt
      pos.array[k + 1] -= m.fall * dt
      pos.array[k + 2] += Math.cos(elapsed * 0.55 + m.phase) * m.drift * 0.35 * dt
      if (pos.array[k + 1] < 0) {
        pos.array[k] = (Math.random() - 0.5) * 30
        pos.array[k + 1] = 10 + Math.random() * 5
        pos.array[k + 2] = (Math.random() - 0.5) * 26
      }
    }
    pos.needsUpdate = true
  }
  if (effects.streaks) {
    effects.streaks.forEach((s) => {
      s.delay -= dt
      if (s.delay > 0) { s.line.material.opacity = 0; return }
      s.life += dt
      const x = s.x - s.life * s.speed
      const y = s.y - s.life * s.speed * 0.22
      s.line.position.set(x, y, s.z)
      s.line.material.opacity = Math.max(0, 0.9 * (1 - s.life / 1.65))
      if (s.life > 1.65) {
        s.life = 0
        s.delay = 2.5 + Math.random() * 9
        s.x = (Math.random() - 0.5) * 260
        s.y = 65 + Math.random() * 115
      }
    })
  }
}


export function buildWeatherEffects(scene, quality = 'high') {
  const count = quality === 'high' ? 520 : 190
  const positions = new Float32Array(count * 3)
  const velocity = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 58
    positions[i * 3 + 1] = Math.random() * 26
    positions[i * 3 + 2] = (Math.random() - 0.5) * 58
    velocity[i] = 17 + Math.random() * 9
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  const rain = new THREE.Points(geometry, new THREE.PointsMaterial({
    color: '#b9dfff', size: quality === 'high' ? 0.105 : 0.13,
    transparent: true, opacity: 0, depthWrite: false
  }))
  rain.frustumCulled = false
  scene.add(rain)

  const flashLight = new THREE.PointLight('#c8dcff', 0, 180, 1.7)
  flashLight.position.set(0, 34, -28)
  scene.add(flashLight)
  const boltMat = new THREE.LineBasicMaterial({
    color: '#e7f3ff', transparent: true, opacity: 0,
    blending: THREE.AdditiveBlending, depthWrite: false
  })
  const boltGeo = new THREE.BufferGeometry()
  const bolt = new THREE.Line(boltGeo, boltMat)
  scene.add(bolt)
  return { rain, rainVelocity: velocity, flashLight, bolt, stormTimer: 7 + Math.random() * 12, flash: 0, weatherClock: 0, raining: false }
}

export function updateWeatherEffects(weather, dt, elapsed, playerPosition) {
  if (!weather) return
  weather.weatherClock += dt
  // Calm-to-rain transitions are gradual and deterministic, keeping mobile rendering light.
  const cycle = (weather.weatherClock % 150) / 150
  const rainTarget = cycle > 0.58 && cycle < 0.82 ? 1 : 0
  weather.raining = rainTarget > 0
  const rain = weather.rain
  rain.position.copy(playerPosition)
  const rainOpacity = rainTarget ? 0.62 : 0
  rain.material.opacity += (rainOpacity - rain.material.opacity) * Math.min(1, dt * 1.8)
  const attr = rain.geometry.attributes.position
  for (let i = 0; i < weather.rainVelocity.length; i++) {
    const k = i * 3
    attr.array[k] += Math.sin(elapsed * 0.8 + i) * dt * 0.18
    attr.array[k + 1] -= weather.rainVelocity[i] * dt * (rainTarget ? 1 : 0.12)
    attr.array[k + 2] += dt * 1.8
    if (attr.array[k + 1] < 0) {
      attr.array[k + 1] = 18 + Math.random() * 10
      attr.array[k] = (Math.random() - 0.5) * 58
      attr.array[k + 2] = (Math.random() - 0.5) * 58
    }
  }
  attr.needsUpdate = true
  weather.stormTimer -= dt
  if (weather.stormTimer <= 0 && rainTarget) {
    weather.flash = 0.16
    weather.stormTimer = 8 + Math.random() * 16
    const x = playerPosition.x + (Math.random() - 0.5) * 65
    const z = playerPosition.z - 35 - Math.random() * 35
    const pts = [new THREE.Vector3(x, 48, z)]
    let y = 48
    for (let j = 0; j < 7; j++) {
      y -= 5.8
      pts.push(new THREE.Vector3(x + (Math.random() - 0.5) * 7, y, z + (Math.random() - 0.5) * 4))
    }
    weather.bolt.geometry.dispose()
    weather.bolt.geometry = new THREE.BufferGeometry().setFromPoints(pts)
  }
  weather.flash = Math.max(0, weather.flash - dt)
  const intensity = weather.flash > 0 ? Math.sin((weather.flash / 0.16) * Math.PI) * 3.8 : 0
  weather.flashLight.intensity = intensity
  weather.bolt.material.opacity = intensity > 0 ? Math.min(1, intensity / 2.8) : 0
}
