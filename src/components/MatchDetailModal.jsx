import React, { useEffect, useState } from 'react'
import { X, ShieldAlert, Clock, MapPin, BarChart2, CheckCircle2, Activity, HeartPulse, Trophy, Loader2, Sparkles, Zap } from 'lucide-react'
import { TeamBadge } from './TeamBadge'
import { LeagueBadge } from './LeagueBadge'
import { getTrafficLight } from '../utils/format'
import { fetchMatchDetails } from '../utils/espnStats'
import { optImg } from '../utils/imgOpt'

function getAppliedRules(match, picks, trampaInfo) {
  const rules = []
  const allText = [trampaInfo?.motivo || '', ...picks.map((p) => `${p.mercado} ${p.nota || ''}`)].join(' ').toLowerCase()
  rules.push(trampaInfo
    ? { label: 'Bloqueo · Trampa', desc: 'Excluido por alto ruido, paridad o fatiga.', tone: 'rose' }
    : { label: 'Pre-partido ok', desc: 'Superó filtro oficial VET.', tone: 'emerald' })
  if (allText.includes('1x') || allText.includes('x2') || allText.includes('dnb')) rules.push({ label: 'Localía (1X/X2/DNB)', desc: 'Cobertura ante empate.', tone: 'cyan' })
  if (allText.includes('1h') || allText.includes('mitad')) rules.push({ label: 'Protección 1H', desc: 'Evita desplomes del 4.° cuarto.', tone: 'amber' })
  if (allText.includes('-1.5') || allText.includes('bloque bajo') || allText.includes('más de 1.5')) rules.push({ label: 'Veto al -1.5', desc: 'Líneas más seguras.', tone: 'cyan' })
  if (match?.deporte === 'futbol') rules.push({ label: 'Fútbol Europeo', desc: 'Alcance exclusivo Europa.', tone: 'cyan' })
  return rules
}

const TONE_MAP = {
  cyan: 'border-white/10 bg-white/[0.04] text-[#7DD3FC]',
  emerald: 'border-white/10 bg-white/[0.04] text-emerald-300',
  amber: 'border-white/10 bg-white/[0.04] text-amber-300',
  rose: 'border-rose-400/25 bg-rose-500/[0.08] text-rose-300',
}

function ResultPill({ r }) {
  const cls = r === 'G'
    ? 'bg-emerald-500/18 text-emerald-300 border-emerald-400/30'
    : r === 'P'
      ? 'bg-rose-500/18 text-rose-300 border-rose-400/30'
      : 'bg-amber-500/18 text-amber-300 border-amber-400/30'
  return <span className={`inline-flex h-[17px] w-[17px] shrink-0 items-center justify-center rounded-md border text-[9px] font-bold ${cls}`}>{r}</span>
}

function FormOrb({ r }) {
  const bg = r === 'G'
    ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.55)]'
    : r === 'P'
      ? 'bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.45)]'
      : 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.45)]'
  return <span title={r === 'G' ? 'Victoria' : r === 'P' ? 'Derrota' : 'Empate'} className={`h-2 w-2 rounded-full ${bg}`} />
}

function PlayerVisual({ item, side = 'home', size = 'md', isLight = false, teamColor }) {
  const [failed, setFailed] = useState(false)
  const isHome = side === 'home'
  const jerseyUrl = isLight ? (item?.jerseyImgLight || item?.jerseyImgDark) : (item?.jerseyImgDark || item?.jerseyImgLight)
  const rawSrc = item?.headshot || jerseyUrl || null
  const src = rawSrc ? optImg(rawSrc, size === 'hero' ? 220 : 96) : null
  const isHeadshot = Boolean(item?.headshot)

  useEffect(() => {
    setFailed(false)
  }, [src])

  const initials = String(item?.player || item?.name || '?')
    .replace(/\./g, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase() || '?'

  if (size === 'hero') {
    const glow = safeGlowColor(teamColor, isHome ? '#00C8FF' : '#F59E0B')
    return (
      <div className="relative flex h-[96px] w-full items-end justify-center pt-2">
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 rounded-full blur-xl opacity-30"
          style={{ background: `radial-gradient(ellipse 68% 65% at 50% 65%, ${glow}, transparent 74%)` }}
        />
        {src && !failed ? (
          <img
            src={src}
            alt={item?.fullName || item?.player || 'Jugador'}
            loading="eager"
            decoding="async"
            onError={() => setFailed(true)}
            draggable={false}
            className={`relative z-10 select-none drop-shadow-[0_10px_18px_rgba(0,0,0,0.45)] ${
              isHeadshot
                ? 'h-[90px] w-auto max-w-full object-contain object-bottom'
                : `mb-1 h-[74px] w-auto max-w-full object-contain object-center ${
                    isLight ? '' : 'saturate-[0.78] brightness-[0.9] contrast-[1.03]'
                  }`
            }`}
          />
        ) : (
          <div
            className="relative z-10 mb-2 flex h-14 w-14 items-center justify-center rounded-full border font-mono-num text-[16px] font-extrabold text-white"
            style={{
              borderColor: `${glow}66`,
              background: `radial-gradient(circle at 30% 25%, ${glow}44, rgba(7,19,31,0.85))`,
            }}
          >
            {initials}
          </div>
        )}
      </div>
    )
  }

  const boxCls = size === 'sm' ? 'h-8 w-8 rounded-full' : 'h-12 w-12 rounded-2xl'
  const rimStyle = isHome
    ? {
        borderColor: 'rgba(var(--gq-accent-rgb), 0.35)',
        background: 'radial-gradient(circle at 50% 85%, rgba(var(--gq-accent-rgb), 0.2), rgba(255,255,255,0.03) 72%)',
      }
    : {
        borderColor: 'rgba(245, 158, 11, 0.32)',
        background: 'radial-gradient(circle at 50% 85%, rgba(245, 158, 11, 0.18), rgba(255,255,255,0.03) 72%)',
      }

  return (
    <div className={`relative shrink-0 overflow-hidden border ${boxCls}`} style={rimStyle}>
      {src && !failed ? (
        <img
          src={src}
          alt={item?.fullName || item?.player || item?.name || 'Jugador'}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className={`h-full w-full select-none transition-transform duration-300 ${
            isHeadshot
              ? 'object-cover object-top scale-[1.08] translate-y-[2px]'
              : 'object-contain p-0.5 scale-[1.04]'
          }`}
          draggable={false}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center font-mono-num text-[11px] font-bold text-slate-200">
          {initials}
        </div>
      )}
    </div>
  )
}

function DualArcGauge({ homePct, awayPct, homeLabel, awayLabel, homeColor = '#38BDF8', awayColor = '#F59E0B', isLight = false }) {
  const hp = Math.max(0, Math.min(100, Number(homePct) || 0))
  const ap = Math.max(0, Math.min(100, Number(awayPct) || 0))
  const total = hp + ap > 0 ? hp + ap : 100
  const normHome = (hp / total) * 100
  const normAway = (ap / total) * 100
  const homeLen = Math.max(1, normHome - 1)
  const awayLen = Math.max(1, normAway - 1)
  const trackColor = isLight ? 'rgba(15,23,42,0.1)' : 'rgba(255,255,255,0.1)'
  const [drawn, setDrawn] = React.useState(false)

  React.useEffect(() => {
    const id = window.requestAnimationFrame(() => setDrawn(true))
    return () => window.cancelAnimationFrame(id)
  }, [])

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/8 bg-white/[0.035] px-3 pt-2.5 pb-2">
      <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
        <span className="text-[#7DD3FC]">{homeLabel}</span>
        <span>Proyección del duelo</span>
        <span className="text-amber-300">{awayLabel}</span>
      </div>
      <div className="relative mx-auto mt-1 flex h-[78px] w-[196px] items-end justify-center">
        <svg viewBox="0 0 200 106" className="h-full w-full overflow-visible">
          {/* Pista base */}
          <path
            d="M 18 96 A 82 82 0 0 1 182 96"
            fill="none"
            stroke={trackColor}
            strokeWidth="10"
            strokeLinecap="round"
            pathLength="100"
          />
          {/* Arco visitante (desde la derecha) */}
          <path
            d="M 182 96 A 82 82 0 0 0 18 96"
            fill="none"
            stroke={awayColor}
            strokeWidth="10"
            strokeLinecap="round"
            pathLength="100"
            strokeDasharray="100 100"
            strokeDashoffset={drawn ? 100 - awayLen : 100}
            style={{ transition: 'stroke-dashoffset 680ms cubic-bezier(0.22, 1, 0.36, 1)' }}
          />
          {/* Arco local (desde la izquierda) */}
          <path
            d="M 18 96 A 82 82 0 0 1 182 96"
            fill="none"
            stroke={homeColor}
            strokeWidth="10"
            strokeLinecap="round"
            pathLength="100"
            strokeDasharray="100 100"
            strokeDashoffset={drawn ? 100 - homeLen : 100}
            style={{ transition: 'stroke-dashoffset 680ms cubic-bezier(0.22, 1, 0.36, 1)' }}
          />
        </svg>
        <div className="pointer-events-none absolute inset-x-0 bottom-1 flex items-baseline justify-center gap-3">
          <span className="font-mono-num text-[20px] font-extrabold leading-none text-[#7DD3FC]">
            {hp.toFixed(0)}<span className="text-[11px] font-bold opacity-80">%</span>
          </span>
          <span className="text-[10px] font-bold text-slate-500">·</span>
          <span className="font-mono-num text-[20px] font-extrabold leading-none text-amber-300">
            {ap.toFixed(0)}<span className="text-[11px] font-bold opacity-80">%</span>
          </span>
        </div>
      </div>
    </div>
  )
}

