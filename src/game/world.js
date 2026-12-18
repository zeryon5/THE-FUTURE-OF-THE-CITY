// World construction: sky, terrain, city, forest, particles
import * as THREE from 'three'
import { terrainHeight, noise2, makeRadialTexture, TAU } from './noise'


export function buildClouds(scene, quality = 'high') {
  // World units are metres (1 Three.js unit = 1 metre); cloud height and spacing follow that scale.
  const clouds = []
  const cloudMat = new THREE.MeshStandardMaterial({
    color: '#f4f1ff', roughness: 1, transparent: true, opacity: 0.86,
    depthWrite: false, emissive: '#5d6685', emissiveIntensity: 0.12,
  })
  const puffGeo = new THREE.SphereGeometry(1, 10, 7)
  const count = quality === 'high' ? 13 : 7
  for (let i = 0; i < count; i++) {
    const group = new THREE.Group()
    const scale = 3.8 + (i % 4) * 1.25
    const puffs = 4 + (i % 3)
    for (let j = 0; j < puffs; j++) {
      const puff = new THREE.Mesh(puffGeo, cloudMat)
      puff.position.set((j - (puffs - 1) / 2) * scale * 0.62, Math.sin(j * 1.7) * scale * 0.13, Math.cos(j * 2.1) * scale * 0.18)
      puff.scale.set(scale * (0.82 + (j % 2) * 0.24), scale * 0.42, scale * 0.58)
      group.add(puff)
    }
    const a = i / count * TAU
    const radius = 70 + (i % 5) * 24
    group.position.set(Math.cos(a) * radius, 48 + (i % 4) * 7, Math.sin(a) * radius)
    group.userData.drift = 0.8 + (i % 4) * 0.22
    group.userData.baseY = group.position.y
    group.userData.phase = i * 1.37
    scene.add(group)
    clouds.push(group)
  }
  return clouds
}

export function updateClouds(clouds, dt, elapsed) {
  if (!clouds) return
  clouds.forEach((cloud) => {
    cloud.position.x += cloud.userData.drift * dt
    cloud.position.y = cloud.userData.baseY + Math.sin(elapsed * 0.16 + cloud.userData.phase) * 0.45
    if (cloud.position.x > 210) cloud.position.x = -210
  })
}

function buildStreetFurniture(scene, quality = 'high') {
  const poleMat = new THREE.MeshStandardMaterial({ color: '#30394e', metalness: 0.72, roughness: 0.34 })
  const lampMat = new THREE.MeshBasicMaterial({ color: '#ffe2a6' })
  const glowMat = new THREE.MeshBasicMaterial({ color: '#8deaff' })
  const signMat = new THREE.MeshStandardMaterial({ color: '#17243b', metalness: 0.45, roughness: 0.5, emissive: '#071a2c', emissiveIntensity: 0.3 })
  const count = quality === 'high' ? 24 : 12
  for (let i = 0; i < count; i++) {
    const a = i / count * TAU
    const r = 57 + (i % 2) * 4
    const x = Math.cos(a) * r, z = Math.sin(a) * r
    const y = terrainHeight(x, z)
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 5.2, 7), poleMat)
    pole.position.set(x, y + 2.6, z)
    scene.add(pole)
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.1, 0.1), poleMat)
    arm.position.set(x + Math.cos(a) * 0.55, y + 5.05, z + Math.sin(a) * 0.55)
    arm.rotation.y = -a
    scene.add(arm)
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 7), lampMat)
    bulb.position.set(x + Math.cos(a) * 1.05, y + 4.95, z + Math.sin(a) * 1.05)
    scene.add(bulb)
    if (quality === 'high' && i % 3 === 0) {
      const light = new THREE.PointLight('#ffd9a0', 0.45, 10)
      light.position.copy(bulb.position)
      scene.add(light)
    }
    if (i % 2 === 0) {
      const board = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.62, 0.1), signMat)
      board.position.set(x - Math.sin(a) * 1.15, y + 2.35, z + Math.cos(a) * 1.15)
      board.rotation.y = -a
      scene.add(board)
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.055, 0.025), glowMat)
      stripe.position.set(board.position.x, board.position.y + 0.08, board.position.z + 0.07)
      stripe.rotation.y = -a
      scene.add(stripe)
    }
  }
}

export function buildSky(scene) {
  const skyGeo = new THREE.SphereGeometry(400, 32, 20)
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      top: { value: new THREE.Color('#08020f') },
      mid: { value: new THREE.Color('#3b0f5e') },
      bottom: { value: new THREE.Color('#83308f') },
    },
    vertexShader: `
      varying vec3 vPos;
      void main(){ vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }
    `,
    fragmentShader: `
      uniform vec3 top; uniform vec3 mid; uniform vec3 bottom; varying vec3 vPos;
      void main(){
        float h = normalize(vPos).y;
        vec3 c = mix(bottom, mid, smoothstep(-0.18, 0.34, h));
        c = mix(c, top, smoothstep(0.24, 0.92, h));
        gl_FragColor = vec4(c, 1.0);
      }
    `,
  })
  scene.add(new THREE.Mesh(skyGeo, skyMat))

  const starGeo = new THREE.BufferGeometry()
  const stars = []
  for (let i = 0; i < 1400; i++) {
    const r = 260 + Math.random() * 100
    const th = Math.random() * TAU
    const ph = Math.acos(Math.random() * 0.92)
    stars.push(r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph), r * Math.sin(ph) * Math.sin(th))
  }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(stars, 3))
  const starField = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({
      color: '#e9d7ff',
      size: 1.7,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  )
  scene.add(starField)

  const moonSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: makeRadialTexture('rgba(255,246,255,1)', 'rgba(190,120,255,0)'),
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    })
  )
  moonSprite.scale.set(52, 52, 1)
  moonSprite.position.set(-118, 104, -205)
  scene.add(moonSprite)

  return { starField, moonSprite, skyMaterial: skyMat }
}

