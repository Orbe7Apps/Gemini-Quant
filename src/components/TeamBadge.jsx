import React, { useState, useEffect } from 'react'

export function TeamBadge({ team, size = 'md' }) {
  const [imgError, setImgError] = useState(false)

  useEffect(() => {
    setImgError(false)
  }, [team?.logo])

  const sizes = {
    sm: 'h-6.5 w-6.5 text-[9px]',
    md: 'h-8 w-8 text-[9.5px]',
    lg: 'h-14 w-14 text-xs',
  }

  const bg = team?.color || '#1E293B'
  const sec = team?.secundario || '#FFFFFF'
  const label = (team?.corto || team?.nombre?.slice(0, 3) || 'EQ').toUpperCase().slice(0, 3)
  const hasLogo = Boolean(team?.logo) && !imgError

  if (hasLogo) {
    return (
      <img
        src={team.logo}
        alt={team?.nombre || label}
        title={team?.nombre}
        onError={() => setImgError(true)}
        loading="eager"
        decoding="sync"
        draggable={false}
        style={{ transform: 'translateZ(0)', WebkitBackfaceVisibility: 'hidden' }}
        className={`shrink-0 object-contain select-none ${sizes[size] || sizes.md}`}
      />
    )
  }

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full font-extrabold tracking-tight text-white shadow-md select-none ${sizes[size] || sizes.md}`}
      style={{
        background: `radial-gradient(circle at 30% 22%, ${bg}, #07131F 148%)`,
        boxShadow: `0 0 0 1.5px ${sec}CC, 0 3px 8px rgba(0,0,0,0.5)`,
      }}
      title={team?.nombre}
    >
      <span className="drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">{label}</span>
    </div>
  )
}

export function MatchupBadges({ local, visitante, size = 'md' }) {
  return (
    <div className="flex items-center gap-1.5 shrink-0">
      <TeamBadge team={local} size={size} />
      <TeamBadge team={visitante} size={size} />
    </div>
  )
}
