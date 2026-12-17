import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

// Optional high-detail character pipeline. If an asset is missing, the procedural rig remains visible.
const loader = new GLTFLoader()

export function loadPhotorealModel(parent, url, { fallback = null, height = 1.9 } = {}) {
  return new Promise((resolve, reject) => {
    loader.load(url, (gltf) => {
      const model = gltf.scene
      model.traverse((node) => {
        if (!node.isMesh) return
        node.castShadow = true
        node.receiveShadow = true
        node.frustumCulled = false
        const materials = Array.isArray(node.material) ? node.material : [node.material]
        materials.filter(Boolean).forEach((material) => {
          if ('roughness' in material && material.roughness > 0.95) material.roughness = 0.82
          material.needsUpdate = true
        })
      })

      // Normalize common marketplace GLB exports to a consistent human height and floor origin.
      model.updateMatrixWorld(true)
      const bounds = new THREE.Box3().setFromObject(model)
      const size = new THREE.Vector3()
      const center = new THREE.Vector3()
      bounds.getSize(size)
      bounds.getCenter(center)
      if (!Number.isFinite(size.y) || size.y <= 0.01) {
        reject(new Error('Character GLB has invalid dimensions'))
        return
      }
      const scale = height / size.y
      model.scale.setScalar(scale)
      model.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale)
      parent.add(model)
      if (fallback) fallback.visible = false

      let mixer = null
      if (gltf.animations?.length) {
        mixer = new THREE.AnimationMixer(model)
        const preferred = gltf.animations.find((clip) => /idle|standing|breath/i.test(clip.name)) || gltf.animations[0]
        mixer.clipAction(preferred).play()
      }
      resolve({ model, mixer, animations: gltf.animations || [] })
    }, undefined, reject)
  })
}