export function buildTerrain(scene, quality) {
  const seg = quality === 'high' ? 128 : 84
  const geo = new THREE.PlaneGeometry(460, 460, seg, seg)
  geo.rotateX(-Math.PI / 2)

  const pos = geo.attributes.position
  const colors = []
  const cGrass = new THREE.Color('#2c5a48')
  const cGrass2 = new THREE.Color('#3f7a5c')
  const cPink = new THREE.Color('#8a4a7d')
  const cRock = new THREE.Color('#463a58')
  const cPath = new THREE.Color('#6b5a86')

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const z = pos.getZ(i)
    const h = terrainHeight(x, z)
    pos.setY(i, h)
    const d = Math.sqrt(x * x + z * z)
    const n = noise2(x * 0.08, z * 0.08)
    let c
    if (d < 30) c = cPath.clone().lerp(cGrass, n * 0.5)
    else if (h > 3.4) c = cRock.clone().lerp(cPink, n * 0.3)
    else c = cGrass.clone().lerp(cGrass2, n)
    if (Math.abs(d - 46) < 9) c.lerp(cPath, 0.55)
    const shade = 0.86 + n * 0.28
    colors.push(c.r * shade, c.g * shade, c.b * shade)
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()

  const ground = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, metalness: 0.02 })
  )
  ground.receiveShadow = true
  scene.add(ground)

  const waterGeo = new THREE.PlaneGeometry(900, 900, 60, 60)
  waterGeo.rotateX(-Math.PI / 2)
  const waterMat = new THREE.ShaderMaterial({
    transparent: true,
    uniforms: { uTime: { value: 0 }, cA: { value: new THREE.Color('#0b1e3d') }, cB: { value: new THREE.Color('#3f6fd0') } },
    vertexShader: `
      uniform float uTime; varying float vW; varying vec2 vUv;
      void main(){
        vUv = uv;
        vec3 p = position;
        float w = sin(p.x*0.09 + uTime*0.9)*0.34 + sin(p.z*0.13 - uTime*1.25)*0.26 + sin((p.x+p.z)*0.05 + uTime*0.6)*0.2;
        p.y += w; vW = w;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime; uniform vec3 cA; uniform vec3 cB; varying float vW; varying vec2 vUv;
      void main(){
        float s = sin((vUv.x*38.0) + uTime*1.5)*0.5+0.5;
        float s2 = sin((vUv.y*26.0) - uTime*1.1)*0.5+0.5;
        float m = s*0.55 + s2*0.45;
        vec3 c = mix(cA, cB, m*0.65 + vW*0.35);
        gl_FragColor = vec4(c, 0.9);
      }
    `,
  })
  const water = new THREE.Mesh(waterGeo, waterMat)
  water.position.y = -1.6
  scene.add(water)

  return { ground, waterMat }
}

const MATS = {}

function cityMats() {
  if (MATS.stone) return MATS
  MATS.stone = new THREE.MeshStandardMaterial({ color: '#4a3a5e', roughness: 0.85, metalness: 0.1 })
  MATS.wood = new THREE.MeshStandardMaterial({ color: '#5a2f3d', roughness: 0.8 })
  MATS.roof = new THREE.MeshStandardMaterial({ color: '#7a2850', roughness: 0.55, metalness: 0.22 })
  MATS.gold = new THREE.MeshStandardMaterial({
    color: '#ffcf70',
    metalness: 0.85,
    roughness: 0.25,
    emissive: new THREE.Color('#5a3a00'),
    emissiveIntensity: 0.5,
  })
  MATS.glow = new THREE.MeshStandardMaterial({
    color: '#ffd9a8',
    emissive: new THREE.Color('#ffb35c'),
    emissiveIntensity: 2.4,
    roughness: 0.4,
  })
  return MATS
}

function makePagoda(scene, x, z, s, m) {
  const g = new THREE.Group()
  const base = new THREE.Mesh(new THREE.CylinderGeometry(5.2 * s, 5.8 * s, 1.2, 12), new THREE.MeshStandardMaterial({ color: '#3d2f50', roughness: 0.9 }))
  base.position.y = 0.4
  base.receiveShadow = true
  g.add(base)

  let y = 1.4
  ;[4.6, 3.8, 3.0, 2.2].forEach((r) => {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(r * s, r * s * 1.03, 2.1 * s, 12), m.wood)
    body.position.y = y + 1.05 * s
    body.castShadow = true
    g.add(body)
    const roof = new THREE.Mesh(new THREE.ConeGeometry((r + 0.85) * s, 1.25 * s, 12), m.roof)
    roof.position.y = y + 2.1 * s + 0.55 * s
    roof.castShadow = true
    g.add(roof)
    const trim = new THREE.Mesh(new THREE.TorusGeometry((r + 0.8) * s, 0.075 * s, 5, 18), m.gold)
    trim.position.y = y + 2.1 * s
    trim.rotation.x = Math.PI / 2
    g.add(trim)
    y += 2.55 * s
  })
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.3 * s, 2.6 * s, 8), m.gold)
  spire.position.y = y + 1.6 * s
  g.add(spire)
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.36 * s, 12, 12), m.glow)
  orb.position.y = y + 2.9 * s
  g.add(orb)

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU
    const w = new THREE.Mesh(new THREE.PlaneGeometry(0.6 * s, 1.0 * s), m.glow)
    w.position.set(Math.cos(a) * 4.5 * s, 2.2 * s, Math.sin(a) * 4.5 * s)
    w.lookAt(new THREE.Vector3(0, 2.2 * s, 0))
    g.add(w)
  }

  g.position.set(x, -0.3, z)
  scene.add(g)
}

