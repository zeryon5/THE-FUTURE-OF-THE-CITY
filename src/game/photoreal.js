import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

// Optional high-detail character pipeline. If an asset is missing, the procedural rig remains visible.
const loader = new GLTFLoader()

export function loadPhotorealModel(parent, url, { fallback = null, height = 1.9 } = {}) {
  return new Promise((resolve, reject) => {
    loader.load(url, (gltf) => {
      const model = gltf.scene
      let meshCount = 0
      let skinnedMeshCount = 0
      model.traverse((node) => {
        if (node.isMesh && node.geometry?.attributes?.position?.count > 0) meshCount++
        if (node.isSkinnedMesh && node.geometry?.attributes?.position?.count > 0) skinnedMeshCount++
      })
      // A skeleton-only GLB must never hide the visible procedural player fallback.
      if (fallback && skinnedMeshCount === 0) {
        reject(new Error(`Character GLB has no skinned mesh (meshes: ${meshCount}, skinned: ${skinnedMeshCount}); keeping visible fallback.`))
        return
      }
      if (meshCount === 0) {
        reject(new Error('Character GLB contains no renderable mesh; keeping visible fallback.'))
        return
      }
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
