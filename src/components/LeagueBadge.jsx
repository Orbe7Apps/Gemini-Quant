import React, { useState, useEffect } from 'react'
import { Trophy } from 'lucide-react'
import { getLeagueLogos } from '../utils/leagues'
import { optImg } from '../utils/imgOpt'

const SIZE_MAP = {
  xs: 'h-3.5 w-3.5',
  sm: 'h-4.5 w-4.5',
  md: 'h-6 w-6',
}

export function LeagueBadge({ liga, size = 'sm', className = '' }) {
  const [failed, setFailed] = useState(false)
  const { logo, logoDark } = getLeagueLogos(liga)
  const isLight = typeof document !== 'undefined' && document.documentElement.dataset.theme === 'light'
  const src = isLight ? (logo || logoDark) : (logoDark || logo)

  useEffect(() => {
    setFailed(false)
  }, [src])

  const sz = SIZE_MAP[size] || SIZE_MAP.sm

  if (!src || failed) {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-slate-300 ${sz} ${className}`}
        aria-hidden="true"
      >
        <Trophy className="h-[62%] w-[62%]" />
      </span>
    )
  }

  return (
    <img
      src={optImg(src, 64, 64)}
      alt={liga || 'Liga'}
      width={size === 'md' ? 24 : size === 'xs' ? 14 : 18}
      height={size === 'md' ? 24 : size === 'xs' ? 14 : 18}
      loading="eager"
      decoding="async"
      onError={() => setFailed(true)}
      draggable={false}
      className={`shrink-0 object-contain select-none ${sz} ${className}`}
    />
  )
}