function makeHouse(scene, x, z, s, ry, m) {
  const g = new THREE.Group()
  const body = new THREE.Mesh(new THREE.BoxGeometry(5 * s, 3.2 * s, 4.4 * s), m.wood)
  body.position.y = 1.6 * s
  body.castShadow = true
  body.receiveShadow = true
  g.add(body)
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.6 * s, 2.2 * s, 4), m.roof)
  roof.rotation.y = Math.PI / 4
  roof.position.y = 4.2 * s
  roof.castShadow = true
  g.add(roof)
  const door = new THREE.Mesh(new THREE.PlaneGeometry(1.4 * s, 2.1 * s), new THREE.MeshStandardMaterial({ color: '#2a1520' }))
  door.position.set(0, 1.1 * s, 2.22 * s)
  g.add(door)
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.24 * s, 10, 10), m.glow)
  lamp.position.set(1.5 * s, 2.6 * s, 2.3 * s)
  g.add(lamp)
  g.position.set(x, -0.3, z)
  g.rotation.y = ry
  scene.add(g)
}

function makeTorii(scene, x, z, ry, m) {
  const g = new THREE.Group()
  ;[-1, 1].forEach((s) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 6.4, 10), m.roof)
    p.position.set(s * 3.1, 3.2, 0)
    p.castShadow = true
    g.add(p)
  })
  const top = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.42, 0.6), m.roof)
  top.position.y = 6.5
  g.add(top)
  const top2 = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.3, 0.5), m.gold)
  top2.position.y = 6.0
  g.add(top2)
  g.position.set(x, -0.3, z)
  g.rotation.y = ry
  scene.add(g)
}

function makeLantern(scene, x, z, m) {
  const g = new THREE.Group()
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 2.6, 6), m.wood)
  post.position.y = 1.3
  g.add(post)
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 12), m.glow)
  lamp.position.y = 2.75
  g.add(lamp)
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.3, 8), m.wood)
  cap.position.y = 3.1
  g.add(cap)
  g.position.set(x, -0.3, z)
  scene.add(g)
}

function makeFloatingIsland(scene, x, y, z, s) {
  const g = new THREE.Group()
  const rock = new THREE.Mesh(new THREE.ConeGeometry(7 * s, 8 * s, 8), new THREE.MeshStandardMaterial({ color: '#3a2a4e', roughness: 0.95 }))
  rock.rotation.x = Math.PI
  rock.position.y = -4 * s
  g.add(rock)
  const top = new THREE.Mesh(new THREE.CylinderGeometry(7.2 * s, 6.6 * s, 1.1 * s, 10), new THREE.MeshStandardMaterial({ color: '#3f6b53', roughness: 0.9 }))
  g.add(top)
  const tree = new THREE.Mesh(
    new THREE.IcosahedronGeometry(2.1 * s, 0),
    new THREE.MeshStandardMaterial({ color: '#ff9ecf', roughness: 0.8, emissive: new THREE.Color('#6a1f4a'), emissiveIntensity: 0.4 })
  )
  tree.position.y = 2.4 * s
  g.add(tree)
  g.position.set(x, y, z)
  scene.add(g)
}


function buildTokyoSkyline(scene, quality) {
  // Procedural Tokyo skyline: shared materials and modest geometry counts for mobile.
  const count = quality === 'high' ? 32 : 14
  const towerMats = [
    new THREE.MeshStandardMaterial({ color: '#17233f', roughness: 0.3, metalness: 0.72, emissive: '#07182b', emissiveIntensity: 0.28 }),
    new THREE.MeshStandardMaterial({ color: '#252044', roughness: 0.34, metalness: 0.62, emissive: '#130b28', emissiveIntensity: 0.25 }),
    new THREE.MeshStandardMaterial({ color: '#18364a', roughness: 0.28, metalness: 0.68, emissive: '#08202a', emissiveIntensity: 0.3 }),
  ]
  const neonMats = [
    new THREE.MeshBasicMaterial({ color: '#55dcff' }),
    new THREE.MeshBasicMaterial({ color: '#ff70d7' }),
    new THREE.MeshBasicMaterial({ color: '#ffc77d' }),
  ]
  const seed = (n) => {
    const v = Math.sin(n * 127.1 + 311.7) * 43758.5453
    return v - Math.floor(v)
  }

  for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU + (seed(i + 4) - 0.5) * 0.16
    const radius = 76 + seed(i + 20) * 66
    const x = Math.cos(a) * radius
    const z = Math.sin(a) * radius
    const width = 4 + seed(i + 40) * 4.8
    const depth = 4 + seed(i + 60) * 4.8
    const height = 14 + seed(i + 80) * (quality === 'high' ? 38 : 22)
    const group = new THREE.Group()
    const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), towerMats[i % towerMats.length])
    body.position.y = height / 2
    body.castShadow = quality === 'high'
    body.receiveShadow = true
    group.add(body)

    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.07, height * 0.76, 0.05), neonMats[i % neonMats.length])
    strip.position.set(width * 0.28, height * 0.53, depth / 2 + 0.035)
    group.add(strip)
    if (i % 3 === 0) {
      const crown = new THREE.Mesh(new THREE.BoxGeometry(width * 0.42, 1.1, depth * 0.42), neonMats[(i + 1) % neonMats.length])
      crown.position.y = height + 0.55
      group.add(crown)
    }
    group.position.set(x, terrainHeight(x, z) - 0.1, z)
    group.rotation.y = a * 0.18
    scene.add(group)
  }

  // Tokyo Tower-inspired landmark with a luminous observation ring.
  const landmark = new THREE.Group()
  const red = new THREE.MeshStandardMaterial({ color: '#e36a52', roughness: 0.32, metalness: 0.62, emissive: '#52121d', emissiveIntensity: 0.42 })
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 3.2, 32, 8), red)
  tower.position.y = 16
  landmark.add(tower)
  const ring = new THREE.Mesh(new THREE.TorusGeometry(4.8, 0.16, 8, 48), new THREE.MeshBasicMaterial({ color: '#ff75d8' }))
  ring.rotation.x = Math.PI / 2
  ring.position.y = 10
  landmark.add(ring)
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff0bd' }))
  beacon.position.y = 32.4
  landmark.add(beacon)
  landmark.position.set(-108, terrainHeight(-108, -55), -55)
  scene.add(landmark)
}

