// Terrain helpers - deterministic value noise, no external textures
import * as THREE from 'three'

export const TAU = Math.PI * 2
export const WORLD_RADIUS = 178

function fract(n) {
  return n - Math.floor(n)
}

export function hash2(x, y) {
  return fract(Math.sin(x * 127.1 + y * 311.7) * 43758.5453)
}

function smooth(t) {
  return t * t * (3 - 2 * t)
}

export function noise2(x, y) {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const xf = x - xi
  const yf = y - yi
  const a = hash2(xi, yi)
  const b = hash2(xi + 1, yi)
  const c = hash2(xi, yi + 1)
  const d = hash2(xi + 1, yi + 1)
  const u = smooth(xf)
  const v = smooth(yf)
  return a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v
}

export function terrainHeight(x, z) {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return 0
  const d = Math.sqrt(x * x + z * z)
  // Broad, gentle hills: reduce high-frequency bumps and steep elevation gain
  // so roads and walkable terrain remain smooth across the entire city.
  const hill = Math.max(0, (d - 24) / 58)
  const n = noise2(x * 0.018, z * 0.018) * 2.1 + noise2(x * 0.045, z * 0.045) * 0.45
  let h = hill * (2.0 + n)
  const plaza = 1 - Math.min(1, d / 36)
  h *= 1 - plaza * 0.96
  const ring = Math.abs(d - 46)
  if (ring < 8) h = h * 0.72 + 0.08
  return h - 0.18
}

export function makeRadialTexture(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)') {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  grd.addColorStop(0, inner)
  grd.addColorStop(0.42, inner)
  grd.addColorStop(1, outer)
  g.fillStyle = grd
  g.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(c)
}

export function whiteTexture() {
  if (!whiteTexture._t) {
    const c = document.createElement('canvas')
    c.width = c.height = 8
    const g = c.getContext('2d')
    g.fillStyle = '#fff'
    g.fillRect(0, 0, 8, 8)
    whiteTexture._t = new THREE.CanvasTexture(c)
  }
  return whiteTexture._t
}

export function nameSprite(text, color = '#ffffff') {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 96
  const g = c.getContext('2d')
  g.clearRect(0, 0, 512, 96)
  g.font = 'bold 46px system-ui, sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.lineWidth = 8
  g.strokeStyle = 'rgba(10,0,20,0.92)'
  g.strokeText(text, 256, 50)
  g.fillStyle = color
  g.fillText(text, 256, 50)
  const tex = new THREE.CanvasTexture(c)
  tex.needsUpdate = true
  return tex
}