function MiniCompareRing({ label, homeVal, awayVal, homeColor = '#38BDF8', awayColor = '#F59E0B', isLight = false }) {
  const hv = parseStatNum(homeVal)
  const av = parseStatNum(awayVal)
  const [drawn, setDrawn] = React.useState(false)

  React.useEffect(() => {
    const id = window.requestAnimationFrame(() => setDrawn(true))
    return () => window.cancelAnimationFrame(id)
  }, [])

  if (hv === null || av === null || hv + av <= 0) return null
  const hp = (hv / (hv + av)) * 100
  const trackColor = isLight ? 'rgba(15,23,42,0.1)' : 'rgba(255,255,255,0.1)'
  return (
    <div className="flex flex-col items-center rounded-2xl border border-white/8 bg-black/15 px-2 py-2 text-center">
      <div className="relative h-12 w-12">
        <svg viewBox="0 0 44 44" className="h-full w-full -rotate-90">
          <circle cx="22" cy="22" r="17" fill="none" stroke={trackColor} strokeWidth="4" />
          <circle
            cx="22"
            cy="22"
            r="17"
            fill="none"
            stroke={awayColor}
            strokeWidth="4"
            pathLength="100"
            strokeDasharray="100 100"
            opacity="0.85"
          />
          <circle
            cx="22"
            cy="22"
            r="17"
            fill="none"
            stroke={homeColor}
            strokeWidth="4"
            strokeLinecap="round"
            pathLength="100"
            strokeDasharray="100 100"
            strokeDashoffset={drawn ? 100 - hp : 100}
            style={{ transition: 'stroke-dashoffset 680ms cubic-bezier(0.22, 1, 0.36, 1)' }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center font-mono-num text-[9.5px] font-extrabold text-white">
          {homeVal}
        </div>
      </div>
      <p className="mt-1 truncate text-[9px] font-semibold uppercase tracking-wide text-slate-400">{label}</p>
      <p className="font-mono-num text-[9px] font-bold text-amber-300">vs {awayVal}</p>
    </div>
  )
}

function safeGlowColor(hex, fallback) {
  return /^#[0-9a-fA-F]{6}$/.test(String(hex || '')) ? hex : fallback
}

function parseStatNum(raw) {
  const n = parseFloat(String(raw ?? '').replace(/[^0-9.-]/g, ''))
  return Number.isFinite(n) ? Math.abs(n) : null
}

function parseGamesPlayed(recordStr) {
  if (!recordStr || typeof recordStr !== 'string') return null
  const nums = recordStr.trim().split('-').map(Number)
  if (nums.some((n) => !Number.isFinite(n))) return null
  const total = nums.reduce((a, b) => a + b, 0)
  return total > 0 ? total : null
}

function buildStatsWithAverages(match, liveStats, local, visitante) {
  const base = Array.isArray(liveStats?.stats) ? [...liveStats.stats] : []
  if (!match) return base
  const gL = parseGamesPlayed(local?.record)
  const gV = parseGamesPlayed(visitante?.record)
  const findStat = (name) => base.find((s) => s.name === name)

  if (match.deporte === 'futbol') {
    const gf = findStat('totalGoals')
    const gc = findStat('goalsConceded')
    const gfL = gf ? parseStatNum(gf.home) : null
    const gfV = gf ? parseStatNum(gf.away) : null
    const gcL = gc ? parseStatNum(gc.home) : null
    const gcV = gc ? parseStatNum(gc.away) : null
    if (gf && gL && gV && gfL !== null && gfV !== null) {
      base.unshift({
        name: 'avgGoalsFor',
        label: 'Prom. goles favor / PJ',
        home: (gfL / gL).toFixed(2),
        away: (gfV / gV).toFixed(2),
      })
    }
    if (gc && gL && gV && gcL !== null && gcV !== null) {
      base.splice(1, 0, {
        name: 'avgGoalsAgainst',
        label: 'Prom. goles contra / PJ',
        home: (gcL / gL).toFixed(2),
        away: (gcV / gV).toFixed(2),
      })
    }
    if (gfL !== null && gcL !== null && gfV !== null && gcV !== null && gL && gV) {
      base.splice(2, 0, {
        name: 'avgTotalGoals',
        label: 'Prom. goles totales / PJ',
        home: ((gfL + gcL) / gL).toFixed(2),
        away: ((gfV + gcV) / gV).toFixed(2),
      })
    }
  } else if (match.deporte === 'nba') {
    const pf = findStat('avgPoints')
    const pc = findStat('avgPointsAgainst')
    const pfL = pf ? parseStatNum(pf.home) : null
    const pfV = pf ? parseStatNum(pf.away) : null
    const pcL = pc ? parseStatNum(pc.home) : null
    const pcV = pc ? parseStatNum(pc.away) : null
    if (pfL !== null && pcL !== null && pfV !== null && pcV !== null) {
      base.push({
        name: 'avgTotalPts',
        label: 'Prom. pts totales / PJ',
        home: (pfL + pcL).toFixed(1),
        away: (pfV + pcV).toFixed(1),
      })
      base.push({
        name: 'avgNetDiff',
        label: 'Diferencial prom. / PJ',
        home: `${pfL - pcL >= 0 ? '+' : ''}${(pfL - pcL).toFixed(1)}`,
        away: `${pfV - pcV >= 0 ? '+' : ''}${(pfV - pcV).toFixed(1)}`,
      })
    }
  }
  return base
}

export function MatchDetailModal({ open, onClose, partidoId, data, motion = 'suave' }) {
  const [liveStats, setLiveStats] = useState(null)
  const [statsLoading, setStatsLoading] = useState(false)
  const [modalTab, setModalTab] = useState('resumen')
  const [modalTabExiting, setModalTabExiting] = useState(false)
  const [duelIdx, setDuelIdx] = useState(0)
  const [duelImgsReady, setDuelImgsReady] = useState(false)
  const [closing, setClosing] = useState(false)
  const closeTimerRef = React.useRef(null)
  const tabTimerRef = React.useRef(null)
  const closeMs = motion === 'reducida' ? 20 : motion === 'rapida' ? 165 : 295

  React.useEffect(() => () => {
    window.clearTimeout(closeTimerRef.current)
    window.clearTimeout(tabTimerRef.current)
  }, [])

  const handleClose = () => {
    if (closing) return
    setClosing(true)
    window.clearTimeout(closeTimerRef.current)
    closeTimerRef.current = window.setTimeout(() => {
      setClosing(false)
      onClose()
    }, closeMs)
  }
  const switchModalTab = (next) => {
    if (next === modalTab) return
    setModalTabExiting(true)
    window.clearTimeout(tabTimerRef.current)
    const dur = motion === 'reducida' ? 10 : 140
    tabTimerRef.current = window.setTimeout(() => {
      setModalTab(next)
      setModalTabExiting(false)
    }, dur)
  }

  const match = data?.cartelera?.find((m) => m.id === partidoId) || null
  const picks = []
  if (data && partidoId) {
    const collect = (t, label, color) => t?.selecciones?.forEach((s) => { if (s.partidoId === partidoId) picks.push({ ...s, boleto: label, color }) })
    collect(data.futbol?.dobleSegura, 'Fútbol · Doble Segura', 'text-[#7DD3FC]')
    collect(data.futbol?.combinada1, 'Fútbol · Combinada 1', 'text-emerald-300')
    collect(data.futbol?.combinada2, 'Fútbol · Combinada 2', 'text-amber-300')
    collect(data.nba?.dobleSegura, 'NBA · Doble Segura', 'text-[#7DD3FC]')
    collect(data.nba?.combinada1, 'NBA · Combinada 1', 'text-emerald-300')
    collect(data.nba?.combinada2, 'NBA · Combinada 2', 'text-amber-300')
    collect(data.parleySonador, 'Múltiple', 'text-purple-300')
  }
  const trampaInfo = data?.futbol?.trampa?.find((t) => t.partidoId === partidoId) || data?.nba?.trampa?.find((t) => t.partidoId === partidoId) || null
  const local = match?.local || picks[0]?.local || trampaInfo?.local
  const visitante = match?.visitante || picks[0]?.visitante || trampaInfo?.visitante
  const liga = match?.liga || picks[0]?.liga || trampaInfo?.liga || ''

  useEffect(() => {
    if (open) {
      setModalTab('resumen')
      setDuelIdx(0)
      setDuelImgsReady(false)
    }
  }, [open, partidoId])

  useEffect(() => {
    if (!open) return
    const onKey = (e) => { if (e.key === 'Escape') handleClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  useEffect(() => {
    if (!open || !partidoId || !liga) { setLiveStats(null); return }
    let cancelled = false
    setStatsLoading(true); setLiveStats(null)
    fetchMatchDetails(partidoId, liga, local?.corto, visitante?.corto)
      .then((res) => { if (!cancelled) setLiveStats(res) })
      .catch(() => { if (!cancelled) setLiveStats(null) })
      .finally(() => { if (!cancelled) setStatsLoading(false) })
    const timer = window.setInterval(() => {
      fetchMatchDetails(partidoId, liga, local?.corto, visitante?.corto, { force: true })
        .then((res) => {
          if (!cancelled && res && res.live?.state === 'in') setLiveStats(res)
          else if (!cancelled && res && res.live?.state === 'post') setLiveStats(res)
        })
        .catch(() => {})
    }, 30000)
    return () => { cancelled = true; window.clearInterval(timer) }
  }, [open, partidoId, liga, local?.corto, visitante?.corto])

  const isLightTheme = typeof document !== 'undefined' && document.documentElement.dataset.theme === 'light'
  const homeLeaderGroup = liveStats?.leaders?.find((g) => g.side === 'home') || liveStats?.leaders?.[0] || null
  const awayLeaderGroup = liveStats?.leaders?.find((g) => g.side === 'away') || (liveStats?.leaders?.length > 1 ? liveStats.leaders[1] : null)
  const duelCats = Array.from(
    new Set([
      ...(homeLeaderGroup?.items?.map((i) => i.category) || []),
      ...(awayLeaderGroup?.items?.map((i) => i.category) || []),
    ]),
  ).slice(0, 3)
  const safeDuelIdx = duelCats.length > 0 ? duelIdx % duelCats.length : 0
  const activeCat = duelCats[safeDuelIdx] || ''
  const homeStar = homeLeaderGroup?.items?.find((i) => i.category === activeCat) || homeLeaderGroup?.items?.[0] || null
  const awayStar = awayLeaderGroup?.items?.find((i) => i.category === activeCat) || awayLeaderGroup?.items?.[0] || null
  const hasStarDuel = Boolean(homeStar || awayStar)

  const getStarRawSrc = (item) => {
    if (!item) return null
    const jersey = isLightTheme ? (item.jerseyImgLight || item.jerseyImgDark) : (item.jerseyImgDark || item.jerseyImgLight)
    const raw = item.headshot || jersey || null
    return raw ? optImg(raw, 220) : null
  }
  const allDuelUrls = Array.from(
    new Set(
      [...(homeLeaderGroup?.items || []), ...(awayLeaderGroup?.items || [])]
        .map(getStarRawSrc)
        .filter(Boolean),
    ),
  )
  const duelUrlsKey = allDuelUrls.join('|')

  useEffect(() => {
    if (!open || !hasStarDuel) {
      setDuelImgsReady(false)
      return
    }
    const urls = duelUrlsKey ? duelUrlsKey.split('|') : []
    if (urls.length === 0) {
      setDuelImgsReady(true)
      return
    }
    let cancelled = false
    let pending = urls.length
    let delayTimer = null
    const done = () => {
      if (cancelled) return
      pending -= 1
      if (pending <= 0) {
        delayTimer = window.setTimeout(() => {
          if (!cancelled) setDuelImgsReady(true)
        }, 380)
      }
    }
    urls.forEach((url) => {
      const img = new Image()
      const settle = () => {
        if (cancelled) return
        if (typeof img.decode === 'function') {
          img.decode().catch(() => {}).finally(done)
        } else {
          done()
        }
      }
      img.onload = settle
      img.onerror = done
      img.src = url
      if (img.complete) settle()
    })
    return () => {
      cancelled = true
      window.clearTimeout(delayTimer)
    }
  }, [open, partidoId, hasStarDuel, duelUrlsKey])

  if (!open || !partidoId || !data) return null
  const rules = getAppliedRules(match, picks, trampaInfo)
  const tabList = [
    { id: 'resumen', label: 'Resumen' },
    { id: 'stats', label: 'Stats' },
    { id: 'bajas', label: 'Bajas' },
  ]
  const activeTabIdx = Math.max(0, tabList.findIndex((t) => t.id === modalTab))
  const homeGlow = safeGlowColor(local?.color, '#00C8FF')
  const awayGlow = safeGlowColor(visitante?.color, '#F59E0B')

  const formHome = liveStats?.formLocal || []
  const formAway = liveStats?.formVisita || []

  // Métricas porcentuales rápidas para los anillos en Stats
  const ringCandidates = ['possessionPct', 'fieldGoalPct', 'threePointFieldGoalPct', 'freeThrowPct']
  const pctRings = (liveStats?.stats || [])
    .filter((s) => ringCandidates.includes(s.name))
    .slice(0, 3)

  return (
    <div
      className={`fixed inset-0 z-50 flex items-end justify-center bg-black/68 p-0 sm:items-center sm:p-4 ${closing ? 'gq-backdrop-out' : 'gq-backdrop-in'}`}
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`gq-scrollbar relative max-h-[84vh] w-full max-w-xl overflow-y-auto overflow-x-hidden rounded-t-[28px] border border-white/14 bg-gradient-to-b from-[#0E182B]/96 to-[#070D1B]/98 shadow-[0_-12px_48px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.12)] sm:max-h-[86vh] sm:rounded-[26px] ${closing ? 'gq-modal-out' : 'gq-modal-in'}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header compacto glass */}
        <div className="sticky top-0 z-20 border-b border-white/8 bg-[#0B1426]/92 px-4 pt-2.5 pb-2.5 backdrop-blur-md">
          <div className="mx-auto mb-2 h-1 w-9 rounded-full bg-white/20 sm:hidden" />
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2 text-white">
              <LeagueBadge liga={liga} size="md" />
              <span className="truncate text-[12.5px] font-bold tracking-tight">{liga}</span>
              {match?.horaVet && (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/10 bg-white/[0.06] px-2 py-0.5 font-mono-num text-[10px] font-medium text-slate-300">
                  <Clock className="h-2.5 w-2.5 text-[#38BDF8]" />
                  {match.horaVet.replace(' VET', '')}
                </span>
              )}
              {trampaInfo && (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-rose-400/30 bg-rose-500/15 px-2 py-0.5 text-[9.5px] font-bold text-rose-300">
                  <ShieldAlert className="h-2.5 w-2.5" />
                  Trampa
                </span>
              )}
            </div>
            <button
              onClick={handleClose}
              className="shrink-0 rounded-full border border-white/12 bg-white/[0.07] p-1 text-slate-200 transition hover:bg-white/15 active:scale-95"
              aria-label="Cerrar desglose"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Matchup Broadcast Stage con aura tipo estadio */}
          <div
            className="relative mt-2.5 overflow-hidden rounded-2xl border border-white/10 px-3 py-3"
            style={{
              background: isLightTheme
                ? `radial-gradient(ellipse 58% 120% at 8% 50%, ${homeGlow}22, transparent 62%), radial-gradient(ellipse 58% 120% at 92% 50%, ${awayGlow}22, transparent 62%), rgba(15,23,42,0.03)`
                : `radial-gradient(ellipse 58% 120% at 8% 50%, ${homeGlow}36, transparent 62%), radial-gradient(ellipse 58% 120% at 92% 50%, ${awayGlow}36, transparent 62%), rgba(255,255,255,0.035)`,
            }}
          >
            {/* Destello sutil tipo transmisión */}
            <div className="gq-beam-sweep pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-transparent via-white/[0.08] to-transparent" />

            <div className="relative z-10 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
              <div className="gq-hero-left flex min-w-0 items-center gap-2.5">
                <div className="relative shrink-0">
                  <TeamBadge team={local} size="md" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[12.5px] font-bold leading-tight text-white">{local?.nombre}</p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1">
                    {liveStats?.homeRank && (
                      <span className="rounded-md border border-white/10 bg-white/[0.05] px-1 font-mono-num text-[8.5px] font-bold text-[#7DD3FC]">
                        {liveStats.homeRank}
                      </span>
                    )}
                    {local?.record && <span className="font-mono-num text-[9.5px] text-slate-400">{local.record}</span>}
                    {match?.b2bLocal && <span className="rounded-full bg-rose-500/20 px-1.5 text-[8.5px] font-bold text-rose-300">B2B</span>}
                  </div>
                </div>
              </div>

              {liveStats?.live && (liveStats.live.state === 'in' || liveStats.live.state === 'post') && liveStats.live.scoreHome !== null && liveStats.live.scoreAway !== null ? (
                <div className="flex flex-col items-center px-1.5">
                  <div className="flex items-center gap-2 font-mono-num text-[25px] font-extrabold leading-none tracking-tight text-white">
                    <span>{liveStats.live.scoreHome}</span>
                    <span className="text-[13px] font-medium text-white/25">:</span>
                    <span>{liveStats.live.scoreAway}</span>
                  </div>
                  <span
                    className={`mt-1.5 inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                      liveStats.live.state === 'in'
                        ? 'border-[#38BDF8]/35 bg-[#00C8FF]/16 text-[#7DD3FC]'
                        : 'border-white/12 bg-white/8 text-slate-300'
                    }`}
                  >
                    {liveStats.live.state === 'in' && <span className="gq-live-dot h-1.5 w-1.5 rounded-full bg-[#38BDF8]" />}
                    {liveStats.live.detail || (liveStats.live.state === 'in' ? 'En vivo' : 'Final')}
                  </span>
                </div>
              ) : (
                <div className="flex flex-col items-center px-1.5">
                  <span className="rounded-full border border-white/12 bg-white/[0.06] px-2.5 py-1 text-[9.5px] font-extrabold uppercase tracking-[0.2em] text-slate-300">
                    vs
                  </span>
                </div>
              )}

              <div className="gq-hero-right flex min-w-0 items-center justify-end gap-2.5 text-right">
                <div className="min-w-0">
                  <p className="truncate text-[12.5px] font-bold leading-tight text-white">{visitante?.nombre}</p>
                  <div className="mt-0.5 flex flex-wrap items-center justify-end gap-1">
                    {match?.b2bVisita && <span className="rounded-full bg-rose-500/20 px-1.5 text-[8.5px] font-bold text-rose-300">B2B</span>}
                    {visitante?.record && <span className="font-mono-num text-[9.5px] text-slate-400">{visitante.record}</span>}
                    {liveStats?.awayRank && (
                      <span className="rounded-md border border-white/10 bg-white/[0.05] px-1 font-mono-num text-[8.5px] font-bold text-amber-300">
                        {liveStats.awayRank}
                      </span>
                    )}
                  </div>
                </div>
                <div className="relative shrink-0">
                  <TeamBadge team={visitante} size="md" />
                </div>
              </div>
            </div>

            {/* Pulso de forma (últimos 5) compacto en el hero */}
            {(formHome.length > 0 || formAway.length > 0) && (
              <div className="relative z-10 mt-2.5 flex items-center justify-between gap-2 border-t border-white/6 pt-2">
                <div className="flex items-center gap-1">
                  {formHome.slice(-5).map((r, i) => <FormOrb key={`fh-${i}`} r={r} />)}
                </div>
                <span className="text-[8.5px] font-bold uppercase tracking-[0.16em] text-slate-400">Forma reciente</span>
                <div className="flex items-center gap-1">
                  {formAway.slice(-5).map((r, i) => <FormOrb key={`fa-${i}`} r={r} />)}
                </div>
              </div>
            )}

            {/* Micro-barra de dominio en vivo */}
            {(() => {
              const dom = liveStats?.stats?.find((s) => s.name === 'possessionPct' || s.name === 'fieldGoalPct')
              if (!dom || (liveStats?.live?.state !== 'in' && liveStats?.live?.state !== 'post')) return null
              const hv = parseStatNum(dom.home)
              const av = parseStatNum(dom.away)
              if (hv === null || av === null || hv + av <= 0) return null
              const hp = (hv / (hv + av)) * 100
              return (
                <div className="relative z-10 mt-2 space-y-1">
                  <div className="flex items-center justify-between text-[9px] font-semibold uppercase tracking-wider text-slate-400">
                    <span className="font-mono-num text-[#7DD3FC]">{dom.home}%</span>
                    <span>Dominio · {dom.name === 'possessionPct' ? 'Posesión' : 'Efectividad TC'}</span>
                    <span className="font-mono-num text-amber-300">{dom.away}%</span>
                  </div>
                  <div className="flex h-1 w-full gap-0.5 overflow-hidden rounded-full bg-white/10">
                    <div className="gq-bar-grow rounded-l-full bg-gradient-to-r from-[#0284C7] to-[#38BDF8]" style={{ width: `${hp}%` }} />
                    <div className="gq-bar-grow-right rounded-r-full bg-gradient-to-r from-[#F59E0B] to-[#FBBF24]" style={{ width: `${100 - hp}%` }} />
                  </div>
                </div>
              )
            })()}
          </div>

          {/* Pestañas compactas pill glass con indicador deslizante */}
          <div className="relative mt-2.5 grid grid-cols-3 rounded-full border border-white/10 bg-white/[0.04] p-0.5">
            <div
              className="gq-seg-indicator pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 rounded-full bg-[#00C8FF]/22 ring-1 ring-[#38BDF8]/35"
              style={{
                width: 'calc((100% - 4px) / 3)',
                transform: `translateX(${activeTabIdx * 100}%)`,
              }}
            />
            {tabList.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => switchModalTab(t.id)}
                className={`relative z-10 rounded-full py-1 text-[11px] font-semibold transition-colors ${
                  modalTab === t.id ? 'text-[#7DD3FC]' : 'text-slate-400 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Contenido */}
        <div className="space-y-3 p-3.5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          {modalTab === 'resumen' && (
            <div className={modalTabExiting ? 'gq-fade-out space-y-2.5' : 'gq-fade-up space-y-2.5'}>
              {/* ESCENARIO CREATIVO: Duelo de Estrellas (solo aparece cuando ya cargaron ambas imágenes) */}
              {hasStarDuel && duelImgsReady && (
                <div
                  className="gq-player-rise relative overflow-hidden rounded-[22px] border border-white/10 p-3"
                  style={{
                    animationDuration: '0.88s',
                    background: isLightTheme
                      ? `linear-gradient(115deg, ${homeGlow}18 0%, rgba(255,255,255,0.65) 48%, ${awayGlow}18 100%)`
                      : `linear-gradient(115deg, ${homeGlow}26 0%, rgba(10,19,36,0.72) 48%, ${awayGlow}26 100%)`,
                  }}
                >
                  {/* Encabezado limpio con selector a ancho completo en español */}
                  <div className="relative z-10 mb-2.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-300">
                        <Sparkles className="h-3 w-3 text-[#38BDF8]" />
                        Duelo de figuras
                      </span>
                    </div>
                    {duelCats.length > 1 && (
                      <div
                        className="grid gap-1 rounded-full border border-white/10 bg-black/25 p-0.5"
                        style={{ gridTemplateColumns: `repeat(${duelCats.length}, minmax(0, 1fr))` }}
                      >
                        {duelCats.map((cat, idx) => {
                          const cLow = String(cat || '').toLowerCase()
                          const shortLabel =
                            cLow === 'puntos' ? 'PTS'
                              : cLow === 'rebotes' ? 'REB'
                                : cLow === 'asistencias' ? 'AST'
                                  : cLow.includes('tiros') || cLow.includes('shot') ? 'Tiros'
                                    : cLow.includes('pases') || cLow.includes('pass') ? 'Pases'
                                      : cLow.includes('defens') || cLow.includes('interven') || cLow.includes('tackle') ? 'Defensa'
                                        : cLow.includes('recupera') || cLow.includes('steal') ? 'Robos'
                                          : cat
                          return (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => setDuelIdx(idx)}
                              className={`whitespace-nowrap rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-wide transition ${
                                idx === safeDuelIdx
                                  ? 'bg-[#00C8FF]/22 text-[#7DD3FC] ring-1 ring-[#38BDF8]/35'
                                  : 'text-slate-400 hover:text-white'
                              }`}
                            >
                              {shortLabel}
                            </button>
                          )
                        })}
                      </div>
                    )}
                  </div>

                  {/* Escenario frente a frente con luz central */}
                  <div className="relative grid grid-cols-[minmax(0,1fr)_28px_minmax(0,1fr)] items-end gap-1">
                    {/* Jugador Local */}
                    <div key={`h-${activeCat}-${homeStar?.player}`} className="gq-hero-left flex flex-col items-center text-center">
                      <PlayerVisual
                        item={homeStar}
                        side="home"
                        size="hero"
                        isLight={isLightTheme}
                        teamColor={homeGlow}
                      />
                      <div className="mt-1.5 w-full rounded-xl border border-white/8 bg-black/20 px-2 py-2 backdrop-blur-sm">
                        <p className="truncate text-[11.5px] font-bold leading-tight text-white">{homeStar?.player || '—'}</p>
                        <div className="mt-1 flex items-baseline justify-center gap-1.5">
                          <span className="font-mono-num text-[18px] font-extrabold leading-none text-[#7DD3FC]">
                            {homeStar?.mainValue || homeStar?.value || '—'}
                          </span>
                          {homeStar?.subValue && (
                            <span className="truncate text-[8.5px] font-semibold uppercase tracking-wide text-slate-400">
                              {homeStar.subValue}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Columna central de energía */}
                    <div className="flex h-full flex-col items-center justify-center pb-9">
                      <div className="gq-center-pulse h-12 w-px bg-gradient-to-b from-transparent via-[#38BDF8]/80 to-transparent" />
                      <span className="my-1 inline-flex h-6 w-6 items-center justify-center rounded-full border border-white/14 bg-black/35 text-[#7DD3FC] backdrop-blur-sm">
                        <Zap className="h-3 w-3" />
                      </span>
                      <div className="gq-center-pulse h-10 w-px bg-gradient-to-b from-transparent via-amber-400/80 to-transparent" />
                    </div>

                    {/* Jugador Visitante */}
                    <div key={`a-${activeCat}-${awayStar?.player}`} className="gq-hero-right flex flex-col items-center text-center">
                      <PlayerVisual
                        item={awayStar}
                        side="away"
                        size="hero"
                        isLight={isLightTheme}
                        teamColor={awayGlow}
                      />
                      <div className="mt-1.5 w-full rounded-xl border border-white/8 bg-black/20 px-2 py-2 backdrop-blur-sm">
                        <p className="truncate text-[11.5px] font-bold leading-tight text-white">{awayStar?.player || '—'}</p>
                        <div className="mt-1 flex items-baseline justify-center gap-1.5">
                          <span className="font-mono-num text-[18px] font-extrabold leading-none text-amber-300">
                            {awayStar?.mainValue || awayStar?.value || '—'}
                          </span>
                          {awayStar?.subValue && (
                            <span className="truncate text-[8.5px] font-semibold uppercase tracking-wide text-slate-400">
                              {awayStar.subValue}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {liveStats?.keyEvents?.length > 0 && (
                <div className="gq-fade-up rounded-2xl border border-white/8 bg-white/[0.035] p-3">
                  <div className="mb-2 flex items-center justify-between text-[9.5px] font-bold uppercase tracking-wider text-slate-400">
                    <span>Impacto del partido</span>
                    <span className="font-mono-num text-slate-500">{liveStats.keyEvents.length} {liveStats.keyEvents.length === 1 ? 'evento' : 'eventos'}</span>
                  </div>
                  <div className="space-y-1.5">
                    {liveStats.keyEvents.map((ev, i) => {
                      const isRed = ev.kind === 'red'
                      const isAway = ev.side === 'away'
                      return (
                        <div
                          key={`${ev.minute}-${ev.player}-${i}`}
                          style={{ animationDelay: `${Math.min(i * 45, 220)}ms` }}
                          className={`gq-fade-up flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 ${
                            isRed
                              ? 'border-rose-400/25 bg-rose-500/[0.09]'
                              : isAway
                                ? 'border-amber-400/20 bg-amber-500/[0.06]'
                                : 'border-emerald-400/20 bg-emerald-500/[0.06]'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              className={`font-mono-num shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                                isRed
                                  ? 'bg-rose-500/20 text-rose-300'
                                  : isAway
                                    ? 'bg-amber-500/20 text-amber-300'
                                    : 'bg-emerald-500/20 text-emerald-300'
                              }`}
                            >
                              {ev.minute || '—'}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-[12px] font-bold leading-tight text-white">
                                {isRed ? '🟥 ' : '⚽ '}
                                {ev.player}
                              </p>
                              <p className="truncate text-[10px] text-slate-300/85">
                                {ev.label}{ev.teamName ? ` · ${ev.teamName}` : ''}
                              </p>
                            </div>
                          </div>
                          <span className="shrink-0 rounded-full border border-white/10 bg-black/25 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-slate-300">
                            {ev.side === 'home' ? 'Local' : ev.side === 'away' ? 'Visita' : ev.label}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {liveStats?.live?.periods?.length > 0 && (
                liveStats.live.periods.length <= 2 ? (
                  <div className="gq-fade-up flex items-center justify-between gap-2 rounded-2xl border border-white/8 bg-white/[0.035] px-3 py-2">
                    <span className="shrink-0 text-[9.5px] font-bold uppercase tracking-wider text-slate-400">
                      Parciales
                    </span>
                    <div className="flex items-center gap-1.5">
                      {liveStats.live.periods.map((pd) => (
                        <span
                          key={pd.label}
                          className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-black/25 px-2.5 py-0.5 text-[10.5px]"
                        >
                          <span className="font-semibold text-slate-400">{pd.label}</span>
                          <span className="font-mono-num font-bold text-white">{pd.home}-{pd.away}</span>
                        </span>
                      ))}
                    </div>
                    <span className="shrink-0 text-[9px] font-semibold uppercase tracking-wider text-slate-400">
                      {liveStats.live.state === 'in' ? 'Auto 30s' : 'Final'}
                    </span>
                  </div>
                ) : (
                  <div className="gq-fade-up rounded-2xl border border-white/8 bg-white/[0.035] px-3 py-2">
                    <div className="flex items-center justify-between text-[9.5px] font-bold uppercase tracking-wider text-slate-400">
                      <span>Parciales</span>
                      <span>{liveStats.live.state === 'in' ? 'En vivo · auto 30s' : 'Final'}</span>
                    </div>
                    <div className="mt-1.5 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${liveStats.live.periods.length}, minmax(0, 1fr))` }}>
                      {liveStats.live.periods.map((pd) => (
                        <div key={pd.label} className="rounded-xl border border-white/6 bg-black/25 px-1.5 py-1 text-center">
                          <p className="text-[9px] font-semibold text-slate-400">{pd.label}</p>
                          <p className="font-mono-num text-[11px] font-bold text-white">{pd.home}-{pd.away}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )
              )}

              {trampaInfo && (
                <div className="rounded-2xl border border-rose-400/25 bg-rose-500/[0.08] p-3">
                  <p className="flex items-center gap-1.5 text-[11px] font-bold text-rose-300">
                    <ShieldAlert className="h-3.5 w-3.5" /> No Tocar · Trampa
                  </p>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-slate-200">{trampaInfo.motivo}</p>
                </div>
              )}

              {picks.length > 0 && (
                <div className="space-y-2">
                  {picks.map((p, idx) => {
                    const light = getTrafficLight(p.probabilidad)
                    return (
                      <div key={`${p.boleto}-${idx}`} className="space-y-2 rounded-2xl border border-white/8 bg-white/[0.035] p-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className={`truncate text-[10.5px] font-bold ${p.color}`}>{p.boleto}</span>
                          <span className={`shrink-0 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono-num text-[10px] font-bold ${light.bg} ${light.border} ${light.text}`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${light.dot}`} />{p.probabilidad}%
                          </span>
                        </div>
                        <p className="text-[13.5px] font-bold leading-snug text-white">{p.mercado}</p>
                        <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
                          <div className="gq-bar-grow h-full rounded-full" style={{ width: `${Math.min(100, Math.max(5, p.probabilidad))}%`, backgroundColor: light.color }} />
                        </div>
                        {p.nota && <p className="text-[11.5px] leading-relaxed text-slate-300">{p.nota}</p>}
                        {p.riesgo && (
                          <p className="rounded-xl border border-amber-400/20 bg-amber-500/[0.07] px-2.5 py-1.5 text-[11px] leading-snug text-amber-100/90">
                            <strong className="text-amber-300">Riesgo:</strong> {p.riesgo}
                          </p>
                        )}
                        {p.edge && (
                          <p className="rounded-xl border border-emerald-400/20 bg-emerald-500/[0.07] px-2.5 py-1.5 text-[11px] leading-snug text-emerald-100/90">
                            <strong className="text-emerald-300">Edge:</strong> {p.edge}
                          </p>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}

              {/* Resumen ejecutivo: Proyección, Línea de referencia y Pulso de equipos */}
              {(liveStats?.predictor || liveStats?.odds || match?.linea) && (
                <div className="grid gap-2 sm:grid-cols-2">
                  {liveStats?.predictor && (
                    <div className="rounded-2xl border border-white/8 bg-white/[0.035] p-3">
                      <div className="mb-1.5 flex items-center justify-between text-[9.5px] font-bold uppercase tracking-wider text-slate-400">
                        <span>Probabilidad modelo</span>
                        <span className="font-mono-num text-[#7DD3FC]">
                          {liveStats.predictor.home >= liveStats.predictor.away ? local?.corto : visitante?.corto} fav.
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11.5px] font-bold">
                        <span className="font-mono-num text-[#7DD3FC]">{local?.corto} {liveStats.predictor.home.toFixed(0)}%</span>
                        <span className="font-mono-num text-amber-300">{liveStats.predictor.away.toFixed(0)}% {visitante?.corto}</span>
                      </div>
                      <div className="mt-1.5 flex h-1.5 w-full gap-0.5 overflow-hidden rounded-full bg-white/10">
                        <div className="gq-bar-grow rounded-l-full bg-gradient-to-r from-[#0284C7] to-[#38BDF8]" style={{ width: `${liveStats.predictor.home}%` }} />
                        <div className="gq-bar-grow-right rounded-r-full bg-gradient-to-r from-[#F59E0B] to-[#FBBF24]" style={{ width: `${liveStats.predictor.away}%` }} />
                      </div>
                    </div>
                  )}

                  {(liveStats?.odds || match?.linea) && (
                    <div className="rounded-2xl border border-white/8 bg-white/[0.035] p-3">
                      <div className="mb-1.5 flex items-center justify-between text-[9.5px] font-bold uppercase tracking-wider text-slate-400">
                        <span>Línea de referencia</span>
                        <span className="text-[9px] text-slate-500">Mercado</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {liveStats?.odds?.details && (
                          <span className="rounded-lg border border-white/10 bg-black/20 px-2 py-1 font-mono-num text-[11px] font-bold text-white">
                            {liveStats.odds.details}
                          </span>
                        )}
                        {liveStats?.odds?.overUnder !== null && liveStats?.odds?.overUnder !== undefined && (
                          <span className="rounded-lg border border-white/10 bg-black/20 px-2 py-1 font-mono-num text-[11px] font-bold text-[#7DD3FC]">
                            O/U {liveStats.odds.overUnder}
                          </span>
                        )}
                        {!liveStats?.odds?.details && !liveStats?.odds?.overUnder && match?.linea && (
                          <span className="rounded-lg border border-white/10 bg-black/20 px-2 py-1 font-mono-num text-[11px] font-bold text-white">
                            {match.linea}
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Vista rápida de comparativa + acceso directo a Stats */}
              {(() => {
                const previewRows = buildStatsWithAverages(match, liveStats, local, visitante).slice(0, 3)
                if (previewRows.length === 0) return null
                return (
                  <div className="space-y-2 rounded-2xl border border-white/8 bg-white/[0.035] p-3">
                    <div className="flex items-center justify-between">
                      <p className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400">
                        Claves del duelo
                      </p>
                      <button
                        type="button"
                        onClick={() => switchModalTab('stats')}
                        className="text-[10px] font-bold text-[#7DD3FC] transition hover:opacity-80"
                      >
                        Ver todas →
                      </button>
                    </div>
                    {previewRows.map((st) => {
                      const hVal = parseStatNum(st.home)
                      const aVal = parseStatNum(st.away)
                      const sum = hVal !== null && aVal !== null && hVal + aVal > 0 ? hVal + aVal : null
                      const hPct = sum ? (hVal / sum) * 100 : 50
                      const aPct = sum ? (aVal / sum) * 100 : 50
                      return (
                        <div key={`prev-${st.name}`} className="space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-mono-num font-bold text-[#7DD3FC]">{st.home}</span>
                            <span className="text-[10px] font-medium text-slate-400">{st.label}</span>
                            <span className="font-mono-num font-bold text-amber-300">{st.away}</span>
                          </div>
                          {sum !== null && (
                            <div className="relative flex h-1 w-full gap-0.5 overflow-hidden rounded-full bg-white/8">
                              <div className="rounded-l-full bg-gradient-to-r from-[#0284C7]/60 to-[#38BDF8]" style={{ width: `${hPct}%` }} />
                              <div className="rounded-r-full bg-gradient-to-r from-[#F59E0B] to-[#D97706]/60" style={{ width: `${aPct}%` }} />
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )
              })()}

              {/* Balance general y racha de ambos equipos */}
              {(liveStats?.homeRecords?.length > 0 || liveStats?.awayRecords?.length > 0 || liveStats?.lastFive?.length > 0) && (
                <div className="grid grid-cols-2 gap-2">
                  {[
                    {
                      side: 'home',
                      team: local?.nombre || 'Local',
                      rank: liveStats?.homeRank,
                      records: liveStats?.homeRecords || [],
                      last: liveStats?.lastFive?.find((g) => g.team?.toLowerCase().includes((local?.nombre || '').toLowerCase().split(' ')[0])) || liveStats?.lastFive?.[0],
                    },
                    {
                      side: 'away',
                      team: visitante?.nombre || 'Visita',
                      rank: liveStats?.awayRank,
                      records: liveStats?.awayRecords || [],
                      last: liveStats?.lastFive?.find((g) => g.team?.toLowerCase().includes((visitante?.nombre || '').toLowerCase().split(' ')[0])) || (liveStats?.lastFive?.length > 1 ? liveStats.lastFive[1] : null),
                    },
                  ].map((col) => (
                    <div key={col.side} className="rounded-2xl border border-white/8 bg-white/[0.035] p-2.5">
                      <div className="flex items-center justify-between gap-1">
                        <p className="truncate text-[10.5px] font-bold text-white">{col.team}</p>
                        {col.rank && (
                          <span className={`font-mono-num text-[9.5px] font-bold ${col.side === 'away' ? 'text-amber-300' : 'text-[#7DD3FC]'}`}>
                            {col.rank}
                          </span>
                        )}
                      </div>
                      {col.records.length > 0 && (
                        <p className="mt-1 font-mono-num text-[10px] text-slate-400">
                          {col.records.slice(0, 2).join(' · ')}
                        </p>
                      )}
                      {col.last?.games?.length > 0 && (
                        <div className="mt-1.5 flex items-center gap-1">
                          {col.last.games.slice(0, 5).map((g, i) => (
                            <ResultPill key={`${col.side}-rf-${i}`} r={g.result} />
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {rules.map((r) => (
                  <span key={r.label} className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-semibold ${TONE_MAP[r.tone] || TONE_MAP.cyan}`}>
                    <CheckCircle2 className="h-3 w-3 shrink-0" />{r.label}
                  </span>
                ))}
              </div>

              {(match?.contexto || liveStats?.venue) && (
                <div className="flex items-center gap-1.5 px-1 text-[10.5px] text-slate-400">
                  <MapPin className="h-3 w-3 shrink-0 text-[#38BDF8]/80" />
                  <span className="truncate">{liveStats?.venue || match?.contexto}</span>
                </div>
              )}
            </div>
          )}

          {modalTab === 'stats' && (
            <div className={modalTabExiting ? 'gq-fade-out space-y-2.5' : 'gq-fade-up space-y-2.5'}>
              {statsLoading ? (
                <div className="space-y-2.5 rounded-2xl border border-white/8 bg-white/[0.035] p-3.5">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[#7DD3FC]">
                    <span className="inline-flex items-center gap-2"><Loader2 className="h-3.5 w-3.5 animate-spin" />Cargando métricas…</span>
                    <span className="font-mono-num text-[9.5px] uppercase text-slate-400">DATA</span>
                  </div>
                  <div className="relative h-1 w-full overflow-hidden rounded-full bg-white/10">
                    <div className="gq-scan-bar h-full w-2/5 rounded-full bg-gradient-to-r from-transparent via-[#38BDF8] to-transparent" />
                  </div>
                  <div className="gq-skeleton h-6 rounded-xl" />
                  <div className="gq-skeleton h-6 rounded-xl" />
                </div>
              ) : liveStats ? (
                <>
                  {/* Arco radial dual de probabilidad */}
                  {liveStats.predictor && (
                    <DualArcGauge
                      homePct={liveStats.predictor.home}
                      awayPct={liveStats.predictor.away}
                      homeLabel={local?.corto || 'LOC'}
                      awayLabel={visitante?.corto || 'VIS'}
                      homeColor={isLightTheme ? '#0284C7' : '#38BDF8'}
                      awayColor="#F59E0B"
                      isLight={isLightTheme}
                    />
                  )}

                  {/* Anillos bento de porcentajes clave */}
                  {pctRings.length > 0 && (
                    <div className={`grid gap-2 ${pctRings.length === 1 ? 'grid-cols-1' : pctRings.length === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
                      {pctRings.map((s) => (
                        <MiniCompareRing
                          key={s.name}
                          label={s.label}
                          homeVal={s.home}
                          awayVal={s.away}
                          homeColor={isLightTheme ? '#0284C7' : '#38BDF8'}
                          awayColor="#F59E0B"
                          isLight={isLightTheme}
                        />
                      ))}
                    </div>
                  )}

                  {/* Barras espejo con eje central 50/50 */}
                  {(() => {
                    const statsRows = buildStatsWithAverages(match, liveStats, local, visitante)
                    if (statsRows.length === 0) return null
                    return (
                      <div className="space-y-2.5 rounded-2xl border border-white/8 bg-white/[0.035] p-3">
                        <div className="flex items-center justify-between">
                          <p className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400">
                            {liveStats?.live?.state === 'in' ? 'Estadísticas en vivo' : liveStats?.live?.state === 'post' ? 'Estadísticas finales' : 'Comparativa y promedios'}
                          </p>
                          {liveStats?.live?.state === 'in' && (
                            <span className="inline-flex items-center gap-1 text-[9.5px] font-semibold text-[#7DD3FC]">
                              <span className="gq-live-dot h-1.5 w-1.5 rounded-full bg-[#38BDF8]" />
                              auto 30s
                            </span>
                          )}
                        </div>
                        {statsRows.map((st, idx) => {
                          const hVal = parseStatNum(st.home)
                          const aVal = parseStatNum(st.away)
                          const sum = hVal !== null && aVal !== null && hVal + aVal > 0 ? hVal + aVal : null
                          const hPct = sum ? (hVal / sum) * 100 : 50
                          const aPct = sum ? (aVal / sum) * 100 : 50
                          const homeLeads = hVal !== null && aVal !== null && hVal > aVal
                          const awayLeads = hVal !== null && aVal !== null && aVal > hVal
                          const delay = `${Math.min(idx * 40, 260)}ms`
                          return (
                            <div key={st.name} className="space-y-1">
                              <div className="flex items-center justify-between text-[11px]">
                                <span className={`font-mono-num ${homeLeads ? 'font-extrabold text-[#7DD3FC]' : 'font-semibold text-slate-400'}`}>{st.home}</span>
                                <span className="text-[10px] font-medium text-slate-400">{st.label}</span>
                                <span className={`font-mono-num ${awayLeads ? 'font-extrabold text-amber-300' : 'font-semibold text-slate-400'}`}>{st.away}</span>
                              </div>
                              {sum !== null && (
                                <div className="relative flex h-1.5 w-full gap-0.5 overflow-hidden rounded-full bg-white/8">
                                  <div
                                    className="gq-bar-grow rounded-l-full bg-gradient-to-r from-[#0284C7]/60 to-[#38BDF8]"
                                    style={{ width: `${hPct}%`, animationDelay: delay }}
                                  />
                                  <div
                                    className="gq-bar-grow-right rounded-r-full bg-gradient-to-r from-[#F59E0B] to-[#D97706]/60"
                                    style={{ width: `${aPct}%`, animationDelay: delay }}
                                  />
                                  <span className="pointer-events-none absolute top-0 bottom-0 left-1/2 w-px -translate-x-1/2 bg-white/25" />
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    )
                  })()}

                  {liveStats?.leaders?.length > 0 && (
                    <div className="grid gap-2 sm:grid-cols-2">
                      {liveStats.leaders.map((group) => {
                        const isAway = group.side === 'away'
                        return (
                          <div key={group.team} className="rounded-2xl border border-white/8 bg-white/[0.035] p-3">
                            <p className="mb-2 flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wide text-slate-200">
                              <Trophy className="h-3 w-3 text-amber-400" /> {group.team}
                            </p>
                            <div className="space-y-1.5">
                              {group.items.map((item, i) => (
                                <div
                                  key={`${group.team}-l-${i}`}
                                  style={{ animationDelay: `${i * 55}ms` }}
                                  className="gq-player-rise flex items-center gap-2 rounded-xl border border-white/6 bg-black/20 p-1.5"
                                >
                                  <PlayerVisual item={item} side={isAway ? 'away' : 'home'} size="sm" isLight={isLightTheme} />
                                  <div className="min-w-0 flex-1">
                                    <p className="truncate text-[10.5px] font-bold leading-tight text-white">{item.player}</p>
                                    <p className="truncate text-[9px] text-slate-400">{item.category}</p>
                                  </div>
                                  <div className="shrink-0 text-right">
                                    <p className={`font-mono-num text-[12px] font-extrabold leading-none ${isAway ? 'text-amber-300' : 'text-[#7DD3FC]'}`}>
                                      {item.mainValue || item.value}
                                    </p>
                                    {item.subValue && (
                                      <p className="mt-0.5 text-[8.5px] font-semibold uppercase text-slate-400">{item.subValue}</p>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}

                  {liveStats.lastFive.length > 0 && (
                    <div className="grid gap-2 sm:grid-cols-2">
                      {liveStats.lastFive.map((group) => (
                        <div key={group.team} className="rounded-2xl border border-white/8 bg-white/[0.035] p-2.5">
                          <div className="mb-1.5 flex items-center justify-between">
                            <p className="text-[10.5px] font-bold text-slate-200">{group.team}</p>
                            <div className="flex gap-1">
                              {group.games.map((g, i) => <ResultPill key={`${group.team}-p-${i}`} r={g.result} />)}
                            </div>
                          </div>
                          <div className="space-y-1">
                            {group.games.slice(0, 3).map((g, i) => (
                              <div key={`${group.team}-${i}`} className="flex items-center justify-between text-[10.5px] text-slate-400">
                                <span>{g.homeAway === 'V' ? '@' : 'vs'} {g.opponent}</span>
                                <span className="font-mono-num font-semibold text-slate-200">{g.score}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {!liveStats.predictor && liveStats.stats.length === 0 && liveStats.lastFive.length === 0 && !liveStats.leaders?.length && (
                    <p className="rounded-2xl border border-white/8 bg-white/[0.03] px-4 py-5 text-center text-xs text-slate-400">
                      <Activity className="mx-auto mb-1 h-4 w-4 text-slate-500" />
                      Sin estadísticas extendidas disponibles.
                    </p>
                  )}
                </>
              ) : (
                <p className="rounded-2xl border border-white/8 bg-white/[0.03] px-4 py-5 text-center text-xs text-slate-400">
                  No hay estadísticas extendidas disponibles.
                </p>
              )}
            </div>
          )}

          {modalTab === 'bajas' && (
            <div className={modalTabExiting ? 'gq-fade-out space-y-2.5' : 'gq-fade-up space-y-2.5'}>
              {statsLoading ? (
                <div className="space-y-2 rounded-2xl border border-white/8 bg-white/[0.035] p-3.5">
                  <div className="gq-skeleton h-6 rounded-xl" />
                  <div className="gq-skeleton h-6 rounded-xl" />
                </div>
              ) : (
                <>
                  {liveStats?.injuries?.length > 0 ? (
                    <div className="rounded-2xl border border-amber-400/20 bg-amber-500/[0.07] p-3">
                      <p className="mb-2 flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wide text-amber-300">
                        <HeartPulse className="h-3.5 w-3.5" /> Bajas reportadas
                      </p>
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        {liveStats.injuries.map((group) => (
                          <div key={group.team}>
                            <p className="mb-1.5 text-[10.5px] font-bold text-white">{group.team}</p>
                            <ul className="space-y-1.5 text-[10.5px] text-slate-300">
                              {group.items.map((it, i) => (
                                <li key={`${group.team}-inj-${i}`} className="flex items-center gap-2 rounded-xl border border-white/6 bg-black/15 px-2 py-1.5">
                                  {it.headshot && (
                                    <PlayerVisual item={it} side={group.side === 'away' ? 'away' : 'home'} size="sm" isLight={isLightTheme} />
                                  )}
                                  <div className="min-w-0 flex-1">
                                    <p className="truncate font-semibold leading-tight text-white">{it.name}</p>
                                    <p className="mt-0.5 flex items-center gap-1 truncate text-[9.5px] text-amber-300">
                                      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${it.status === 'Baja' || it.status === 'Lesionado' ? 'bg-rose-400' : 'bg-amber-400'}`} />
                                      {it.status}{it.position ? ` · ${it.position}` : ''}
                                    </p>
                                  </div>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <p className="rounded-2xl border border-white/8 bg-white/[0.03] px-4 py-4 text-center text-xs text-slate-400">
                      Sin bajas reportadas por ahora.
                    </p>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
