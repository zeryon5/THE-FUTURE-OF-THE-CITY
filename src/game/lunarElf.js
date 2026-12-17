// Custom free procedural fantasy heroine inspired by the user's reference images.
// Built from Three.js primitives: no paid model, API, or external asset required.
import * as THREE from 'three'

const material = (color, roughness = 0.58, metalness = 0.12, emissive = 0x000000) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, emissive, emissiveIntensity: 0.45 })

export function buildLunarElfCharacter(isRemote = false) {
  const root = new THREE.Group()
  const parts = {}
  const skin = material('#f7dfe0', 0.82)
  const pearl = material('#f1eaff', 0.5, 0.18)
  const lavender = material('#9a70d7', 0.52, 0.2)
  const deepPurple = material('#39204f', 0.5, 0.35)
  const gold = material('#e8c778', 0.3, 0.78)
  const silverHair = material('#d9d1f4', 0.42, 0.16)
  const hairShade = material('#9b8bc9', 0.48, 0.18)
  const gem = new THREE.MeshStandardMaterial({ color: '#c9a9ff', roughness: 0.18, metalness: 0.45, emissive: '#8e4dff', emissiveIntensity: 0.8 })
  const add = (parent, geometry, mat, position, scale, rotation) => {
    const mesh = new THREE.Mesh(geometry, mat)
    if (position) mesh.position.set(...position)
    if (scale) mesh.scale.set(...scale)
    if (rotation) mesh.rotation.set(...rotation)
    mesh.castShadow = !isRemote
    mesh.receiveShadow = true
    mesh.frustumCulled = false
    parent.add(mesh)
    return mesh
  }

  // Legs and heeled boots.
  ;[-1, 1].forEach((side) => {
    const leg = new THREE.Group()
    leg.position.set(side * 0.105, 0.82, 0)
    add(leg, new THREE.CapsuleGeometry(0.075, 0.48, 5, 10), skin, [0, -0.25, 0], [0.9, 1, 0.92])
    add(leg, new THREE.CylinderGeometry(0.075, 0.09, 0.25, 12), pearl, [0, -0.62, 0.015])
    add(leg, new THREE.SphereGeometry(0.09, 12, 10), pearl, [0, -0.75, 0.075], [1, 0.45, 1.45])
    add(leg, new THREE.TorusGeometry(0.078, 0.012, 6, 16), gold, [0, -0.53, 0], [1, 1, 1], [Math.PI / 2, 0, 0])
    root.add(leg)
    parts[side < 0 ? 'legL' : 'legR'] = leg
  })

  // Fitted bodice, waist corset and jewel.
  add(root, new THREE.CapsuleGeometry(0.16, 0.28, 5, 14), pearl, [0, 1.19, 0], [1, 1, 0.78])
  add(root, new THREE.CylinderGeometry(0.105, 0.18, 0.23, 14), deepPurple, [0, 1.12, 0.005])
  add(root, new THREE.TorusGeometry(0.17, 0.018, 8, 24), gold, [0, 1.02, 0], [1, 1, 1], [Math.PI / 2, 0, 0])
  add(root, new THREE.OctahedronGeometry(0.055), gem, [0, 1.37, 0.14], [0.8, 1.25, 0.55])
  add(root, new THREE.SphereGeometry(0.105, 16, 12), pearl, [-0.075, 1.39, 0.09], [1, 0.68, 0.65])
  add(root, new THREE.SphereGeometry(0.105, 16, 12), pearl, [0.075, 1.39, 0.09], [1, 0.68, 0.65])

  // Layered pointed skirt panels and long translucent-looking tails.
  add(root, new THREE.CylinderGeometry(0.17, 0.42, 0.48, 12, 1, true), lavender, [0, 0.84, 0], [1, 1, 0.82])
  add(root, new THREE.CylinderGeometry(0.18, 0.34, 0.42, 12, 1, true), pearl, [0, 0.88, 0.035], [1, 1, 0.84])
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    const panel = add(root, new THREE.ConeGeometry(0.22, 0.72, 4, 1), i % 2 ? lavender : pearl,
      [Math.sin(a) * 0.25, 0.55, Math.cos(a) * 0.19], [0.72, 1, 0.18], [0, a, Math.PI + 0.12])
    panel.material.side = THREE.DoubleSide
  }
  ;[-1, 1].forEach((side) => {
    const cape = add(root, new THREE.ConeGeometry(0.27, 1.12, 5, 1), lavender,
      [side * 0.23, 0.58, -0.16], [0.75, 1, 0.12], [side * -0.12, side * 0.1, Math.PI + side * 0.08])
    cape.material.side = THREE.DoubleSide
    parts[side < 0 ? 'capeL' : 'capeR'] = cape
    add(root, new THREE.ConeGeometry(0.19, 0.92, 5, 1), pearl,
      [side * 0.31, 0.49, -0.2], [0.65, 1, 0.1], [side * -0.1, side * 0.12, Math.PI])
    add(root, new THREE.TorusGeometry(0.075, 0.012, 6, 16), gold, [side * 0.17, 1.02, 0.01], [1, 1, 1], [Math.PI / 2, 0, 0])
  })

  // Arms with decorative sleeves and wrist cuffs.
  ;[-1, 1].forEach((side) => {
    const arm = new THREE.Group()
    arm.position.set(side * 0.22, 1.31, 0)
    add(arm, new THREE.CapsuleGeometry(0.055, 0.33, 4, 9), skin, [side * 0.015, -0.21, 0])
    add(arm, new THREE.ConeGeometry(0.105, 0.34, 8), pearl, [side * 0.025, -0.16, -0.015], [1, 1, 0.8], [0, 0, side * -0.12])
    add(arm, new THREE.TorusGeometry(0.065, 0.014, 6, 14), gold, [0, -0.38, 0], [1, 1, 1], [Math.PI / 2, 0, 0])
    root.add(arm)
    parts[side < 0 ? 'armL' : 'armR'] = arm
  })

  // Neck, delicate face, large eyes and pointed elf ears.
  const head = new THREE.Group()
  head.position.y = 1.52
  add(head, new THREE.CylinderGeometry(0.05, 0.055, 0.12, 10), skin, [0, 0, 0])
  add(head, new THREE.SphereGeometry(0.17, 24, 20), skin, [0, 0.16, 0], [0.9, 1.12, 0.88])
  const eyeWhite = material('#fff8ff', 0.22)
  const iris = new THREE.MeshStandardMaterial({ color: '#8f65d8', emissive: '#6433b4', emissiveIntensity: 0.35, roughness: 0.2 })
  ;[-1, 1].forEach((side) => {
    add(head, new THREE.SphereGeometry(0.035, 12, 12), eyeWhite, [side * 0.064, 0.17, 0.145], [1, 1.3, 0.45])
    add(head, new THREE.SphereGeometry(0.022, 12, 12), iris, [side * 0.064, 0.17, 0.163], [1, 1.25, 0.5])
    add(head, new THREE.SphereGeometry(0.009, 8, 8), eyeWhite, [side * 0.07, 0.185, 0.173])
    const ear = add(head, new THREE.ConeGeometry(0.055, 0.28, 5), skin, [side * 0.19, 0.2, -0.005], [0.65, 1, 0.38], [0, 0, side * -Math.PI / 2])
    ear.rotation.z = side * -Math.PI / 2
  })
  add(head, new THREE.SphereGeometry(0.012, 8, 8), material('#bd718e'), [0, 0.075, 0.151], [1.2, 0.5, 0.5])

  // Silver-lavender hair cap, long rear locks and front fringe.
  add(head, new THREE.SphereGeometry(0.19, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.62), silverHair, [0, 0.19, -0.005])
  add(head, new THREE.SphereGeometry(0.16, 18, 14), silverHair, [0, 0.25, -0.035], [1, 0.45, 1])
  ;[-1, 1].forEach((side) => {
    const longLock = add(head, new THREE.CapsuleGeometry(0.052, 0.62, 5, 9), silverHair, [side * 0.13, -0.22, -0.11], [1, 1.18, 0.9], [0.12, 0, side * -0.12])
    parts[side < 0 ? 'tailL' : 'tailR'] = longLock
    add(head, new THREE.CapsuleGeometry(0.036, 0.54, 5, 9), hairShade, [side * 0.18, -0.34, -0.13], [1, 1.1, 0.8], [0.1, 0, side * -0.16])
    add(head, new THREE.ConeGeometry(0.07, 0.32, 7), silverHair, [side * 0.07, 0.19, 0.13], [0.8, 1, 0.42], [0, 0, side * -0.15])
  })
  add(head, new THREE.ConeGeometry(0.105, 0.31, 7), silverHair, [0, 0.16, 0.14], [0.75, 1, 0.45], [0, 0, Math.PI])
  // Lavender flower hair ornaments and gold circlet.
  add(head, new THREE.TorusGeometry(0.13, 0.012, 6, 24), gold, [0, 0.32, 0.005], [1, 0.75, 1], [0.25, 0, 0])
  const flower = new THREE.Group()
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2
    add(flower, new THREE.SphereGeometry(0.035, 10, 8), lavender, [Math.cos(a) * 0.055, Math.sin(a) * 0.055, 0])
  }
  add(flower, new THREE.SphereGeometry(0.025, 10, 8), gem, [0, 0, 0.018])
  flower.position.set(0.15, 0.28, 0.04)
  head.add(flower)
  root.add(head)
  parts.head = head

  // Small floating crystal and ground aura; keep combat hooks compatible.
  const weapon = new THREE.Group()
  add(weapon, new THREE.CylinderGeometry(0.012, 0.018, 0.72, 8), gold, [0, 0.24, 0])
  add(weapon, new THREE.OctahedronGeometry(0.09), gem, [0, 0.66, 0])
  weapon.position.set(0.31, 0.82, 0.04)
  root.add(weapon)
  parts.weapon = weapon
  const aura = add(root, new THREE.RingGeometry(0.36, 0.5, 32), gem, [0, 0.025, 0], null, [-Math.PI / 2, 0, 0])
  aura.material = new THREE.MeshBasicMaterial({ color: '#bd8cff', transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })
  parts.aura = aura

  root.traverse((node) => { if (node.isMesh) node.frustumCulled = false })
  return { group: root, parts }
}