function buildNeonStreetDetails(scene, quality = 'high') {
  const cyan = new THREE.MeshBasicMaterial({ color: '#54e8ff' })
  const pink = new THREE.MeshBasicMaterial({ color: '#ff63d5' })
  const warm = new THREE.MeshBasicMaterial({ color: '#ffd58a' })
  const windowGeo = new THREE.BoxGeometry(0.34, 0.62, 0.045)
  const windows = new THREE.InstancedMesh(windowGeo, warm, quality === 'high' ? 520 : 190)
  const dummy = new THREE.Object3D()
  let n = 0
  const max = windows.count
  for (let b = 0; b < (quality === 'high' ? 32 : 14); b++) {
    const a = (b / (quality === 'high' ? 32 : 14)) * TAU
    const radius = 76 + ((Math.sin(b * 127.1 + 311.7) * 43758.5453) % 1) * 45
    const x = Math.cos(a) * radius
    const z = Math.sin(a) * radius
    const h = 16 + (b % 7) * 5
    for (let floor = 1; floor < 8 && n < max; floor++) {
      for (let col = -1; col <= 1 && n < max; col++) {
        dummy.position.set(x + col * 1.0, terrainHeight(x, z) + floor * (h / 8), z + (Math.cos(a) * 2.6))
        dummy.rotation.y = -a
        dummy.scale.setScalar(0.82 + ((b + floor + col) % 3) * 0.12)
        dummy.updateMatrix()
        windows.setMatrixAt(n++, dummy.matrix)
      }
    }
  }
  windows.count = n
  windows.instanceMatrix.needsUpdate = true
  scene.add(windows)

  const signs = []
  const signColors = [cyan, pink, warm]
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU
    const x = Math.cos(a) * 24
    const z = Math.sin(a) * 24
    const sign = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.38, 0.12), signColors[i % signColors.length])
    sign.position.set(x, 2.7 + (i % 3) * 0.42, z)
    sign.rotation.y = -a
    scene.add(sign)
    signs.push(sign)
  }

  // Thin illuminated road-edge strips make the central approach legible at night.
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.035, 11), i % 2 ? pink : cyan)
    strip.position.set(Math.cos(a) * 31, 0.16, Math.sin(a) * 31)
    strip.rotation.y = -a
    scene.add(strip)
  }
  scene.userData.neonSigns = signs
}

export function buildTrafficSystem(scene, quality = 'high') {
  const cars = []
  const bodyMats = ['#263b60', '#44284f', '#1d5364', '#68405c', '#d6e1ed', '#b74a63', '#d6a84b'].map(color => new THREE.MeshStandardMaterial({ color, metalness: 0.48, roughness: 0.34 }))
  const glass = new THREE.MeshStandardMaterial({ color: '#8deaff', metalness: 0.25, roughness: 0.18, transparent: true, opacity: 0.78 })
  const wheelMat = new THREE.MeshStandardMaterial({ color: '#10121d', roughness: 0.82 })
  const chrome = new THREE.MeshStandardMaterial({ color: '#aebbd0', metalness: 0.82, roughness: 0.22 })
  const head = new THREE.MeshBasicMaterial({ color: '#d8f6ff' })
  const tail = new THREE.MeshBasicMaterial({ color: '#ff416d' })
  const types = quality === 'high'
    ? ['motorcycle', 'sedan', 'suv', 'van', 'bus', 'sedan', 'motorcycle', 'suv', 'van', 'bus']
    : ['motorcycle', 'sedan', 'suv', 'van', 'bus']
  const box = (g, w, h, d, mat, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat)
    m.position.set(x, y, z); g.add(m); return m
  }
  types.forEach((type, i) => {
    const g = new THREE.Group()
    const mat = bodyMats[i % bodyMats.length]
    const wheels = []
    const addWheel = (x, z, radius = 0.34, width = 0.22) => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 12), wheelMat)
      w.rotation.z = Math.PI / 2
      w.position.set(x, radius, z)
      g.add(w); wheels.push(w)
    }
    if (type === 'motorcycle') {
      // Two-wheeled street motorcycle with visible frame, tank, seat and handlebars.
      addWheel(0, 1.05, 0.43, 0.16); addWheel(0, -1.05, 0.43, 0.16)
      box(g, 0.16, 0.16, 1.55, chrome, 0, 0.72, 0)
      box(g, 0.54, 0.38, 0.62, mat, 0, 1.05, 0.12)
      box(g, 0.4, 0.16, 0.72, wheelMat, 0, 1.12, -0.48)
      box(g, 0.62, 0.1, 0.12, chrome, 0, 1.22, 0.85)
      box(g, 0.18, 0.12, 0.14, head, 0, 1.02, 0.91)
      box(g, 0.18, 0.1, 0.14, tail, 0, 0.95, -0.88)
      g.userData.vehicleType = 'motorcycle'
    } else {
      const dims = type === 'sedan' ? { w:1.9,h:0.62,d:4.1, roofW:1.55, roofH:0.5, roofD:1.9, wheelR:0.34, wheelZ:1.28 } :
        type === 'suv' ? { w:2.05,h:0.82,d:4.5, roofW:1.75, roofH:0.66, roofD:2.35, wheelR:0.4, wheelZ:1.38 } :
        type === 'van' ? { w:2.12,h:1.18,d:5.4, roofW:1.92, roofH:0.85, roofD:3.4, wheelR:0.42, wheelZ:1.82 } :
        { w:2.48,h:1.55,d:8.2, roofW:2.28, roofH:1.2, roofD:5.9, wheelR:0.48, wheelZ:2.85 }
      box(g, dims.w, dims.h, dims.d, mat, 0, dims.h / 2 + 0.38, 0)
      box(g, dims.roofW, dims.roofH, dims.roofD, glass, 0, dims.h + dims.roofH / 2 + 0.38, type === 'sedan' ? -0.12 : -0.25)
      const zFront = dims.d / 2 - 0.12
      box(g, dims.w * 0.76, 0.14, 0.08, head, 0, 0.72, zFront)
      box(g, dims.w * 0.76, 0.14, 0.08, tail, 0, 0.72, -zFront)
      const axle = type === 'bus' ? 3 : type === 'van' ? 2 : 1
      for (let axleIndex = 0; axleIndex < axle; axleIndex++) {
        const z = -dims.d * 0.31 + axleIndex * (dims.d * 0.62 / Math.max(1, axle - 1))
        addWheel(-dims.w * 0.52, z, dims.wheelR)
        addWheel(dims.w * 0.52, z, dims.wheelR)
      }
      if (type === 'bus') {
        for (let row = 0; row < 5; row++) {
          const z = -2.25 + row * 1.05
          box(g, 0.035, 0.56, 0.72, chrome, -dims.w/2 - 0.02, 1.55, z)
          box(g, 0.035, 0.56, 0.72, chrome, dims.w/2 + 0.02, 1.55, z)
        }
      }
      g.userData.vehicleType = type
    }
    scene.add(g)
    const direction = i % 2 === 0 ? 1 : -1
    const lane = direction > 0 ? -1.65 : 1.65
    // Each vehicle follows a continuous lane path: outer avenue -> roundabout -> next avenue.
    const route = {
      type: 'junction-loop',
      startAngle: (i % 8) * TAU / 8,
      turn: i % 2 === 0 ? 1 : -1,
      lane: direction > 0 ? -1.45 : 1.45,
      phase: i * 19.5,
      direction,
    }
    const speed = type === 'motorcycle' ? 10 : type === 'bus' ? 5.2 : type === 'van' ? 6 : type === 'suv' ? 7 : 8
    cars.push({ group: g, wheels, route, speed, type })
  })
  const signals = []
  for (let i = 0; i < 4; i++) {
    const x = Math.cos(i * Math.PI / 2) * 34, z = Math.sin(i * Math.PI / 2) * 34
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 5.4, 8), new THREE.MeshStandardMaterial({ color: '#29364e' }))
    pole.position.set(x, 2.7, z); scene.add(pole)
    const bulbs = ['#ff405d', '#ffd166', '#51f5a8'].map((color, j) => {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), new THREE.MeshBasicMaterial({ color, transparent: true }))
      b.position.set(x, 5.4 - j * 0.38, z + 0.22); scene.add(b); return b
    })
    signals.push({ bulbs, phase: i * 0.7 })
  }
  return { cars, signals }
}

