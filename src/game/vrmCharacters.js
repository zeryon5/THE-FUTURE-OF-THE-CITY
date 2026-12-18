import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm'

// Loads a real VRM humanoid. No procedural geometry is used as the successful model.
const loader = new GLTFLoader()
loader.register((parser) => new VRMLoaderPlugin(parser))

const boneMap = {
  hips: 'hips', spine: 'spine', chest: 'chest', upperchest: 'upperChest',
  neck: 'neck', head: 'head',
  leftshoulder: 'leftShoulder', leftarm: 'leftUpperArm', leftforearm: 'leftLowerArm', lefthand: 'leftHand',
  rightshoulder: 'rightShoulder', rightarm: 'rightUpperArm', rightforearm: 'rightLowerArm', righthand: 'rightHand',
  leftupleg: 'leftUpperLeg', leftleg: 'leftLowerLeg', leftfoot: 'leftFoot', lefttoes: 'leftToes',
  rightupleg: 'rightUpperLeg', rightleg: 'rightLowerLeg', rightfoot: 'rightFoot', righttoes: 'rightToes',
}

export async function loadVrmCharacter(parent, url, { height = 1.8 } = {}) {
  const gltf = await loader.loadAsync(url)
  const vrm = gltf.userData.vrm
  if (!vrm?.scene || !vrm.humanoid) throw new Error('VRM file has no humanoid skeleton')
  VRMUtils.rotateVRM0(vrm)
  const model = vrm.scene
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
  parent.add(model)
  const bones = {}
  for (const [alias, humanoidName] of Object.entries(boneMap)) {
    const node = vrm.humanoid.getNormalizedBoneNode(humanoidName)
    if (node) bones[alias] = node
  }
  const skinnedMeshes = []
  model.traverse((node) => { if (node.isSkinnedMesh) skinnedMeshes.push(node) })
  if (!skinnedMeshes.length) {
    parent.remove(model)
    throw new Error('VRM has no SkinnedMesh')
  }
  return { model, vrm, bones, skinnedMeshes, mixer: null }
}

export function updateVrmCharacter(vrm, delta) {
  vrm?.update?.(delta)
}
