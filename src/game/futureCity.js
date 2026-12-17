import * as THREE from 'three'
import { terrainHeight, nameSprite } from './noise'

const standard = (color, emissive = '#000000', intensity = 0, metalness = 0.35) =>
  new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: intensity, metalness, roughness: 0.32 })

export function buildFutureCity(scene, colliders, quality = 'high') {
  const cyan = standard('#5cecff', '#08cfff', 2.1)
  const magenta = standard('#ff65d5', '#f52bb8', 1.8)
  const amber = standard('#ffc978', '#ff9b35', 1.5)
  const glass = ['#142b42', '#202c48', '#292442'].map(c => standard(c, '#10284a', 0.55, 0.78))
  const asphalt = standard('#111b2b', '#050b16', 0.15, 0.72)
  const dark = standard('#17243a', '#090f1d', 0.1, 0.55)
  const line = (w, d, x, z, material) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), material)
    m.rotation.x = -Math.PI / 2
    m.position.set(x, 0.17, z)
    scene.add(m)
    return m
  }

  // Seven avenues in each direction, with illuminated lane guides.
  for (let i = -3; i <= 3; i++) {
    const p = i * 42
    line(13, 370, p, 0, asphalt)
    line(370, 13, 0, p, asphalt)
    for (const s of [-1, 1]) {
      line(0.12, 360, p + s * 5.25, 0, cyan)
      line(360, 0.12, 0, p + s * 5.25, cyan)
    }
  }

  // Central landmark plaza and rotating holographic core.
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(15, 17, 1, 48), dark)
  plaza.position.set(0, 0.1, -4)
  scene.add(plaza)
  const halo = new THREE.Mesh(new THREE.TorusGeometry(12.5, 0.2, 8, 96), cyan)
  halo.rotation.x = Math.PI / 2
  halo.position.set(0, 1, -4)
  scene.add(halo)
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 2, 19, 12), glass[0])
  tower.position.set(0, 10, -4)
  tower.castShadow = true
  scene.add(tower)
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(2.2, 1), magenta)
  crystal.position.set(0, 20, -4)
  scene.add(crystal)
  colliders.push({ x: 0, z: -4, r: 7.5 })

  // Procedural skyline with emissive facade bands.
  const count = quality === 'high' ? 46 : 30
  const towers = []
  let index = 0
  for (let gx = -3; gx <= 3 && index < count; gx++) {
    for (let gz = -3; gz <= 3 && index < count; gz++) {
      if (Math.abs(gx) <= 1 && Math.abs(gz) <= 1) continue
      if ((gx * 7 + gz * 3) % 4 === 0) continue
      const x = gx * 42 + (gx % 2 ? 8 : -8)
      const z = gz * 42 + (gz % 2 ? -8 : 8)
      const w = 12 + Math.abs(gx * 13 + gz * 7) % 5 * 1.4
      const d = 12 + Math.abs(gx * 5 - gz * 11) % 5 * 1.4
      const h = 22 + Math.abs(gx * 19 + gz * 23) % 7 * 7
      const group = new THREE.Group()
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), glass[index % 3])
      body.position.y = h / 2
      body.castShadow = quality === 'high'
      body.receiveShadow = true
      group.add(body)
      const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, 0.6, d + 0.8), dark)
      roof.position.y = h + 0.3
      group.add(roof)
      const crown = new THREE.Mesh(new THREE.BoxGeometry(w * 0.45, 2, d * 0.45), index % 2 ? magenta : cyan)
      crown.position.y = h + 1.5
      group.add(crown)
      const floors = Math.max(4, Math.floor(h / 4.2))
      for (let f = 1; f < floors; f++) {
        const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.05, 0.12, d + 0.05), [cyan, magenta, amber][(index + f) % 3])
        band.position.y = f * h / floors
        group.add(band)
      }
      group.position.set(x, terrainHeight(x, z) - 0.1, z)
      scene.add(group)
      towers.push(group)
      colliders.push({ x, z, r: Math.max(w, d) * 0.52 })
      index++
    }
  }

  // Green pocket parks between the outer city blocks.
  const treeMat = standard('#267e70', '#075b50', 0.35, 0.08)
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4
    const x = Math.cos(a) * 104
    const z = Math.sin(a) * 104
    const park = new THREE.Mesh(new THREE.CylinderGeometry(10, 10, 0.28, 24), standard('#24534d', '#0c302d', 0.2, 0.05))
    park.position.set(x, terrainHeight(x, z) + 0.12, z)
    scene.add(park)
    for (let j = 0; j < 5; j++) {
      const tx = x + Math.cos(j * 1.25) * (3 + j % 2 * 2)
      const tz = z + Math.sin(j * 1.25) * (3 + j % 2 * 2)
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.32, 3.2, 7), dark)
      trunk.position.set(tx, terrainHeight(tx, tz) + 1.6, tz)
      const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.8, 1), treeMat)
      crown.position.set(tx, terrainHeight(tx, tz) + 4, tz)
      scene.add(trunk, crown)
    }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(7.2, 0.08, 6, 40), amber)
    ring.rotation.x = Math.PI / 2
    ring.position.set(x, park.position.y + 0.2, z)
    scene.add(ring)
  }


  // Expanded world map: administrative layers from city wards to outer towns and communes.
  const regions = [
    { type: 'ward', name: 'Shibuya', x: -145, z: -115, color: '#e879ff', radius: 155 },
    { type: 'ward', name: 'Shinjuku', x: 145, z: -115, color: '#e879ff', radius: 155 },
    { type: 'ward', name: 'Minato', x: -145, z: 125, color: '#e879ff', radius: 155 },
    { type: 'ward', name: 'Sumida', x: 145, z: 125, color: '#e879ff', radius: 155 },
    { type: 'town', name: 'Tachikawa', x: 0, z: -365, color: '#53caff', radius: 205 },
    { type: 'town', name: 'Kawaguchi', x: 365, z: 0, color: '#53caff', radius: 205 },
    { type: 'town', name: 'Hachioji', x: 0, z: 365, color: '#53caff', radius: 205 },
    { type: 'town', name: 'Fuchu', x: -365, z: 0, color: '#53caff', radius: 205 },
    { type: 'commune', name: 'Okutama', x: -560, z: -470, color: '#70e69a', radius: 175 },
    { type: 'commune', name: 'Hinode', x: 560, z: -470, color: '#70e69a', radius: 175 },
    { type: 'commune', name: 'Mitaka', x: -560, z: 470, color: '#70e69a', radius: 175 },
    { type: 'commune', name: 'Kiyose', x: 560, z: 470, color: '#70e69a', radius: 175 },
  ]
  const boundaryRings = []
  ;[
    { radius: 205, color: '#e879ff', tube: 0.55 },
    { radius: 430, color: '#53caff', tube: 0.8 },
    { radius: 680, color: '#70e69a', tube: 1.0 },
  ].forEach(({ radius, color, tube }) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(radius, tube, 6, 180),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.42 })
    )
    ring.rotation.x = Math.PI / 2
    ring.position.y = 0.45
    scene.add(ring)
    boundaryRings.push(ring)
  })

  const regionLabels = []
  const townMaterials = [
    standard('#35465a', '#142d45', 0.25, 0.35),
    standard('#59475a', '#351b38', 0.2, 0.25),
    standard('#75604b', '#392818', 0.12, 0.12),
  ]
  regions.forEach((region, index) => {
    const label = new THREE.Sprite(new THREE.SpriteMaterial({
      map: nameSprite(region.name, region.color), transparent: true, depthWrite: false,
    }))
    label.scale.set(region.type === 'commune' ? 5.8 : 6.8, 1.25, 1)
    label.position.set(region.x, terrainHeight(region.x, region.z) + 17, region.z)
    scene.add(label)
    regionLabels.push(label)

    // Small clusters make each administrative area explorable and visually distinct.
    const count = region.type === 'ward' ? 7 : region.type === 'town' ? 10 : 8
    for (let i = 0; i < count; i++) {
      const angle = i / count * Math.PI * 2
      const distance = region.type === 'ward' ? 24 + (i % 3) * 13 : 28 + (i % 4) * 15
      const x = region.x + Math.cos(angle) * distance
      const z = region.z + Math.sin(angle) * distance
      const rural = region.type === 'commune'
      const w = rural ? 5 + (i % 3) : 7 + (i % 3) * 2
      const h = rural ? 4 + (i % 2) * 2 : region.type === 'town' ? 9 + (i % 4) * 3 : 15 + (i % 4) * 5
      const building = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, w * 0.85),
        rural ? townMaterials[2] : townMaterials[region.type === 'town' ? 1 : 0]
      )
      building.position.set(x, terrainHeight(x, z) + h / 2, z)
      building.castShadow = quality === 'high'
      building.receiveShadow = true
      scene.add(building)
      if (rural) {
        const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.72, 2.2, 4), vermilion)
        roof.position.set(x, building.position.y + h / 2 + 1, z)
        roof.rotation.y = Math.PI / 4
        scene.add(roof)
      }
    }
  })

  // Scenic connecting roads link the city center to the town and rural rings.
  const connectorRoads = []
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(7, 520),
      asphalt
    )
    road.rotation.x = -Math.PI / 2
    road.rotation.z = -angle
    road.position.set(Math.cos(angle) * 300, 0.2, Math.sin(angle) * 300)
    scene.add(road)
    connectorRoads.push(road)
  }

  // Moving autonomous cars on the avenues.
  const traffic = []
  const trafficCount = quality === 'high' ? 18 : 9
  for (let i = 0; i < trafficCount; i++) {
    const axis = i % 2
    const lane = (Math.floor(i / 2) % 5 - 2) * 42 + (axis ? 2.4 : -2.4)
    const car = new THREE.Group()
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.72, 4.1), dark)
    body.position.y = 0.65
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.6, 1.8), glass[0])
    canopy.position.set(0, 1.15, -0.2)
    const underglow = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 3.3), [cyan, magenta, amber][i % 3])
    underglow.position.y = 0.25
    car.add(body, canopy, underglow)
    scene.add(car)
    traffic.push({ car, axis, lane, offset: i / trafficCount * 360, speed: 8 + i % 4 * 2 })
  }

  // Tokyo identity: sakura avenues, a vermilion torii gate and a compact temple.
  const bark = standard('#624044', '#180b12', 0.05, 0.12)
  const blossomMats = [
    standard('#ffb7d4', '#ff6fae', 0.75, 0.08),
    standard('#ffd4e5', '#ff9fc8', 0.55, 0.08),
    standard('#f48fbd', '#ed4f9b', 0.7, 0.08),
  ]
  const sakuraTrees = []
  const treePositions = []
  for (let i = 0; i < 30; i++) {
    const side = i % 2 ? 1 : -1
    const laneIndex = Math.floor(i / 2)
    const x = side * (18 + (laneIndex % 5) * 3.2)
    const z = -150 + laneIndex * 20
    if (Math.hypot(x, z) < 27) continue
    treePositions.push([x, z])
    const tree = new THREE.Group()
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.42, 5.8, 8), bark)
    trunk.position.y = 2.9
    tree.add(trunk)
    for (let b = 0; b < 5; b++) {
      const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.16, 2.7, 6), bark)
      branch.position.set(Math.cos(b * 1.25) * 0.8, 4.2 + (b % 2) * 0.45, Math.sin(b * 1.25) * 0.8)
      branch.rotation.z = Math.cos(b * 1.25) * 0.65
      branch.rotation.x = Math.sin(b * 1.25) * 0.65
      tree.add(branch)
    }
    for (let k = 0; k < 9; k++) {
      const cluster = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15 + (k % 3) * 0.22, 1), blossomMats[k % 3])
      cluster.position.set(Math.cos(k * 2.4) * (0.9 + k % 2), 5.1 + Math.sin(k * 1.7) * 1.05, Math.sin(k * 2.4) * (0.9 + k % 2))
      cluster.scale.y = 0.72
      tree.add(cluster)
    }
    tree.position.set(x, terrainHeight(x, z), z)
    scene.add(tree)
    sakuraTrees.push(tree)
  }

  // A Japanese shrine gate and lantern-lit garden near the eastern park.
  const shrine = new THREE.Group()
  const vermilion = standard('#bd2639', '#6f071b', 0.25, 0.28)
  const gatePostGeo = new THREE.CylinderGeometry(0.42, 0.52, 8, 12)
  for (const x of [-5.5, 5.5]) {
    const post = new THREE.Mesh(gatePostGeo, vermilion)
    post.position.set(x, 4, 0)
    shrine.add(post)
  }
  const crossbar = new THREE.Mesh(new THREE.BoxGeometry(16, 0.75, 1.2), vermilion)
  crossbar.position.y = 8
  shrine.add(crossbar)
  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(18, 0.6, 1.8), dark)
  topBeam.position.y = 8.8
  shrine.add(topBeam)
  const plaque = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.6, 0.35), amber)
  plaque.position.set(0, 6.9, 0.8)
  shrine.add(plaque)
  shrine.position.set(112, terrainHeight(112, -34), -34)
  scene.add(shrine)

  const lanterns = []
  for (let i = 0; i < 12; i++) {
    const x = 96 + (i % 6) * 6
    const z = -52 + Math.floor(i / 6) * 34
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 2.3, 7), dark)
    post.position.set(x, terrainHeight(x, z) + 1.15, z)
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.1, 1.05), amber)
    lamp.position.set(x, terrainHeight(x, z) + 2.55, z)
    scene.add(post, lamp)
    lanterns.push(lamp)
    if (quality === 'high') {
      const glow = new THREE.PointLight('#ffad69', 0.65, 8)
      glow.position.copy(lamp.position)
      scene.add(glow)
    }
  }

  // Falling cherry-blossom petals: lightweight point particles, animated every frame.
  const petalCount = quality === 'high' ? 520 : 180
  const petalPositions = new Float32Array(petalCount * 3)
  const petalData = []
  for (let i = 0; i < petalCount; i++) {
    petalPositions[i * 3] = (Math.random() - 0.5) * 260
    petalPositions[i * 3 + 1] = 3 + Math.random() * 34
    petalPositions[i * 3 + 2] = (Math.random() - 0.5) * 300
    petalData.push({ fall: 1.1 + Math.random() * 1.8, sway: Math.random() * Math.PI * 2, drift: 0.35 + Math.random() * 0.9 })
  }
  const petalGeometry = new THREE.BufferGeometry()
  petalGeometry.setAttribute('position', new THREE.BufferAttribute(petalPositions, 3))
  const petalPoints = new THREE.Points(petalGeometry, new THREE.PointsMaterial({
    color: '#ffb5d2', size: quality === 'high' ? 0.34 : 0.27,
    transparent: true, opacity: 0.9, depthWrite: false, sizeAttenuation: true,
  }))
  scene.add(petalPoints)

  // Floating holographic signs and luminous street lamps.
  const signs = []
  for (let i = 0; i < 10; i++) {
    const x = (i % 2 ? 1 : -1) * (48 + Math.floor(i / 2) * 36)
    const z = i % 3 === 0 ? -20 : 20
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(7, 3.2), i % 2 ? magenta : cyan)
    sign.position.set(x, 15 + i % 3 * 4, z)
    sign.lookAt(0, sign.position.y, 0)
    scene.add(sign)
    signs.push(sign)
  }
  const bulbs = []
  for (let i = -3; i <= 3; i++) {
    for (const side of [-1, 1]) {
      const x = i * 42 + side * 8.5
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 5.5, 7), dark)
      pole.position.set(x, 2.75, 0)
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), amber)
      bulb.position.set(x, 5.6, 0)
      scene.add(pole, bulb)
      bulbs.push(bulb)
      if (quality === 'high' && i % 2 === 0) {
        const light = new THREE.PointLight('#45dfff', 0.8, 13)
        light.position.set(x, 5.3, 0)
        scene.add(light)
      }
    }
  }

  const update = (time, dt = 0.016) => {
    const positions = petalGeometry.attributes.position.array
    for (let i = 0; i < petalCount; i++) {
      const p = petalData[i]
      positions[i * 3 + 1] -= p.fall * dt
      positions[i * 3] += Math.sin(time * p.drift + p.sway) * dt * 1.25
      positions[i * 3 + 2] += Math.cos(time * p.drift * 0.7 + p.sway) * dt * 0.45
      if (positions[i * 3 + 1] < 0) {
        positions[i * 3] = (Math.random() - 0.5) * 260
        positions[i * 3 + 1] = 30 + Math.random() * 12
        positions[i * 3 + 2] = (Math.random() - 0.5) * 300
      }
    }
    petalGeometry.attributes.position.needsUpdate = true
    sakuraTrees.forEach((tree, i) => { tree.rotation.z = Math.sin(time * 0.45 + i) * 0.018 })
    lanterns.forEach((lamp, i) => { lamp.material.emissiveIntensity = 1.1 + Math.sin(time * 2.2 + i) * 0.25 })
    halo.rotation.z = time * 0.28
    crystal.rotation.y = time * 0.55
    crystal.position.y = 20 + Math.sin(time * 1.7) * 0.5
    traffic.forEach(({ car, axis, lane, offset, speed }) => {
      const distance = (offset + time * speed) % 360 - 180
      if (axis) {
        car.position.set(lane, 0.1, distance)
        car.rotation.y = 0
      } else {
        car.position.set(distance, 0.1, lane)
        car.rotation.y = Math.PI / 2
      }
    })
    signs.forEach((sign, i) => { sign.material.opacity = 0.75 + Math.sin(time * 2 + i) * 0.2; sign.material.transparent = true })
    bulbs.forEach((bulb, i) => bulb.scale.setScalar(0.9 + Math.sin(time * 2.4 + i) * 0.12))
  }
  return { update, towers, traffic, sakuraTrees, petalPoints, regions, boundaryRings, regionLabels }
}