export function updateTrafficSystem(traffic, dt, elapsed) {
  if (!traffic) return
  traffic.cars.forEach(car => {
    const route = car.route
    let x, z, heading
    {
      const outer = 150, junction = 48, lane = route.lane
      const arcRadius = junction + lane
      const arcLength = Math.PI / 4 * arcRadius
      const radialLength = outer - junction
      const cycleLength = radialLength * 2 + arcLength
      // Stagger vehicles along the route so they do not form a single convoy.
      const distance = (elapsed * car.speed + route.phase) % cycleLength
      const a0 = route.startAngle
      const a1 = a0 + route.turn * Math.PI / 4
      if (distance < radialLength) {
        // Approach the roundabout on the correct inbound lane.
        const r = outer - distance
        x = Math.cos(a0) * r - Math.sin(a0) * lane
        z = Math.sin(a0) * r + Math.cos(a0) * lane
        heading = Math.atan2(-Math.cos(a0), -Math.sin(a0))
      } else if (distance < radialLength + arcLength) {
        // Follow a curved quarter-turn around the planted central island.
        const t = (distance - radialLength) / arcLength
        const a = a0 + route.turn * (Math.PI / 4) * t
        x = Math.cos(a) * arcRadius
        z = Math.sin(a) * arcRadius
        const dx = -Math.sin(a) * route.turn
        const dz = Math.cos(a) * route.turn
        heading = Math.atan2(dx, dz)
      } else {
        // Leave the roundabout on the connected outgoing avenue.
        const r = junction + (distance - radialLength - arcLength)
        x = Math.cos(a1) * r - Math.sin(a1) * lane
        z = Math.sin(a1) * r + Math.cos(a1) * lane
        heading = Math.atan2(Math.cos(a1), Math.sin(a1))
      }
    }
    car.group.position.set(x, terrainHeight(x, z) + 0.04, z)
    car.group.rotation.y = heading
    car.wheels.forEach(w => { w.rotation.x += dt * car.speed * 1.8 })
  })
  traffic.signals.forEach(signal => {
    const phase = (elapsed + signal.phase) % 12
    signal.bulbs.forEach((b, j) => { b.material.opacity = ((phase < 5 && j === 0) || (phase >= 5 && phase < 6.2 && j === 1) || (phase >= 6.2 && j === 2)) ? 1 : 0.18 })
  })
}

