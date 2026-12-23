import { useEffect, useState } from 'react'

/**
 * Anima suavemente un número desde 0 hasta `target` usando requestAnimationFrame.
 */
export function useCountUp(target, duration = 560) {
  const num = Number(target)
  const valid = Number.isFinite(num)
  const [value, setValue] = useState(() => (valid ? 0 : target))

  useEffect(() => {
    if (!valid) {
      setValue(target)
      return
    }
    const reduced =
      typeof document !== 'undefined' &&
      (document.documentElement.dataset.motion === 'reducida' ||
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
    if (reduced || duration <= 0) {
      setValue(num)
      return
    }
    let rafId = null
    const start = performance.now()
    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - p, 3)
      setValue(num * eased)
      if (p < 1) rafId = window.requestAnimationFrame(tick)
      else setValue(num)
    }
    rafId = window.requestAnimationFrame(tick)
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId)
    }
  }, [num, valid, target, duration])

  return value
}
