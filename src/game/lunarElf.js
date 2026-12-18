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

  // Articulated leg rig: hip -> knee -> ankle. Visible geometry follows the joints.
  const rigBones = []
  ;[-1, 1].forEach((side) => {
    const hip = new THREE.Bone()
    hip.name = side < 0 ? 'Hip_L' : 'Hip_R'
    hip.position.set(side * 0.105, 0.82, 0)
    const knee = new THREE.Bone()
    knee.name = side < 0 ? 'Knee_L' : 'Knee_R'
    knee.position.set(0, -0.5, 0)
    const ankle = new THREE.Bone()
    ankle.name = side < 0 ? 'Ankle_L' : 'Ankle_R'
    ankle.position.set(0, -0.22, 0)
    const foot = new THREE.Bone()
    foot.name = side < 0 ? 'Foot_L' : 'Foot_R'
    foot.position.set(0, -0.06, 0.08)
    const toe = new THREE.Bone()
    toe.name = side < 0 ? 'Toe_L' : 'Toe_R'
    toe.position.set(0, 0, 0.16)
    hip.add(knee); knee.add(ankle); ankle.add(foot); foot.add(toe); root.add(hip)
    rigBones.push(hip, knee, ankle, foot, toe)
    add(hip, new THREE.CapsuleGeometry(0.075, 0.48, 5, 10), skin, [0, -0.25, 0], [0.9, 1, 0.92])
    add(knee, new THREE.SphereGeometry(0.071, 12, 10), skin, [0, 0, 0], [1, 0.9, 0.85])
    add(knee, new THREE.CylinderGeometry(0.075, 0.09, 0.25, 12), pearl, [0, -0.12, 0.015])
    add(ankle, new THREE.SphereGeometry(0.09, 12, 10), pearl, [0, -0.03, 0.075], [1, 0.45, 1.45])
    add(foot, new THREE.BoxGeometry(0.13, 0.075, 0.25), lavender, [0, -0.015, 0.08])
    add(toe, new THREE.SphereGeometry(0.055, 10, 8), pearl, [0, -0.01, 0.045], [1, 0.7, 1.3])
    add(knee, new THREE.TorusGeometry(0.078, 0.012, 6, 16), gold, [0, -0.04, 0], [1, 1, 1], [Math.PI / 2, 0, 0])
    parts[side < 0 ? 'legL' : 'legR'] = hip
    parts[side < 0 ? 'kneeL' : 'kneeR'] = knee
    parts[side < 0 ? 'ankleL' : 'ankleR'] = ankle
    parts[side < 0 ? 'footL' : 'footR'] = foot
    parts[side < 0 ? 'toeL' : 'toeR'] = toe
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

  // Articulated arm rig: shoulder -> elbow -> wrist with visible joint caps.
  ;[-1, 1].forEach((side) => {
    const shoulder = new THREE.Bone()
    shoulder.name = side < 0 ? 'Shoulder_L' : 'Shoulder_R'
    shoulder.position.set(side * 0.22, 1.31, 0)
    const elbow = new THREE.Bone()
    elbow.name = side < 0 ? 'Elbow_L' : 'Elbow_R'
    elbow.position.set(side * 0.01, -0.39, 0)
    const wrist = new THREE.Bone()
    wrist.name = side < 0 ? 'Wrist_L' : 'Wrist_R'
    wrist.position.set(side * 0.01, -0.32, 0)
    const hand = new THREE.Bone()
    hand.name = side < 0 ? 'Hand_L' : 'Hand_R'
    hand.position.set(0, -0.055, 0.015)
    shoulder.add(elbow); elbow.add(wrist); wrist.add(hand); root.add(shoulder)
    rigBones.push(shoulder, elbow, wrist, hand)
    add(shoulder, new THREE.CapsuleGeometry(0.055, 0.33, 4, 9), skin, [0, -0.19, 0])
    add(elbow, new THREE.SphereGeometry(0.052, 12, 10), skin, [0, 0, 0])
    add(elbow, new THREE.CapsuleGeometry(0.047, 0.27, 4, 9), skin, [0, -0.14, 0])
    add(elbow, new THREE.ConeGeometry(0.105, 0.34, 8), pearl, [side * 0.025, -0.13, -0.015], [1, 1, 0.8], [0, 0, side * -0.12])
    add(wrist, new THREE.TorusGeometry(0.052, 0.012, 6, 14), gold, [0, 0, 0], [1, 1, 1], [Math.PI / 2, 0, 0])
    add(hand, new THREE.SphereGeometry(0.052, 12, 10), skin, [0, -0.035, 0.005], [0.82, 1.18, 0.62])
    const fingerNames = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky']
    fingerNames.forEach((fingerName, fingerIndex) => {
      const spread = (fingerIndex - 2) * 0.022
      const base = new THREE.Bone()
      base.name = fingerName + '1_' + (side < 0 ? 'L' : 'R')
      base.position.set(fingerIndex === 0 ? side * -0.045 : spread, -0.075, 0.006)
      const mid = new THREE.Bone()
      mid.name = fingerName + '2_' + (side < 0 ? 'L' : 'R')
      mid.position.set(0, -0.045, 0)
      const tip = new THREE.Bone()
      tip.name = fingerName + '3_' + (side < 0 ? 'L' : 'R')
      tip.position.set(0, -0.035, 0)
      hand.add(base); base.add(mid); mid.add(tip)
      rigBones.push(base, mid, tip)
      add(base, new THREE.CapsuleGeometry(0.012, 0.035, 3, 6), skin, [0, -0.022, 0])
      add(mid, new THREE.CapsuleGeometry(0.010, 0.027, 3, 6), skin, [0, -0.016, 0])
      add(tip, new THREE.SphereGeometry(0.009, 7, 6), skin, [0, -0.012, 0])
    })
    parts[side < 0 ? 'armL' : 'armR'] = shoulder
    parts[side < 0 ? 'elbowL' : 'elbowR'] = elbow
    parts[side < 0 ? 'wristL' : 'wristR'] = wrist
    parts[side < 0 ? 'handL' : 'handR'] = hand
  })

  // Neck, delicate face, large eyes and pointed elf ears.
  const head = new THREE.Group()
  head.userData.rigBone = 'Head'
  head.position.y = 1.52
  add(head, new THREE.CylinderGeometry(0.05, 0.055, 0.12, 10), skin, [0, 0, 0])
  add(head, new THREE.SphereGeometry(0.17, 24, 20), skin, [0, 0.16, 0], [0.9, 1.12, 0.88])
  const eyeWhite = material('#fff8ff', 0.22)
  const iris = new THREE.MeshStandardMaterial({ color: '#9270e8', emissive: '#7040c8', emissiveIntensity: 0.42, roughness: 0.18 })
  const lash = material('#57436f', 0.48)
  ;[-1, 1].forEach((side) => {
    // Larger anime eyes with layered iris, pupil, catchlights and upper lashes.
    add(head, new THREE.SphereGeometry(0.041, 16, 14), eyeWhite, [side * 0.064, 0.17, 0.145], [1.08, 1.32, 0.48])
    add(head, new THREE.SphereGeometry(0.029, 14, 12), iris, [side * 0.064, 0.166, 0.164], [1, 1.22, 0.52])
    add(head, new THREE.SphereGeometry(0.014, 12, 10), lash, [side * 0.064, 0.166, 0.177], [0.8, 1.1, 0.45])
    add(head, new THREE.SphereGeometry(0.012, 10, 8), eyeWhite, [side * 0.074, 0.184, 0.183])
    add(head, new THREE.SphereGeometry(0.005, 8, 8), eyeWhite, [side * 0.052, 0.15, 0.183])
    const brow = add(head, new THREE.CapsuleGeometry(0.008, 0.055, 3, 6), hairShade, [side * 0.066, 0.226, 0.15])
    brow.rotation.z = side * -0.12
    const upperLash = add(head, new THREE.CapsuleGeometry(0.006, 0.06, 3, 6), lash, [side * 0.066, 0.211, 0.17])
    upperLash.rotation.z = side * 0.16
    const ear = add(head, new THREE.ConeGeometry(0.055, 0.28, 5), skin, [side * 0.19, 0.2, -0.005], [0.65, 1, 0.38], [0, 0, side * -Math.PI / 2])
    ear.rotation.z = side * -Math.PI / 2
    add(head, new THREE.TorusGeometry(0.035, 0.008, 6, 14), gold, [side * 0.205, 0.13, 0.025], [1, 1, 1], [Math.PI / 2, 0, 0])
    add(head, new THREE.OctahedronGeometry(0.025), gem, [side * 0.205, 0.075, 0.035], [0.7, 1.2, 0.7])
  })
  add(head, new THREE.SphereGeometry(0.012, 8, 8), material('#bd718e'), [0, 0.075, 0.151], [1.2, 0.5, 0.5])
  // Fine necklace and a small moon pendant.
  add(head, new THREE.TorusGeometry(0.105, 0.008, 5, 24), gold, [0, -0.055, 0.035], [1, 0.6, 0.8], [0.2, 0, 0])
  add(head, new THREE.OctahedronGeometry(0.032), gem, [0, -0.14, 0.07], [0.7, 1.25, 0.65])

  // Silver-lavender hair cap, long rear locks and front fringe.
  add(head, new THREE.SphereGeometry(0.19, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.62), silverHair, [0, 0.19, -0.005])
  add(head, new THREE.SphereGeometry(0.16, 18, 14), silverHair, [0, 0.25, -0.035], [1, 0.45, 1])
  ;[-1, 1].forEach((side) => {
    const longLock = add(head, new THREE.CapsuleGeometry(0.052, 0.78, 6, 10), silverHair, [side * 0.13, -0.31, -0.11], [1, 1.22, 0.9], [0.12, 0, side * -0.12])
    parts[side < 0 ? 'tailL' : 'tailR'] = longLock
    add(head, new THREE.CapsuleGeometry(0.036, 0.68, 5, 9), hairShade, [side * 0.18, -0.43, -0.13], [1, 1.1, 0.8], [0.1, 0, side * -0.16])
    // Separate tapered fringe strands frame the cheeks.
    add(head, new THREE.ConeGeometry(0.045, 0.34, 7), silverHair, [side * 0.105, 0.055, 0.14], [0.75, 1, 0.55], [0, 0, side * -0.18])
    add(head, new THREE.ConeGeometry(0.07, 0.32, 7), silverHair, [side * 0.07, 0.19, 0.13], [0.8, 1, 0.42], [0, 0, side * -0.15])
  })
  add(head, new THREE.ConeGeometry(0.105, 0.31, 7), silverHair, [0, 0.16, 0.14], [0.75, 1, 0.45], [0, 0, Math.PI])
  add(head, new THREE.ConeGeometry(0.055, 0.25, 7), hairShade, [0.025, 0.105, 0.155], [0.8, 1, 0.42], [0, 0, 0.18])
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

  // Spine and neck joints complete the named humanoid rig for future animation clips.
  const pelvis = new THREE.Bone(); pelvis.name = 'Pelvis'; pelvis.position.set(0, 0.98, 0)
  const spine = new THREE.Bone(); spine.name = 'Spine'; spine.position.set(0, 0.2, 0)
  const chest = new THREE.Bone(); chest.name = 'Chest'; chest.position.set(0, 0.22, 0)
  const neck = new THREE.Bone(); neck.name = 'Neck'; neck.position.set(0, 0.18, 0)
  const headBone = new THREE.Bone(); headBone.name = 'Head'; headBone.position.set(0, 0.12, 0)
  pelvis.add(spine); spine.add(chest); chest.add(neck); neck.add(headBone); root.add(pelvis)
  // Connect the limb chains to the torso instead of leaving disconnected bone islands.
  ;[-1, 1].forEach((side) => {
    const hip = side < 0 ? parts.legL : parts.legR
    root.remove(hip)
    hip.position.set(side * 0.105, -0.16, 0)
    pelvis.add(hip)
    const shoulder = side < 0 ? parts.armL : parts.armR
    root.remove(shoulder)
    shoulder.position.set(side * 0.22, -0.09, 0)
    chest.add(shoulder)
  })
  // Keep the detailed head geometry aligned while attaching it to the neck/head chain.
  root.remove(head)
  head.position.y = -0.18
  headBone.add(head)
  rigBones.push(pelvis, spine, chest, neck, headBone)
  parts.pelvis = pelvis; parts.spine = spine; parts.chest = chest; parts.neck = neck; parts.headBone = headBone
  root.updateMatrixWorld(true)
  const skeleton = new THREE.Skeleton(rigBones)
  skeleton.calculateInverses()

  // Convert the existing procedural pieces into real Three.js SkinnedMeshes.
  // Vertices blend between their two nearest humanoid joints; original meshes are hidden.
  const sourceMeshes = []
  root.traverse((node) => {
    if (node.isMesh && node !== parts.aura) sourceMeshes.push(node)
  })
  const inverseRoot = new THREE.Matrix4().copy(root.matrixWorld).invert()
  const bonePositions = rigBones.map((bone) => {
    const p = new THREE.Vector3()
    bone.getWorldPosition(p)
    return root.worldToLocal(p)
  })
  sourceMeshes.forEach((source) => {
    const geometry = source.geometry.clone()
    const toRoot = new THREE.Matrix4().multiplyMatrices(inverseRoot, source.matrixWorld)
    geometry.applyMatrix4(toRoot)
    const position = geometry.getAttribute('position')
    const skinIndices = []
    const skinWeights = []
    const point = new THREE.Vector3()
    // Use the source hierarchy to keep limb, head and torso weights in their own regions.
    let sourceRig = source.parent
    while (sourceRig && !sourceRig.isBone && !sourceRig.userData?.rigBone) sourceRig = sourceRig.parent
    const regionName = sourceRig?.isBone ? sourceRig.name : sourceRig?.userData?.rigBone
    let allowedNames
    if (regionName?.startsWith('Hip_')) allowedNames = [regionName, regionName.replace('Hip_', 'Knee_'), regionName.replace('Hip_', 'Ankle_')]
    else if (regionName?.startsWith('Knee_')) allowedNames = [regionName.replace('Knee_', 'Hip_'), regionName, regionName.replace('Knee_', 'Ankle_')]
    else if (regionName?.startsWith('Ankle_')) allowedNames = [regionName.replace('Ankle_', 'Knee_'), regionName, regionName.replace('Ankle_', 'Foot_')]
    else if (regionName?.startsWith('Foot_')) allowedNames = [regionName.replace('Foot_', 'Ankle_'), regionName, regionName.replace('Foot_', 'Toe_')]
    else if (regionName?.startsWith('Toe_')) allowedNames = [regionName.replace('Toe_', 'Foot_'), regionName, regionName.replace('Toe_', 'Ankle_')]
    else if (regionName?.startsWith('Shoulder_')) allowedNames = [regionName, regionName.replace('Shoulder_', 'Elbow_'), regionName.replace('Shoulder_', 'Wrist_')]
    else if (regionName?.startsWith('Elbow_')) allowedNames = [regionName.replace('Elbow_', 'Shoulder_'), regionName, regionName.replace('Elbow_', 'Wrist_')]
    else if (regionName?.startsWith('Wrist_')) allowedNames = [regionName.replace('Wrist_', 'Elbow_'), regionName, regionName.replace('Wrist_', 'Shoulder_'), regionName.replace('Wrist_', 'Hand_')]
    else if (regionName?.startsWith('Hand_')) allowedNames = [regionName.replace('Hand_', 'Wrist_'), regionName, ...['Thumb','Index','Middle','Ring','Pinky'].flatMap(n => [n+'1_'+regionName.slice(-1), n+'2_'+regionName.slice(-1), n+'3_'+regionName.slice(-1)])]
    else if (/^(Thumb|Index|Middle|Ring|Pinky)[123]_[LR]$/.test(regionName || '')) {
      const side = regionName.slice(-1)
      const family = regionName.replace(/[123]_[LR]$/, '')
      allowedNames = [family+'1_'+side, family+'2_'+side, family+'3_'+side, 'Hand_'+side]
    }
    else if (regionName === 'Head') allowedNames = ['Neck', 'Head']
    else allowedNames = ['Pelvis', 'Spine', 'Chest']
    const candidates = rigBones.map((bone, index) => ({ bone, index })).filter(({ bone }) => allowedNames.includes(bone.name))
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i)
      let first = candidates[0].index, second = candidates[0].index, d1 = Infinity, d2 = Infinity
      for (const candidate of candidates) {
        const d = point.distanceToSquared(bonePositions[candidate.index])
        if (d < d1) { d2 = d1; second = first; d1 = d; first = candidate.index }
        else if (d < d2) { d2 = d; second = candidate.index }
      }
      const inv1 = 1 / (d1 + 0.0001)
      const inv2 = 1 / (d2 + 0.0001)
      const total = inv1 + inv2
      skinIndices.push(first, second, 0, 0)
      skinWeights.push(inv1 / total, inv2 / total, 0, 0)
    }
    geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4))
    geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4))
    const skinned = new THREE.SkinnedMesh(geometry, source.material)
    skinned.name = source.name || 'LunarElf_SkinnedPart'
    skinned.castShadow = source.castShadow
    skinned.receiveShadow = source.receiveShadow
    skinned.frustumCulled = false
    root.add(skinned)
    skinned.bind(skeleton)
    source.visible = false
    parts.skinnedMeshes = (parts.skinnedMeshes || []).concat(skinned)
  })
  parts.skeleton = skeleton
  root.userData.rig = { type: 'humanoid-skinned', bones: rigBones.map((bone) => bone.name), skeleton, skinnedMeshCount: parts.skinnedMeshes.length }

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
