import React, { useEffect, useState } from 'react'
import { Logo } from './Logo'

const SPLASH_KEY = 'aq_splash_shown_v1'

export function SplashScreen({ ready = false, motion = 'suave' }) {
  const [phase, setPhase] = useState(() => {
    try {
      if (motion === 'reducida') return 'done'
      return sessionStorage.getItem(SPLASH_KEY) === '1' ? 'done' : 'show'
    } catch {
      return 'show'
    }
  })

  useEffect(() => {
    if (phase !== 'show') return
    const minWait = window.setTimeout(() => {
      if (ready) {
        setPhase('exit')
      }
    }, 1050)
    return () => window.clearTimeout(minWait)
  }, [phase, ready])

  useEffect(() => {
    if (phase === 'show' && ready) {
      const id = window.setTimeout(() => setPhase('exit'), 1050)
      return () => window.clearTimeout(id)
    }
  }, [phase, ready])

  useEffect(() => {
    if (phase !== 'exit') return
    try {
      sessionStorage.setItem(SPLASH_KEY, '1')
    } catch {
      // ignorar si sessionStorage no está disponible
    }
    const id = window.setTimeout(() => setPhase('done'), 380)
    return () => window.clearTimeout(id)
  }, [phase])

  if (phase === 'done') return null

  return (
    <div
      className={`gq-splash fixed inset-0 z-[100] flex flex-col items-center justify-center px-6 ${
        phase === 'exit' ? 'gq-splash-exit' : ''
      }`}
      aria-hidden="true"
    >
      <div className="relative flex items-center justify-center">
        <span className="gq-splash-ring pointer-events-none absolute h-28 w-28 rounded-full" />
        <div className="gq-splash-logo">
          <Logo size={82} />
        </div>
      </div>

      <div className="gq-splash-text mt-5 text-center">
        <h1 className="text-[24px] font-bold tracking-tight text-white">
          Apex <span style={{ color: 'var(--gq-accent-light)' }}>Quant</span>
        </h1>
        <p className="mt-1 text-[11px] font-medium uppercase tracking-[0.22em] text-slate-400">
          Inteligencia cuantitativa
        </p>
      </div>

      <div className="mt-7 h-[2px] w-36 overflow-hidden rounded-full bg-white/10">
        <div className="gq-splash-progress h-full w-full rounded-full" />
      </div>
    </div>
  )
}