function buildRoadNetwork(scene, quality = 'high') {
  // Raised road ribbons follow the existing terrain; shared materials keep draw calls low.
  const asphalt = new THREE.MeshStandardMaterial({ color: '#242b3b', roughness: 0.88, metalness: 0.12 })
  const sidewalk = new THREE.MeshStandardMaterial({ color: '#aaa7b5', roughness: 0.94 })
  const sidewalkJoint = new THREE.MeshBasicMaterial({ color: '#777487' })
  const lanePaint = new THREE.MeshBasicMaterial({ color: '#f5d995' })
  const edgePaint = new THREE.MeshBasicMaterial({ color: '#d7e8ff' })

  function ribbon(points, width, material, yOffset = 0.16) {
    const vertices = []
    const indices = []
    for (let i = 0; i < points.length; i++) {
      const p = points[i]
      const prev = points[Math.max(0, i - 1)]
      const next = points[Math.min(points.length - 1, i + 1)]
      const dx = next.x - prev.x
      const dz = next.z - prev.z
      const len = Math.hypot(dx, dz) || 1
      const nx = -dz / len
      const nz = dx / len
      for (const side of [-1, 1]) {
        const x = p.x + nx * width * 0.5 * side
        const z = p.z + nz * width * 0.5 * side
        vertices.push(x, terrainHeight(x, z) + yOffset, z)
      }
      if (i < points.length - 1) {
        const a = i * 2
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
      }
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    const mesh = new THREE.Mesh(geo, material)
    mesh.receiveShadow = true
    scene.add(mesh)
    return mesh
  }

  const roadPoints = (start, end, angle, steps = 60) => Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps
    const r = start + (end - start) * t
    return { x: Math.cos(angle) * r, z: Math.sin(angle) * r }
  })

  // Eight connected dual-carriageway avenues, each with a planted median.
  // The circular boulevard links all avenues through landscaped roundabout junctions.
  const ring = Array.from({ length: 241 }, (_, i) => {
    const a = i / 240 * TAU
    return { x: Math.cos(a) * 48, z: Math.sin(a) * 48 }
  })
  ribbon(ring, 10.8, asphalt, 0.2)
  // Continuous outer pedestrian walkway around the circular boulevard.
  const ringWalkOuter = ring.map(p => {
    const r = Math.hypot(p.x, p.z) || 1
    return { x: p.x * (55.9 / r), z: p.z * (55.9 / r) }
  })
  ribbon(ringWalkOuter, 2.35, sidewalk, 0.26)

  const medianMat = new THREE.MeshStandardMaterial({ color: '#536b4d', roughness: 0.96 })
  const curbMat = new THREE.MeshStandardMaterial({ color: '#c8c6bd', roughness: 0.9 })
  const flowerMats = ['#ff8fca', '#ffd166', '#f3efff', '#ff6b8b'].map(color => new THREE.MeshStandardMaterial({ color, roughness: 0.72 }))
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#6e4939', roughness: 1 })
  const leafMat = new THREE.MeshStandardMaterial({ color: '#4e9b68', roughness: 0.92 })
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * TAU
    const points = roadPoints(20, 154, a, 72)
    // Two independent carriageways. No asphalt slab beneath the planted median.
    const offsetPoints = (offset) => points.map(p => ({
      x: p.x - Math.sin(a) * offset,
      z: p.z + Math.cos(a) * offset,
    }))
    ribbon(offsetPoints(-2.95), 4.35, asphalt, 0.205)
    ribbon(offsetPoints(2.95), 4.35, asphalt, 0.205)
    // Raised curbs and a planted median between opposing traffic directions.
    ribbon(offsetPoints(0), 1.65, medianMat, 0.30)
    ribbon(offsetPoints(-0.91), 0.16, curbMat, 0.34)
    ribbon(offsetPoints(0.91), 0.16, curbMat, 0.34)

    // Broken lane markings run in the direction of travel on both carriageways.
    for (let d = 25; d < 150; d += 8) {
      for (const side of [-1, 1]) {
        const x = Math.cos(a) * d - Math.sin(a) * side * 2.95
        const z = Math.sin(a) * d + Math.cos(a) * side * 2.95
        const mark = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.035, 3.1), lanePaint)
        mark.position.set(x, terrainHeight(x, z) + 0.29, z)
        mark.rotation.y = -a
        scene.add(mark)
      }
    }

    // Low flowering shrubs and small ornamental trees in the median.
    for (let d = 28; d < 145; d += 13) {
      const x = Math.cos(a) * d
      const z = Math.sin(a) * d
      const baseY = terrainHeight(x, z) + 0.43
      if (d % 26 === 2) {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 1.05, 7), trunkMat)
        trunk.position.set(x, baseY + 0.52, z); scene.add(trunk)
        const crown = new THREE.Mesh(new THREE.SphereGeometry(0.72, 8, 7), leafMat)
        crown.position.set(x, baseY + 1.42, z); scene.add(crown)
      } else {
        for (let k = 0; k < 5; k++) {
          const flower = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 5), flowerMats[(k + d) % flowerMats.length])
          const aFlower = k * TAU / 5
          flower.position.set(x + Math.cos(aFlower) * 0.43, baseY + 0.2, z + Math.sin(aFlower) * 0.43)
          scene.add(flower)
        }
      }
    }

    // Raised pedestrian sidewalks on both outer sides of the divided road.
    for (const side of [-1, 1]) {
      const offset = side * 6.55
      const walk = points.map(p => ({
        x: p.x - Math.sin(a) * offset,
        z: p.z + Math.cos(a) * offset,
      }))
      ribbon(walk, 2.25, sidewalk, 0.27)
      const curb = points.map(p => ({
        x: p.x - Math.sin(a) * side * 5.28,
        z: p.z + Math.cos(a) * side * 5.28,
      }))
      ribbon(curb, 0.18, curbMat, 0.34)
      // Short paving joints make the pedestrian path read as a real sidewalk.
      for (let d = 29; d < 151; d += 4) {
        const x = Math.cos(a) * d - Math.sin(a) * side * 6.55
        const z = Math.sin(a) * d + Math.cos(a) * side * 6.55
        const joint = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.018, 0.045), sidewalkJoint)
        joint.position.set(x, terrainHeight(x, z) + 0.29, z)
        joint.rotation.y = -a
        scene.add(joint)
      }
    }
  }

  // Eight landscaped mini-roundabouts where the avenues meet the circular boulevard.
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * TAU
    const x = Math.cos(a) * 48, z = Math.sin(a) * 48
    const island = new THREE.Mesh(
      new THREE.CylinderGeometry(3.1, 3.25, 0.42, 32),
      medianMat
    )
    island.position.set(x, terrainHeight(x, z) + 0.42, z)
    scene.add(island)
    const rim = new THREE.Mesh(new THREE.TorusGeometry(3.15, 0.16, 6, 32), curbMat)
    rim.rotation.x = Math.PI / 2
    rim.position.set(x, terrainHeight(x, z) + 0.67, z)
    scene.add(rim)
    const tree = new THREE.Mesh(new THREE.SphereGeometry(1.05, 10, 8), leafMat)
    tree.position.set(x, terrainHeight(x, z) + 1.75, z)
    scene.add(tree)
    for (let k = 0; k < 10; k++) {
      const flower = new THREE.Mesh(new THREE.SphereGeometry(0.19, 6, 5), flowerMats[k % flowerMats.length])
      const fa = k * TAU / 10
      flower.position.set(x + Math.cos(fa) * 2.15, terrainHeight(x, z) + 0.82, z + Math.sin(fa) * 2.15)
      scene.add(flower)
    }
  }
  // Pedestrian crossing stripes at each roundabout approach.
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * TAU
    for (const side of [-1, 1]) {
      for (let k = 0; k < 6; k++) {
        const r = 40 + k * 0.72
        const x = Math.cos(a) * r - Math.sin(a) * side * 2.95
        const z = Math.sin(a) * r + Math.cos(a) * side * 2.95
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.035, 1.35), edgePaint)
        stripe.position.set(x, terrainHeight(x, z) + 0.31, z)
        stripe.rotation.y = -a
        scene.add(stripe)
      }
    }
  }
  // Thin lane dashes around the ring road.
  for (let i = 0; i < 72; i++) {
    const a = i / 72 * TAU
    const x = Math.cos(a) * 48
    const z = Math.sin(a) * 48
    const dash = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 2.4), lanePaint)
    dash.position.set(x, terrainHeight(x, z) + 0.28, z)
    dash.rotation.y = -a
    scene.add(dash)
  }
}

