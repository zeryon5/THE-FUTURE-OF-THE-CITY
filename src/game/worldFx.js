// Animated Tokyo-style scenery: waving banners, rising lanterns, neon signs and a spawn magic circle.
import * as THREE from 'three'

const BANNER_SPOTS = [[-11, 8], [11, 8], [-13, 20], [13, 20], [-8, 28], [8, 28]]
const NEON_SPOTS = [[-20, 2], [20, 2], [-24, 34], [24, 34], [0, -8], [0, 42]]
const NEON_PAL = ['#ff2a4d', '#3da8ff', '#ff6fd8', '#ffd84d']
const BANNER_COLORS = ['#ff6fd8', '#6ee7ff', '#c77dff']

export function buildWorldFx(scene, terrainHeight) {
  const root = new THREE.Group()
  scene.add(root)
  const banners = BANNER_SPOTS.map(([x, z], i) => {
    const y = terrainHeight(x, z)
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 5.2, 8), new THREE.MeshStandardMaterial({ color: '#2b1240', roughness: 0.6 }))
    pole.position.set(x, y + 2.6, z)
    const geo = new THREE.PlaneGeometry(1.7, 2.6, 8, 10)
    const color = BANNER_COLORS[i % 3]
    const cloth = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, emissive: new THREE.Color(color), emissiveIntensity: 0.35, side: THREE.DoubleSide, roughness: 0.6 }))
    cloth.position.set(x + 0.95, y + 3.6, z)
    cloth.rotation.y = (i % 2 ? 1 : -1) * 0.2
    root.add(pole, cloth)
    return { geo, base: geo.attributes.position.array.slice(), phase: i * 1.3 }
  })
  const N = 36
  const lantern = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.3, 0.5, 8), new THREE.MeshStandardMaterial({ color: '#ffb36b', emissive: new THREE.Color('#ff8a3d'), emissiveIntensity: 1.4, roughness: 0.5 }), N)
  const seeds = Array.from({ length: N }, () => ({ x: (Math.random() - 0.5) * 120, z: (Math.random() - 0.5) * 120, y: Math.random() * 55, s: 1.5 + Math.random() * 1.8, p: Math.random() * 6.28 }))
  root.add(lantern)
  const ringMat = (c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
  const ringA = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.35, 48), ringMat('#6ee7ff'))
  const ringB = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.6, 6), ringMat('#ff6fd8'))
  ;[ringA, ringB].forEach((r) => { r.rotation.x = -Math.PI / 2; r.position.set(0, terrainHeight(0, 16) + 0.06, 16); root.add(r) })
  const neon = NEON_SPOTS.map(([x, z], i) => {
    const g = new THREE.Group()
    g.position.set(x, terrainHeight(x, z), z)
    g.rotation.y = Math.atan2(-x, 16 - z)
    const post = new THREE.Mesh(new THREE.BoxGeometry(2.6, 9, 0.4), new THREE.MeshStandardMaterial({ color: '#1a1030', roughness: 0.6 }))
    post.position.y = 4.5
    g.add(post)
    const segs = [0, 1, 2, 3].map((j) => {
      const m = new THREE.MeshBasicMaterial({ color: NEON_PAL[j] })
      const p = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.9), m)
      p.position.set(0, 1.3 + j * 2.1, 0.22)
      g.add(p)
      return m
    })
    root.add(g)
    return { segs, ph: i * 0.9 }
  })
  const c1 = new THREE.Color(), c2 = new THREE.Color()
  const islands = scene.children.filter((o) => o.userData?.floatIsland)
  const dummy = new THREE.Object3D()
  return {
    update(dt, t) {
      banners.forEach((b) => {
        const pos = b.geo.attributes.position
        for (let v = 0; v < pos.count; v++) {
          const ox = b.base[v * 3] + 0.85
          const wave = Math.sin(ox * 3.2 - t * 3.4 + b.phase) * 0.22 * (ox / 1.7)
          pos.array[v * 3 + 2] = b.base[v * 3 + 2] + wave
          pos.array[v * 3 + 1] = b.base[v * 3 + 1] - Math.abs(wave) * 0.12
        }
        pos.needsUpdate = true
        b.geo.computeVertexNormals()
      })
      seeds.forEach((s, i) => {
        s.y += s.s * dt
        if (s.y > 60) s.y = 0
        dummy.position.set(s.x + Math.sin(t * 0.4 + s.p) * 2.5, s.y + 6, s.z + Math.cos(t * 0.3 + s.p) * 2.5)
        dummy.rotation.y = t * 0.5 + s.p
        dummy.scale.setScalar(0.8 + Math.sin(t * 5 + s.p) * 0.06)
        dummy.updateMatrix()
        lantern.setMatrixAt(i, dummy.matrix)
      })
      lantern.instanceMatrix.needsUpdate = true
      islands.forEach((g, i) => {
        g.position.y = g.userData.baseY + Math.sin(t * 0.6 + i * 1.7) * 0.7
        g.rotation.y = t * 0.05 + i
      })
      neon.forEach((n) => n.segs.forEach((m, j) => {
        const f = (t * 0.6 + n.ph + j * 0.35) % NEON_PAL.length
        const k = Math.floor(f)
        c1.set(NEON_PAL[k]); c2.set(NEON_PAL[(k + 1) % NEON_PAL.length])
        m.color.copy(c1).lerp(c2, f - k).multiplyScalar(0.8 + 0.2 * Math.sin(t * 9 + j * 1.7 + n.ph))
      }))
      ringA.rotation.z = t * 0.5
      ringB.rotation.z = -t * 0.8
      ringA.material.opacity = 0.45 + Math.sin(t * 2) * 0.2
    },
  }
}
