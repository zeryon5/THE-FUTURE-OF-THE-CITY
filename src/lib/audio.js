// Tiny WebAudio synth — no external assets
let ctx = null
let enabled = true

function ac() {
  if (typeof window === 'undefined') return null
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return null
    ctx = new AC()
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  return ctx
}

export function setSoundEnabled(v) {
  enabled = v
}

function tone({ freq = 440, dur = 0.12, type = 'sine', gain = 0.05, slide = 0, delay = 0 }) {
  if (!enabled) return
  const c = ac()
  if (!c) return
  const t0 = c.currentTime + delay
  const osc = c.createOscillator()
  const g = c.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t0)
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t0 + dur)
  g.gain.setValueAtTime(0.0001, t0)
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  osc.connect(g)
  g.connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.02)
}

export const sfx = {
  swing() {
    tone({ freq: 300, dur: 0.08, type: 'sine', gain: 0.02, slide: 180 })
  },
  hit() {
    tone({ freq: 220, dur: 0.09, type: 'square', gain: 0.035, slide: -120 })
  },
  crit() {
    tone({ freq: 520, dur: 0.13, type: 'sawtooth', gain: 0.05, slide: -260 })
    tone({ freq: 880, dur: 0.09, type: 'triangle', gain: 0.03, delay: 0.03 })
  },
  skill() {
    tone({ freq: 380, dur: 0.18, type: 'triangle', gain: 0.05, slide: 320 })
  },
  kill() {
    tone({ freq: 300, dur: 0.14, type: 'square', gain: 0.04, slide: -180 })
    tone({ freq: 520, dur: 0.1, type: 'triangle', gain: 0.03, delay: 0.07 })
  },
  playerHurt() {
    tone({ freq: 120, dur: 0.18, type: 'sawtooth', gain: 0.05, slide: -60 })
  },
  hurt() {
    tone({ freq: 140, dur: 0.16, type: 'sawtooth', gain: 0.045, slide: -70 })
  },
  levelup() {
    ;[523, 659, 784, 1046].forEach((f, i) =>
      tone({ freq: f, dur: 0.22, type: 'triangle', gain: 0.05, delay: i * 0.085 })
    )
  },
  pickup() {
    tone({ freq: 660, dur: 0.09, type: 'sine', gain: 0.035, slide: 240 })
  },
  click() {
    tone({ freq: 520, dur: 0.05, type: 'sine', gain: 0.025 })
  },
  ui() {
    tone({ freq: 320, dur: 0.06, type: 'sine', gain: 0.02 })
  },
}