// Road exclusion test shared by vegetation and building placement.
function isRoadFootprint(x, z, margin = 0) {
  const radius = Math.hypot(x, z)
  if (Math.abs(radius - 48) < 4.25 + margin) return true
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * TAU
    const along = x * Math.cos(a) + z * Math.sin(a)
    const across = Math.abs(-x * Math.sin(a) + z * Math.cos(a))
    if (along >= 16 && along <= 158 && across < 3.6 + margin) return true
  }
  return false
}

export function buildCity(scene, colliders, quality) {
  // Real-world scale: 1 world unit = 1 metre; avenue width 7.2 m, sidewalks 1.8 m.
  const m = cityMats()
  buildTokyoSkyline(scene, quality)
  buildNeonStreetDetails(scene, quality)
  buildRoadNetwork(scene, quality)
  buildStreetFurniture(scene, quality)

  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(22, 22.6, 0.5, 48), m.stone)
  plaza.position.y = -0.28
  plaza.receiveShadow = true
  scene.add(plaza)

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(18.5, 19.6, 64),
    new THREE.MeshStandardMaterial({
      color: '#8a6bb5',
      emissive: new THREE.Color('#4a2b7a'),
      emissiveIntensity: 0.55,
      side: THREE.DoubleSide,
    })
  )
  ring.rotation.x = -Math.PI / 2
  ring.position.y = -0.01
  scene.add(ring)

  makePagoda(scene, 0, -2, 1.5, m)
  colliders.push({ x: 0, z: -2, r: 8 })

  ;[
    [22, 16, 1.0, 0.5],
    [-24, 18, 0.95, -0.6],
    [26, -16, 0.9, 2.4],
    [-26, -20, 1.05, 1.0],
    [8, 30, 0.8, 0.2],
    [-10, -32, 0.85, 0.4],
    [40, 6, 0.9, 1.6],
    [-42, 2, 0.88, -1.6],
  ].forEach(([x, z, s, ry]) => {
    // Keep house footprints and their collision radii off the road surface.
    if (isRoadFootprint(x, z, 4.2 * s)) return
    makeHouse(scene, x, z, s, ry, m)
    colliders.push({ x, z, r: 3.4 * s })
  })

  ;[[0, 34, 0], [0, -36, Math.PI], [34, 0, Math.PI / 2], [-34, 0, -Math.PI / 2]].forEach(([x, z, ry]) =>
    makeTorii(scene, x, z, ry, m)
  )

  let lights = 0
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU
    const x = Math.cos(a) * 22
    const z = Math.sin(a) * 22
    makeLantern(scene, x, z, m)
    colliders.push({ x, z, r: 0.7 })
    if (quality === 'high' && lights < 4 && i % 4 === 0) {
      const pl = new THREE.PointLight('#ffb35c', 0.85, 15)
      pl.position.set(x, 2.5, z)
      scene.add(pl)
      lights++
    }
  }

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.4
    const br = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.5, 16), m.stone)
    br.position.set(Math.cos(a) * 30, 0.1, Math.sin(a) * 30)
    br.rotation.y = -a
    br.receiveShadow = true
    scene.add(br)
  }

  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + 0.8
    const dist = 62 + i * 9
    makeFloatingIsland(scene, Math.cos(a) * dist, 16 + i * 5, Math.sin(a) * dist, 0.7 + i * 0.12)
  }

  const wfMat = new THREE.ShaderMaterial({
    transparent: true,
    uniforms: { uTime: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);} `,
    fragmentShader: `
      uniform float uTime; varying vec2 vUv;
      void main(){
        float s = sin(vUv.y*42.0 - uTime*4.0)*0.5+0.5;
        float a = smoothstep(0.0,0.25,vUv.y) * (0.3 + s*0.34);
        gl_FragColor = vec4(0.65,0.85,1.0,a);
      }
    `,
  })
  const wf = new THREE.Mesh(new THREE.PlaneGeometry(4, 22), wfMat)
  wf.position.set(62, 6, 0)
  wf.rotation.y = -Math.PI / 2
  scene.add(wf)

  return { waterfallMat: wfMat }
}

export function buildForest(scene, quality) {
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#4a2a3a', roughness: 0.9 })
  const blossomMats = ['#ff9ecf', '#ffb3e0', '#e58cff', '#ffc4e8'].map(
    (c) =>
      new THREE.MeshStandardMaterial({
        color: c,
        roughness: 0.75,
        emissive: new THREE.Color(c).multiplyScalar(0.18),
        emissiveIntensity: 1,
      })
  )

  // Add green park trees alongside the existing cherry-blossom grove.
  const greenTrunkMat = new THREE.MeshStandardMaterial({ color: '#49352c', roughness: 0.95 })
  const greenCanopyMats = [
    new THREE.MeshStandardMaterial({ color: '#276b4a', roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: '#3b8754', roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: '#1e563f', roughness: 0.92 }),
  ]
  const greenCount = quality === 'high' ? 92 : 48
  const greenTrunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.34, 3.8, 6), greenTrunkMat, greenCount)
  const greenCrowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.8, 1), greenCanopyMats[0], greenCount)
  greenCrowns.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(greenCount * 3), 3)
  const treeDummy = new THREE.Object3D()
  const treeColor = new THREE.Color()
  for (let i = 0; i < greenCount; i++) {
    let x = 0, z = 0, tries = 0
    do {
      const a = Math.random() * TAU
      const d = 56 + Math.random() * 112
      x = Math.cos(a) * d
      z = Math.sin(a) * d
      tries++
    } while (tries < 100 && isRoadFootprint(x, z, 5.2))
    const y = terrainHeight(x, z)
    const scale = 0.8 + Math.random() * 0.85
    treeDummy.position.set(x, y + 1.9 * scale, z)
    treeDummy.scale.set(scale, scale, scale)
    treeDummy.rotation.set(0, Math.random() * TAU, 0)
    treeDummy.updateMatrix()
    greenTrunks.setMatrixAt(i, treeDummy.matrix)
    treeDummy.position.set(x, y + 4.2 * scale, z)
    treeDummy.scale.set(1.35 * scale, 1.55 * scale, 1.35 * scale)
    treeDummy.updateMatrix()
    greenCrowns.setMatrixAt(i, treeDummy.matrix)
    treeColor.copy(greenCanopyMats[i % greenCanopyMats.length].color)
    greenCrowns.setColorAt(i, treeColor)
  }
  greenTrunks.instanceMatrix.needsUpdate = true
  greenCrowns.instanceMatrix.needsUpdate = true
  if (greenCrowns.instanceColor) greenCrowns.instanceColor.needsUpdate = true
  greenTrunks.castShadow = quality === 'high'
  greenCrowns.castShadow = quality === 'high'
  scene.add(greenTrunks, greenCrowns)

  const count = quality === 'high' ? 190 : 110
  const trunkInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.42, 4.2, 6), trunkMat, count)
  const bloomInst = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.9, 0), blossomMats[0], count * 3)
  bloomInst.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(count * 3 * 3), 3)

  const dummy = new THREE.Object3D()
  const col = new THREE.Color()
  let bi = 0

  for (let i = 0; i < count; i++) {
    let x = 0
    let z = 0
    let tries = 0
    do {
      const a = Math.random() * TAU
      const d = 38 + Math.random() * 130
      x = Math.cos(a) * d
      z = Math.sin(a) * d
      tries++
    } while (tries < 100 && (isRoadFootprint(x, z, 5.0) || Math.hypot(x, z) < 34))

    const y = terrainHeight(x, z)
    const sc = 0.75 + Math.random() * 0.7
    dummy.position.set(x, y + 2.1 * sc, z)
    dummy.rotation.set(0, Math.random() * TAU, 0)
    dummy.scale.setScalar(sc)
    dummy.updateMatrix()
    trunkInst.setMatrixAt(i, dummy.matrix)

    for (let k = 0; k < 3; k++) {
      dummy.position.set(
        x + (Math.random() - 0.5) * 1.9 * sc,
        y + (3.7 + Math.random() * 1.5) * sc,
        z + (Math.random() - 0.5) * 1.9 * sc
      )
      dummy.rotation.set(Math.random(), Math.random() * TAU, Math.random())
      dummy.scale.setScalar((0.66 + Math.random() * 0.42) * sc)
      dummy.updateMatrix()
      bloomInst.setMatrixAt(bi, dummy.matrix)
      col.set(blossomMats[Math.floor(Math.random() * blossomMats.length)].color)
      bloomInst.setColorAt(bi, col)
      bi++
    }
  }
  trunkInst.castShadow = quality === 'high'
  trunkInst.instanceMatrix.needsUpdate = true
  bloomInst.instanceMatrix.needsUpdate = true
  if (bloomInst.instanceColor) bloomInst.instanceColor.needsUpdate = true
  scene.add(trunkInst)
  scene.add(bloomInst)
}

export function buildPetals(scene, quality) {
  const n = quality === 'high' ? 1400 : 700
  const geo = new THREE.BufferGeometry()
  const arr = new Float32Array(n * 3)
  const data = []
  for (let i = 0; i < n; i++) {
    arr[i * 3] = (Math.random() - 0.5) * 190
    arr[i * 3 + 1] = Math.random() * 46
    arr[i * 3 + 2] = (Math.random() - 0.5) * 190
    data.push({ vy: 0.7 + Math.random() * 1.5, sway: Math.random() * TAU, swaySpd: 0.4 + Math.random() * 1.3 })
  }
  geo.setAttribute('position', new THREE.BufferAttribute(arr, 3))
  const tex = makeRadialTexture('rgba(255,190,230,1)', 'rgba(255,120,200,0)')
  const points = new THREE.Points(
    geo,
    new THREE.PointsMaterial({
      map: tex,
      color: '#ffc2e8',
      size: 0.42,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    })
  )
  scene.add(points)
  return { points, data }
}

export function buildFireflies(scene) {
  const n = 240
  const geo = new THREE.BufferGeometry()
  const arr = new Float32Array(n * 3)
  const data = []
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU
    const d = 8 + Math.random() * 80
    arr[i * 3] = Math.cos(a) * d
    arr[i * 3 + 1] = 0.6 + Math.random() * 6
    arr[i * 3 + 2] = Math.sin(a) * d
    data.push({ t: Math.random() * TAU, spd: 0.5 + Math.random() * 1.4, base: arr[i * 3 + 1] })
  }
  geo.setAttribute('position', new THREE.BufferAttribute(arr, 3))
  const tex = makeRadialTexture('rgba(255,255,210,1)', 'rgba(255,200,90,0)')
  const points = new THREE.Points(
    geo,
    new THREE.PointsMaterial({
      map: tex,
      color: '#ffe9a0',
      size: 0.62,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  )
  scene.add(points)
  return { points, data }
}
