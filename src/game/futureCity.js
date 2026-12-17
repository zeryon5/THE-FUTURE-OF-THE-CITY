import * as THREE from 'three'
import { terrainHeight } from './noise'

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

  const update = (time) => {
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
  return { update, towers, traffic }
}
