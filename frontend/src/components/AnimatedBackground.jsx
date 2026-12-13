import { useEffect, useMemo, useRef } from 'react'

// Cinematic background. It is position:fixed (see .bg-stage in index.css), so it stays
// still while the page content scrolls over it. pointer-events:none keeps it from
// ever blocking clicks. Only transform/opacity are animated (GPU friendly).
export default function AnimatedBackground() {
  const spotlight = useRef(null)

  // A few tiny particles with random position, size, speed and sideways drift.
  const particles = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => ({
        id: i,
        left: `${Math.round(Math.random() * 100)}%`,
        size: 2 + Math.round(Math.random() * 2),
        duration: 18 + Math.round(Math.random() * 18),
        delay: -Math.round(Math.random() * 30),
        dx: `${Math.round(Math.random() * 120 - 60)}px`,
      })),
    [],
  )

  // Mouse-following spotlight (desktop only, skipped for touch and reduced-motion users).
  useEffect(() => {
    const finePointer = window.matchMedia('(pointer: fine)').matches
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!finePointer || reduced) return
    let frame = null
    const onMove = (e) => {
      if (frame) return
      frame = requestAnimationFrame(() => {
        if (spotlight.current) spotlight.current.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`
        frame = null
      })
    }
    window.addEventListener('mousemove', onMove, { passive: true })
    return () => {
      window.removeEventListener('mousemove', onMove)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <div className="bg-stage" aria-hidden="true" data-testid="animated-background">
      <div className="bg-mesh" />
      <div className="bg-aurora aurora-1" />
      <div className="bg-aurora aurora-2" />
      <div className="bg-bubble bubble-blue-1" />
      <div className="bg-bubble bubble-blue-2" />
      <div className="bg-bubble bubble-blue-3" />
      <div className="bg-bubble bubble-mix-1" />
      <div className="bg-bubble bubble-mix-2" />
      <div className="bg-bubble bubble-mix-3" />
      <div className="bg-vignette" />
      <div className="bg-grid" />
      {particles.map((p) => (
        <span
          key={p.id}
          className="bg-particle"
          style={{ left: p.left, width: p.size, height: p.size, animationDuration: `${p.duration}s`, animationDelay: `${p.delay}s`, '--dx': p.dx }}
        />
      ))}
      <div className="bg-spotlight" ref={spotlight} />
    </div>
  )
}
