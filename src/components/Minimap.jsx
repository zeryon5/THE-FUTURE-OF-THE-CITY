import { useEffect, useRef } from 'react'

export default function Minimap({ engineRef, region }) {
  const ref = useRef(null)
  useEffect(() => {
    const cv = ref.current
    if (!cv) return
    const ctx = cv.getContext('2d')
    const S = 132
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    cv.width = S * dpr
    cv.height = S * dpr
    ctx.scale(dpr, dpr)
    const R = 66 // world radius shown
    let raf
    let acc = 0
    let last = performance.now()

    const draw = (t) => {
      acc += t - last
      last = t
      if (acc > 90) {
        acc = 0
        const eng = engineRef.current
        ctx.clearRect(0, 0, S, S)
        ctx.save()
        ctx.beginPath()
        ctx.arc(S / 2, S / 2, S / 2 - 1, 0, Math.PI * 2)
        ctx.clip()
        const g = ctx.createRadialGradient(S / 2, S / 2, 4, S / 2, S / 2, S / 2)
        g.addColorStop(0, '#3a1a55')
        g.addColorStop(1, '#150823')
        ctx.fillStyle = g
        ctx.fillRect(0, 0, S, S)
        // grid rings
        ctx.strokeStyle = 'rgba(255,255,255,0.06)'
        ctx.lineWidth = 1
        for (let i = 1; i <= 3; i++) {
          ctx.beginPath()
          ctx.arc(S / 2, S / 2, (S / 2) * (i / 3), 0, Math.PI * 2)
          ctx.stroke()
        }
        if (eng) {
          const p = eng.player.position
          const map = (wx, wz) => {
            const dx = ((wx - p.x) / R) * (S / 2)
            const dz = ((wz - p.z) / R) * (S / 2)
            return [S / 2 + dx, S / 2 + dz]
          }
          // npcs
          eng.npcs?.forEach((n) => {
            const [x, y] = map(n.group.position.x, n.group.position.z)
            ctx.fillStyle = '#fbbf24'
            ctx.beginPath()
            ctx.arc(x, y, 1.8, 0, Math.PI * 2)
            ctx.fill()
          })
          // mobs
          eng.mobs?.forEach((m) => {
            if (!m.alive) return
            const [x, y] = map(m.group.position.x, m.group.position.z)
            ctx.fillStyle = m.isBoss ? '#f43f5e' : '#f87171'
            ctx.beginPath()
            ctx.arc(x, y, m.isBoss ? 3.4 : 1.7, 0, Math.PI * 2)
            ctx.fill()
            if (m.isBoss) {
              ctx.strokeStyle = 'rgba(244,63,94,.5)'
              ctx.beginPath()
              ctx.arc(x, y, 6, 0, Math.PI * 2)
              ctx.stroke()
            }
          })
          // remote players
          eng.remote?.forEach((r) => {
            const [x, y] = map(r.group.position.x, r.group.position.z)
            ctx.fillStyle = '#38bdf8'
            ctx.beginPath()
            ctx.arc(x, y, 2, 0, Math.PI * 2)
            ctx.fill()
          })
          // player arrow
          ctx.save()
          ctx.translate(S / 2, S / 2)
          ctx.rotate(-(eng.player.rotation.y || 0))
          ctx.fillStyle = '#34d399'
          ctx.beginPath()
          ctx.moveTo(0, -5)
          ctx.lineTo(3.6, 4)
          ctx.lineTo(0, 2)
          ctx.lineTo(-3.6, 4)
          ctx.closePath()
          ctx.fill()
          ctx.restore()
        }
        // vignette
        const vig = ctx.createRadialGradient(S / 2, S / 2, S / 2 - 18, S / 2, S / 2, S / 2)
        vig.addColorStop(0, 'rgba(0,0,0,0)')
        vig.addColorStop(1, 'rgba(10,3,20,.85)')
        ctx.fillStyle = vig
        ctx.fillRect(0, 0, S, S)
        ctx.restore()
      }
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [engineRef])

  return (
    <div className="pointer-events-none relative h-[88px] w-[88px] rounded-full sm:h-[112px] sm:w-[112px]">
      <canvas ref={ref} className="h-full w-full rounded-full" style={{ imageRendering: 'auto' }} />
      <div className="absolute inset-0 rounded-full border-2 border-fuchsia-200/80 shadow-[0_0_8px_2px_rgba(232,121,249,.8),0_0_24px_rgba(192,80,255,.55),inset_0_0_18px_rgba(0,0,0,.6)]" />
      <div className="absolute inset-x-0 -bottom-3 text-center">
        <span className="rounded-full bg-black/70 px-1.5 py-0.5 text-[7px] font-bold tracking-wide text-fuchsia-100/80">{region}</span>
      </div>
    </div>
  )
}
