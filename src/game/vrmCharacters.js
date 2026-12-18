import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

// VRM is glTF 2.0. Load its skinned meshes with Three.js directly, then read
// the VRM humanoid node map from the embedded extension (no paid runtime).
const loader = new GLTFLoader()

const boneMap = {
  hips: 'hips', spine: 'spine', chest: 'chest', upperchest: 'upperChest',
  neck: 'neck', head: 'head',
  leftshoulder: 'leftShoulder', leftarm: 'leftUpperArm', leftforearm: 'leftLowerArm', lefthand: 'leftHand',
  rightshoulder: 'rightShoulder', rightarm: 'rightUpperArm', rightforearm: 'rightLowerArm', righthand: 'rightHand',
  leftupleg: 'leftUpperLeg', leftleg: 'leftLowerLeg', leftfoot: 'leftFoot', lefttoes: 'leftToes',
  rightupleg: 'rightUpperLeg', rightleg: 'rightLowerLeg', rightfoot: 'rightFoot', righttoes: 'rightToes',
}

function humanoidNodeIndices(gltf) {
  const ext = gltf.parser?.json?.extensions || {}
  const vrm0 = ext.VRM?.humanoid?.humanBones
  if (Array.isArray(vrm0)) return Object.fromEntries(vrm0.map((item) => [item.bone, item.node]))
  const vrm1 = ext.VRMC_vrm?.humanoid?.humanBones
  if (vrm1 && typeof vrm1 === 'object') {
    return Object.fromEntries(Object.entries(vrm1).map(([name, value]) => [name, value.node]))
  }
  return {}
}

export async function loadVrmCharacter(parent, url, { height = 1.8 } = {}) {
  const gltf = await loader.loadAsync(url)
  const model = gltf.scene
  if (!model) throw new Error('VRM has no scene')
  const skinnedMeshes = []
  const nodeByIndex = new Map()
  model.traverse((node) => {
    if (node.isSkinnedMesh) skinnedMeshes.push(node)
    const association = gltf.parser?.associations?.get(node)
    if (association && Number.isInteger(association.nodes)) nodeByIndex.set(association.nodes, node)
  })
  if (!skinnedMeshes.length) throw new Error('VRM has no SkinnedMesh / skin weights')
  const indices = humanoidNodeIndices(gltf)
  const bones = {}
  for (const [alias, humanoidName] of Object.entries(boneMap)) {
    const nodeIndex = indices[humanoidName]
    const node = Number.isInteger(nodeIndex) ? nodeByIndex.get(nodeIndex) : null
    if (node) bones[alias] = node
  }
  // Older VRM 0.x exports may not expose the parser associations consistently.
  if (!Object.keys(bones).length) {
    const aliases = {
      hips: /hips|pelvis/i, spine: /^spine$/i, chest: /chest/i, neck: /^neck$/i, head: /^head$/i,
      leftarm: /left.*upperarm|upperarm.*left/i, rightarm: /right.*upperarm|upperarm.*right/i,
      leftforearm: /left.*lowerarm|left.*forearm/i, rightforearm: /right.*lowerarm|right.*forearm/i,
      leftupleg: /left.*upperleg|upperleg.*left/i, rightupleg: /right.*upperleg|upperleg.*right/i,
      leftleg: /left.*lowerleg|left.*leg/i, rightleg: /right.*lowerleg|right.*leg/i,
    }
    model.traverse((node) => {
      if (!node.isBone) return
      for (const [alias, pattern] of Object.entries(aliases)) if (!bones[alias] && pattern.test(node.name)) bones[alias] = node
    })
  }
  if (!bones.head || !bones.hips || !bones.leftarm || !bones.rightarm || !bones.leftupleg || !bones.rightupleg) {
    throw new Error('VRM humanoid map is incomplete; expected head, hips, arms and legs')
  }
  model.updateMatrixWorld(true)
  const bounds = new THREE.Box3().setFromObject(model)
  const size = new THREE.Vector3()
  const center = new THREE.Vector3()
  bounds.getSize(size)
  bounds.getCenter(center)
  if (!Number.isFinite(size.y) || size.y <= 0.01) throw new Error('VRM has invalid dimensions')
  const scale = height / size.y
  model.scale.setScalar(scale)
  model.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale)
  model.traverse((node) => {
    if (!node.isMesh) return
    node.castShadow = true
    node.receiveShadow = true
    node.frustumCulled = false
  })
  // VRM 0.x faces +Z after this correction; VRM 1.0 is already glTF-oriented.
  if (gltf.parser?.json?.extensions?.VRM) model.rotation.y = Math.PI
  parent.add(model)
  return { model, bones, skinnedMeshes, mixer: null, vrm: null }
}

export function updateVrmCharacter() {
  // VRM spring-bone physics needs the full VRM runtime; static humanoid skinning remains active.
}
