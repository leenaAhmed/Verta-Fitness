import { useEffect, useState } from 'react'

const DURATION_MS = 900

/** A number that counts up from zero when it appears (shown at once with Reduce Motion on). */
export default function CountUp({ value, format = String }: { value: number; format?: (n: number) => string }) {
  const [progress, setProgress] = useState(() =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0,
  )

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const startedAt = performance.now()
    let raf = requestAnimationFrame(function tick(now) {
      const t = Math.min(1, Math.max(0, now - startedAt) / DURATION_MS)
      setProgress(1 - (1 - t) ** 3)
      if (t < 1) raf = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(raf)
  }, [])

  // The final frame shows the exact value, so decimals are never rounded away.
  return <>{format(progress === 1 ? value : Math.round(value * progress))}</>
}
