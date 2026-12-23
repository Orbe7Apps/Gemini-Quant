import React, { useEffect, useState, useRef } from 'react'
import {
  X,
  ShieldAlert,
  Clock,
  MapPin,
  CheckCircle2,
  Activity,
  HeartPulse,
  Trophy,
  Loader2,
  Sparkles,
  ChevronRight,
} from 'lucide-react'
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
  cyan: 'aq-pill text-[#7DD3FC]',
  emerald: 'aq-pill text-emerald-300',
  amber: 'aq-pill text-amber-300',
  rose: 'border border-rose-400/25 bg-rose-500/[0.09] text-rose-300',
}

function ResultPill({ r }) {
  const cls = r === 'G'
    ? 'bg-emerald-500/16 text-emerald-300 border-emerald-400/28'
    : r === 'P'
      ? 'bg-rose-500/16 text-rose-300 border-rose-400/28'
      : 'bg-amber-500/16 text-amber-300 border-amber-400/28'
  return (
    <span className={`inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-md border font-mono-num text-[9px] font-bold ${cls}`}>
      {r}
    </span>
  )
}

function FormOrb({ r }) {
  const bg = r === 'G'
    ? 'bg-emerald-400'
    : r === 'P'
      ? 'bg-rose-400'
      : 'bg-amber-400'
  return (
    <span
      title={r === 'G' ? 'Victoria' : r === 'P' ? 'Derrota' : 'Empate'}
      className={`h-[7px] w-[7px] rounded-full ${bg}`}
    />
  )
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
      <div className="relative flex h-[96px] w-full items-end justify-center pt-1.5">
        <div
          className="pointer-events-none absolute inset-x-3 bottom-0 h-16 rounded-full blur-2xl opacity-25"
          style={{ background: `radial-gradient(ellipse 68% 65% at 50% 65%, ${glow}, transparent 75%)` }}
        />
        {src && !failed ? (
          <img
            src={src}
            alt={item?.fullName || item?.player || 'Jugador'}
            loading="eager"
            decoding="async"
            onError={() => setFailed(true)}
            draggable={false}
            className={`relative z-10 select-none drop-shadow-[0_8px_16px_rgba(0,0,0,0.35)] ${
              isHeadshot
                ? 'h-[92px] w-auto max-w-full object-contain object-bottom'
                : 'mb-1 h-[76px] w-auto max-w-full object-contain object-center'
            }`}
          />
        ) : (
          <div
            className="relative z-10 mb-2 flex h-14 w-14 items-center justify-center rounded-full border font-mono-num text-[15px] font-bold text-white"
            style={{
              borderColor: `${glow}55`,
              background: `radial-gradient(circle at 30% 25%, ${glow}38, rgba(12,18,30,0.8))`,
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
        borderColor: 'rgba(var(--gq-accent-rgb), 0.28)',
        background: 'radial-gradient(circle at 50% 85%, rgba(var(--gq-accent-rgb), 0.14), rgba(255,255,255,0.02) 72%)',
      }
    : {
        borderColor: 'rgba(245, 158, 11, 0.28)',
        background: 'radial-gradient(circle at 50% 85%, rgba(245, 158, 11, 0.14), rgba(255,255,255,0.02) 72%)',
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
  const trackColor = isLight ? 'rgba(15,23,42,0.09)' : 'rgba(255,255,255,0.09)'
  const [drawn, setDrawn] = React.useState(false)

  React.useEffect(() => {
    const id = window.requestAnimationFrame(() => setDrawn(true))
    return () => window.cancelAnimationFrame(id)
  }, [])

  return (
    <div className="aq-surface relative overflow-hidden rounded-[22px] px-4 pt-3.5 pb-3">
      <div className="flex items-center justify-between text-[10.5px] font-semibold tracking-tight text-slate-400">
        <span className="font-mono-num font-bold text-[#7DD3FC]">{homeLabel}</span>
        <span className="text-[11px] font-semibold text-slate-300">Proyección del duelo</span>
        <span className="font-mono-num font-bold text-amber-300">{awayLabel}</span>
      </div>
      <div className="relative mx-auto mt-1.5 flex h-[84px] w-[206px] items-end justify-center">
        <svg viewBox="0 0 200 106" className="h-full w-full overflow-visible">
          <path
            d="M 18 96 A 82 82 0 0 1 182 96"
            fill="none"
            stroke={trackColor}
            strokeWidth="10"
            strokeLinecap="round"
            pathLength="100"
          />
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
          <span className="font-mono-num text-[22px] font-extrabold leading-none tracking-tight text-[#7DD3FC]">
            {hp.toFixed(0)}<span className="text-[11px] font-bold opacity-80">%</span>
          </span>
          <span className="text-[11px] font-semibold text-slate-500">·</span>
          <span className="font-mono-num text-[22px] font-extrabold leading-none tracking-tight text-amber-300">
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
  const trackColor = isLight ? 'rgba(15,23,42,0.09)' : 'rgba(255,255,255,0.09)'
  return (
    <div className="aq-surface flex flex-col items-center rounded-[20px] px-2.5 py-3 text-center">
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
            opacity="0.82"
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
        <div className="absolute inset-0 flex items-center justify-center font-mono-num text-[10px] font-extrabold text-white">
          {homeVal}
        </div>
      </div>
      <p className="mt-1.5 max-w-full truncate text-[10px] font-medium text-slate-400">{label}</p>
      <p className="font-mono-num text-[10px] font-bold text-amber-300">vs {awayVal}</p>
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
  const [scrolledPastHero, setScrolledPastHero] = useState(false)
  const sheetRef = useRef(null)
  const closeTimerRef = useRef(null)
  const tabTimerRef = useRef(null)
  const closeMs = motion === 'reducida' ? 20 : motion === 'rapida' ? 165 : 295

  useEffect(() => () => {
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
    const dur = motion === 'reducida' ? 10 : 130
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
      setScrolledPastHero(false)
      if (sheetRef.current) sheetRef.current.scrollTop = 0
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
        }, 320)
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
  const totalInjuries = (liveStats?.injuries || []).reduce((acc, g) => acc + (g.items?.length || 0), 0)
  const tabList = [
    { id: 'resumen', label: 'Resumen', badge: picks.length > 0 ? picks.length : null },
    { id: 'stats', label: 'Stats', badge: null },
    { id: 'bajas', label: 'Bajas', badge: totalInjuries > 0 ? totalInjuries : null },
  ]
  const activeTabIdx = Math.max(0, tabList.findIndex((t) => t.id === modalTab))
  const homeGlow = safeGlowColor(local?.color, '#00C8FF')
  const awayGlow = safeGlowColor(visitante?.color, '#F59E0B')

  const formHome = liveStats?.formLocal || []
  const formAway = liveStats?.formVisita || []

  const hasLiveScore =
    Boolean(liveStats?.live) &&
    (liveStats.live.state === 'in' || liveStats.live.state === 'post') &&
    liveStats.live.scoreHome !== null &&
    liveStats.live.scoreAway !== null

  // Métricas porcentuales rápidas para los anillos en Stats
  const ringCandidates = ['possessionPct', 'fieldGoalPct', 'threePointFieldGoalPct', 'freeThrowPct']
  const pctRings = (liveStats?.stats || [])
    .filter((s) => ringCandidates.includes(s.name))
    .slice(0, 3)

  const handleSheetScroll = (e) => {
    const next = e.currentTarget.scrollTop > 118
    if (next !== scrolledPastHero) setScrolledPastHero(next)
  }

  return (
    <div
      className={`fixed inset-0 z-50 flex items-end justify-center bg-black/62 p-0 backdrop-blur-[6px] sm:items-center sm:p-5 ${closing ? 'gq-backdrop-out' : 'gq-backdrop-in'}`}
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        ref={sheetRef}
        onScroll={handleSheetScroll}
        className={`aq-sheet gq-scrollbar relative max-h-[88vh] w-full max-w-[560px] overflow-y-auto overflow-x-hidden rounded-t-[30px] sm:max-h-[88vh] sm:rounded-[30px] ${closing ? 'gq-modal-out' : 'gq-modal-in'}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Barra superior minimalista fija (estilo iOS Large-Title Sheet) */}
        <div className="aq-sheet-nav sticky top-0 z-30 px-4 pt-2.5 pb-2.5">
          {/* Grabber táctil móvil */}
          <div className="mx-auto mb-2.5 h-[4px] w-9 rounded-full bg-white/20 sm:hidden" />

          <div className="flex items-center justify-between gap-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <LeagueBadge liga={liga} size="md" />
              {trampaInfo && <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-rose-400" />}
              <span className="truncate text-[12.5px] font-semibold tracking-tight text-white">
                {liga}
              </span>
              {match?.horaVet && !scrolledPastHero && (
                <span className="aq-pill inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 font-mono-num text-[10.5px] font-medium text-slate-300">
                  <Clock className="h-2.5 w-2.5 text-[#38BDF8]" />
                  {match.horaVet.replace(' VET', '')}
                </span>
              )}
            </div>

            {/* Mini marcador dinámico estilo Dynamic Island al desplazarse */}
            {scrolledPastHero && (
              <div className="aq-pill gq-fade-up inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono-num text-[11px] font-bold text-white">
                <span>{local?.corto || local?.nombre?.slice(0, 3)}</span>
                {hasLiveScore ? (
                  <span className="text-[#7DD3FC]">
                    {liveStats.live.scoreHome}–{liveStats.live.scoreAway}
                  </span>
                ) : (
                  <span className="text-[9.5px] font-semibold uppercase text-slate-400">vs</span>
                )}
                <span>{visitante?.corto || visitante?.nombre?.slice(0, 3)}</span>
              </div>
            )}

            <button
              onClick={handleClose}
              className="aq-pill flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-300 transition hover:opacity-80 active:scale-92"
              aria-label="Cerrar desglose"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Hero Apple Sports: respirado, limpio, con difusión ambiental sutil */}
        <div
          className="relative overflow-hidden border-b aq-hairline px-5 pt-5 pb-4"
          style={{
            background: isLightTheme
              ? `radial-gradient(ellipse 52% 95% at 12% 35%, ${homeGlow}1C, transparent 68%), radial-gradient(ellipse 52% 95% at 88% 35%, ${awayGlow}1C, transparent 68%)`
              : `radial-gradient(ellipse 52% 95% at 12% 35%, ${homeGlow}2A, transparent 68%), radial-gradient(ellipse 52% 95% at 88% 35%, ${awayGlow}2A, transparent 68%)`,
          }}
        >
          <div className="relative z-10 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
            {/* Local */}
            <div className="gq-hero-left flex flex-col items-center text-center">
              <div className="relative flex h-14 w-14 items-center justify-center rounded-[20px] aq-surface p-2">
                <TeamBadge team={local} size="md" />
              </div>
              <p className="mt-2.5 max-w-full truncate text-[14px] font-bold tracking-tight text-white">
                {local?.nombre}
              </p>
              <div className="mt-1 flex flex-wrap items-center justify-center gap-1">
                {liveStats?.homeRank && (
                  <span className="aq-pill rounded-md px-1.5 py-0.5 font-mono-num text-[9.5px] font-bold text-[#7DD3FC]">
                    {liveStats.homeRank}
                  </span>
                )}
                {local?.record && (
                  <span className="font-mono-num text-[10.5px] font-medium text-slate-400">
                    {local.record}
                  </span>
                )}
                {match?.b2bLocal && (
                  <span className="rounded-full bg-rose-500/18 px-1.5 py-0.5 text-[9px] font-bold text-rose-300">
                    B2B
                  </span>
                )}
              </div>
            </div>

            {/* Centro: Marcador o VS */}
            <div className="flex flex-col items-center justify-center px-1 text-center">
              {hasLiveScore ? (
                <>
                  <div className="flex items-center gap-2 font-mono-num text-[30px] font-extrabold leading-none tracking-[-0.03em] text-white sm:text-[34px]">
                    <span>{liveStats.live.scoreHome}</span>
                    <span className="text-[16px] font-normal text-slate-500">·</span>
                    <span>{liveStats.live.scoreAway}</span>
                  </div>
                  <span
                    className={`mt-2 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10px] font-semibold tracking-wide ${
                      liveStats.live.state === 'in'
                        ? 'border border-[#38BDF8]/30 bg-[#00C8FF]/14 text-[#7DD3FC]'
                        : 'aq-pill text-slate-300'
                    }`}
                  >
                    {liveStats.live.state === 'in' && (
                      <span className="gq-live-dot h-1.5 w-1.5 rounded-full bg-[#38BDF8]" />
                    )}
                    {liveStats.live.detail || (liveStats.live.state === 'in' ? 'En vivo' : 'Final')}
                  </span>
                </>
              ) : (
                <>
                  <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-slate-400">
                    VS
                  </span>
                  {match?.horaVet && (
                    <span className="mt-1.5 font-mono-num text-[12px] font-semibold text-slate-300">
                      {match.horaVet.replace(' VET', '')}
                    </span>
                  )}
                  <span className="mt-0.5 text-[9.5px] font-medium text-slate-400">
                    Hora VET
                  </span>
                </>
              )}
            </div>

            {/* Visitante */}
            <div className="gq-hero-right flex flex-col items-center text-center">
              <div className="relative flex h-14 w-14 items-center justify-center rounded-[20px] aq-surface p-2">
                <TeamBadge team={visitante} size="md" />
              </div>
              <p className="mt-2.5 max-w-full truncate text-[14px] font-bold tracking-tight text-white">
                {visitante?.nombre}
              </p>
              <div className="mt-1 flex flex-wrap items-center justify-center gap-1">
                {match?.b2bVisita && (
                  <span className="rounded-full bg-rose-500/18 px-1.5 py-0.5 text-[9px] font-bold text-rose-300">
                    B2B
                  </span>
                )}
                {visitante?.record && (
                  <span className="font-mono-num text-[10.5px] font-medium text-slate-400">
                    {visitante.record}
                  </span>
                )}
                {liveStats?.awayRank && (
                  <span className="aq-pill rounded-md px-1.5 py-0.5 font-mono-num text-[9.5px] font-bold text-amber-300">
                    {liveStats.awayRank}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Pulso de forma reciente */}
          {(formHome.length > 0 || formAway.length > 0) && (
            <div className="relative z-10 mt-4 flex items-center justify-between gap-2 border-t aq-hairline pt-3">
              <div className="flex items-center gap-1.5">
                {formHome.slice(-5).map((r, i) => <FormOrb key={`fh-${i}`} r={r} />)}
              </div>
              <span className="text-[10px] font-medium tracking-wide text-slate-400">
                Forma reciente
              </span>
              <div className="flex items-center gap-1.5">
                {formAway.slice(-5).map((r, i) => <FormOrb key={`fa-${i}`} r={r} />)}
              </div>
            </div>
          )}

          {/* Barra de dominio en vivo */}
          {(() => {
            const dom = liveStats?.stats?.find((s) => s.name === 'possessionPct' || s.name === 'fieldGoalPct')
            if (!dom || (liveStats?.live?.state !== 'in' && liveStats?.live?.state !== 'post')) return null
            const hv = parseStatNum(dom.home)
            const av = parseStatNum(dom.away)
            if (hv === null || av === null || hv + av <= 0) return null
            const hp = (hv / (hv + av)) * 100
            return (
              <div className="relative z-10 mt-3 space-y-1.5">
                <div className="flex items-center justify-between text-[10px] font-semibold text-slate-400">
                  <span className="font-mono-num text-[#7DD3FC]">{dom.home}%</span>
                  <span>Dominio · {dom.name === 'possessionPct' ? 'Posesión' : 'Efectividad TC'}</span>
                  <span className="font-mono-num text-amber-300">{dom.away}%</span>
                </div>
                <div className="flex h-[5px] w-full gap-0.5 overflow-hidden rounded-full bg-white/10">
                  <div className="gq-bar-grow rounded-l-full bg-gradient-to-r from-[#0284C7] to-[#38BDF8]" style={{ width: `${hp}%` }} />
                  <div className="gq-bar-grow-right rounded-r-full bg-gradient-to-r from-[#F59E0B] to-[#FBBF24]" style={{ width: `${100 - hp}%` }} />
                </div>
              </div>
            )
          })()}
        </div>

        {/* Control segmentado estilo iOS / visionOS */}
        <div className="px-4 pt-3.5 pb-1">
          <div className="aq-seg-track relative grid grid-cols-3 rounded-[14px] p-1">
            <div
              className="aq-seg-thumb pointer-events-none absolute top-1 bottom-1 left-1 rounded-[10px]"
              style={{
                width: 'calc((100% - 8px) / 3)',
                transform: `translateX(${activeTabIdx * 100}%)`,
              }}
            />
            {tabList.map((t) => {
              const active = modalTab === t.id
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => switchModalTab(t.id)}
                  className={`relative z-10 inline-flex items-center justify-center gap-1.5 rounded-[10px] py-1.5 text-[12px] font-semibold tracking-tight transition-colors ${
                    active ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span>{t.label}</span>
                  {t.badge !== null && (
                    <span
                      className={`font-mono-num rounded-full px-1.5 py-0.2 text-[9.5px] font-bold ${
                        active
                          ? 'bg-[#00C8FF]/20 text-[#7DD3FC]'
                          : 'bg-white/8 text-slate-400'
                      }`}
                    >
                      {t.badge}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>

        {/* Contenido principal */}
        <div className="space-y-3.5 p-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          {modalTab === 'resumen' && (
            <div className={modalTabExiting ? 'gq-fade-out space-y-3.5' : 'gq-fade-up space-y-3.5'}>
              {/* Duelo de Figuras */}
              {hasStarDuel && duelImgsReady && (
                <section
                  className="aq-surface gq-player-rise relative overflow-hidden rounded-[22px] p-4"
                  style={{
                    animationDuration: '0.72s',
                    background: isLightTheme
                      ? `linear-gradient(120deg, ${homeGlow}14 0%, rgba(255,255,255,0.82) 50%, ${awayGlow}14 100%)`
                      : `linear-gradient(120deg, ${homeGlow}1F 0%, rgba(16,22,35,0.75) 50%, ${awayGlow}1F 100%)`,
                  }}
                >
                  <div className="relative z-10 mb-2 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-tight text-slate-200">
                      <Sparkles className="h-3.5 w-3.5 text-[#38BDF8]" />
                      Duelo de figuras
                    </span>
                    {duelCats.length > 1 && (
                      <div className="aq-seg-track flex items-center gap-0.5 rounded-full p-0.5">
                        {duelCats.map((cat, idx) => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setDuelIdx(idx)}
                            className={`rounded-full px-2.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wide transition ${
                              idx === safeDuelIdx
                                ? 'aq-seg-thumb text-white'
                                : 'text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            {cat === 'Puntos' ? 'PTS'
                              : cat === 'Rebotes' ? 'REB'
                                : cat === 'Asistencias' ? 'AST'
                                  : cat === 'Tiros totales' ? 'Tiros'
                                    : cat}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {(() => {
                    const hv = parseStatNum(homeStar?.mainValue || homeStar?.value)
                    const av = parseStatNum(awayStar?.mainValue || awayStar?.value)
                    const homeLeads = hv !== null && av !== null && hv > av
                    const awayLeads = hv !== null && av !== null && av > hv
                    return (
                      <div className="relative grid grid-cols-[minmax(0,1fr)_1px_minmax(0,1fr)] items-end gap-2">
                        {/* Jugador Local */}
                        <div key={`h-${activeCat}-${homeStar?.player}`} className="gq-hero-left flex flex-col items-center px-1 text-center">
                          <PlayerVisual
                            item={homeStar}
                            side="home"
                            size="hero"
                            isLight={isLightTheme}
                            teamColor={homeGlow}
                          />
                          <div className="mt-1.5 w-full pt-1.5 border-t aq-hairline">
                            <p className="truncate text-[12px] font-semibold tracking-tight text-white">
                              {homeStar?.player || '—'}
                            </p>
                            <div className="mt-0.5 flex items-baseline justify-center gap-1">
                              <span className={`font-mono-num font-extrabold leading-none tracking-tight text-[#7DD3FC] ${homeLeads ? 'text-[22px]' : 'text-[19px] opacity-90'}`}>
                                {homeStar?.mainValue || homeStar?.value || '—'}
                              </span>
                              {homeStar?.subValue && (
                                <span className="truncate text-[9px] font-semibold uppercase tracking-wide text-slate-400">
                                  {homeStar.subValue}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Divisor sutil Apple */}
                        <div className="my-4 h-24 w-px bg-gradient-to-b from-transparent via-white/15 to-transparent" />

                        {/* Jugador Visitante */}
                        <div key={`a-${activeCat}-${awayStar?.player}`} className="gq-hero-right flex flex-col items-center px-1 text-center">
                          <PlayerVisual
                            item={awayStar}
                            side="away"
                            size="hero"
                            isLight={isLightTheme}
                            teamColor={awayGlow}
                          />
                          <div className="mt-1.5 w-full pt-1.5 border-t aq-hairline">
                            <p className="truncate text-[12px] font-semibold tracking-tight text-white">
                              {awayStar?.player || '—'}
                            </p>
                            <div className="mt-0.5 flex items-baseline justify-center gap-1">
                              <span className={`font-mono-num font-extrabold leading-none tracking-tight text-amber-300 ${awayLeads ? 'text-[22px]' : 'text-[19px] opacity-90'}`}>
                                {awayStar?.mainValue || awayStar?.value || '—'}
                              </span>
                              {awayStar?.subValue && (
                                <span className="truncate text-[9px] font-semibold uppercase tracking-wide text-slate-400">
                                  {awayStar.subValue}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  })()}
                </section>
              )}

              {/* Alerta No Tocar · Trampa */}
              {trampaInfo && (
                <section className="relative overflow-hidden rounded-[20px] border border-rose-400/25 bg-rose-500/[0.08] py-3.5 pr-4 pl-4">
                  <span className="absolute top-3 bottom-3 left-0 w-[3px] rounded-r-full bg-rose-400" />
                  <p className="flex items-center gap-1.5 text-[12px] font-bold tracking-tight text-rose-300">
                    <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                    No Tocar · Partido Trampa
                  </p>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-slate-200">
                    {trampaInfo.motivo}
                  </p>
                </section>
              )}

              {/* Selecciones del modelo */}
              {picks.length > 0 && (
                <div className="space-y-2.5">
                  {picks.map((p, idx) => {
                    const light = getTrafficLight(p.probabilidad)
                    return (
                      <section key={`${p.boleto}-${idx}`} className="aq-surface space-y-2.5 rounded-[22px] p-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className={`truncate text-[11px] font-semibold tracking-tight ${p.color}`}>
                            {p.boleto}
                          </span>
                          <span className={`shrink-0 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono-num text-[11px] font-bold ${light.bg} ${light.border} ${light.text}`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${light.dot}`} />
                            {p.probabilidad}%
                          </span>
                        </div>
                        <p className="text-[15px] font-bold leading-snug tracking-tight text-white">
                          {p.mercado}
                        </p>
                        <div className="h-[4px] w-full overflow-hidden rounded-full bg-white/10">
                          <div
                            className="gq-bar-grow h-full rounded-full"
                            style={{ width: `${Math.min(100, Math.max(5, p.probabilidad))}%`, backgroundColor: light.color }}
                          />
                        </div>
                        {p.nota && (
                          <p className="text-[12px] leading-relaxed text-slate-300">{p.nota}</p>
                        )}
                        {(p.riesgo || p.edge) && (
                          <div className="space-y-2 pt-0.5">
                            {p.riesgo && (
                              <p className="rounded-[14px] border border-amber-400/20 bg-amber-500/[0.07] px-3 py-2 text-[11.5px] leading-snug text-amber-100/90">
                                <strong className="font-semibold text-amber-300">Riesgo:</strong> {p.riesgo}
                              </p>
                            )}
                            {p.edge && (
                              <p className="rounded-[14px] border border-emerald-400/20 bg-emerald-500/[0.07] px-3 py-2 text-[11.5px] leading-snug text-emerald-100/90">
                                <strong className="font-semibold text-emerald-300">Edge:</strong> {p.edge}
                              </p>
                            )}
                          </div>
                        )}
                      </section>
                    )
                  })}
                </div>
              )}

              {/* Parciales estilo tabla limpia Apple Sports */}
              {liveStats?.live?.periods?.length > 0 && (
                <section className="aq-surface overflow-hidden rounded-[22px] px-4 py-3.5">
                  <div className="mb-2.5 flex items-center justify-between text-[11px] font-semibold text-slate-400">
                    <span className="text-slate-200">Parciales</span>
                    <span className="text-[10px] font-medium">
                      {liveStats.live.state === 'in' ? 'En vivo · auto 30s' : 'Final'}
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-center font-mono-num text-[11.5px]">
                      <thead>
                        <tr className="border-b aq-hairline text-[10px] font-semibold text-slate-400">
                          <th className="py-1.5 text-left font-sans font-medium">Equipo</th>
                          {liveStats.live.periods.map((pd) => (
                            <th key={pd.label} className="px-1.5 py-1.5 font-semibold">{pd.label}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y aq-hairline">
                        <tr>
                          <td className="py-2 text-left font-sans text-[11.5px] font-semibold text-[#7DD3FC]">
                            {local?.corto || local?.nombre}
                          </td>
                          {liveStats.live.periods.map((pd) => (
                            <td key={`h-${pd.label}`} className="px-1.5 py-2 font-bold text-white">
                              {pd.home}
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <td className="py-2 text-left font-sans text-[11.5px] font-semibold text-amber-300">
                            {visitante?.corto || visitante?.nombre}
                          </td>
                          {liveStats.live.periods.map((pd) => (
                            <td key={`a-${pd.label}`} className="px-1.5 py-2 font-bold text-white">
                              {pd.away}
                            </td>
                          ))}
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {/* Impacto del partido (eventos clave) */}
              {liveStats?.keyEvents?.length > 0 && (
                <section className="aq-surface rounded-[22px] p-4">
                  <div className="mb-3 flex items-center justify-between text-[11px] font-semibold">
                    <span className="text-slate-200">Impacto del partido</span>
                    <span className="font-mono-num text-[10.5px] font-medium text-slate-400">
                      {liveStats.keyEvents.length} {liveStats.keyEvents.length === 1 ? 'evento' : 'eventos'}
                    </span>
                  </div>
                  <div className="divide-y aq-hairline">
                    {liveStats.keyEvents.map((ev, i) => {
                      const isRed = ev.kind === 'red'
                      const isAway = ev.side === 'away'
                      return (
                        <div
                          key={`${ev.minute}-${ev.player}-${i}`}
                          style={{ animationDelay: `${Math.min(i * 40, 200)}ms` }}
                          className="gq-fade-up flex items-center justify-between gap-2.5 py-2.5 first:pt-0 last:pb-0"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              className={`font-mono-num shrink-0 rounded-lg px-2 py-0.5 text-[10.5px] font-bold ${
                                isRed
                                  ? 'bg-rose-500/18 text-rose-300'
                                  : isAway
                                    ? 'bg-amber-500/16 text-amber-300'
                                    : 'bg-emerald-500/16 text-emerald-300'
                              }`}
                            >
                              {ev.minute || '—'}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-[12.5px] font-semibold leading-tight text-white">
                                {isRed ? '🟥 ' : '⚽ '}
                                {ev.player}
                              </p>
                              <p className="mt-0.5 truncate text-[10.5px] text-slate-400">
                                {ev.label}{ev.teamName ? ` · ${ev.teamName}` : ''}
                              </p>
                            </div>
                          </div>
                          <span className="aq-pill shrink-0 rounded-full px-2 py-0.5 text-[9.5px] font-semibold text-slate-300">
                            {ev.side === 'home' ? 'Local' : ev.side === 'away' ? 'Visita' : ev.label}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </section>
              )}

              {/* Proyección del modelo y Línea de mercado */}
              {(liveStats?.predictor || liveStats?.odds || match?.linea) && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {liveStats?.predictor && (
                    <section className="aq-surface rounded-[22px] p-4">
                      <div className="mb-2 flex items-center justify-between text-[11px] font-semibold">
                        <span className="text-slate-300">Probabilidad modelo</span>
                        <span className="font-mono-num text-[10.5px] text-[#7DD3FC]">
                          {liveStats.predictor.home >= liveStats.predictor.away ? local?.corto : visitante?.corto} fav.
                        </span>
                      </div>
                      <div className="flex items-baseline justify-between font-mono-num">
                        <span className="text-[15px] font-extrabold text-[#7DD3FC]">
                          {liveStats.predictor.home.toFixed(0)}%{' '}
                          <span className="text-[10.5px] font-semibold opacity-80">{local?.corto}</span>
                        </span>
                        <span className="text-[15px] font-extrabold text-amber-300">
                          <span className="text-[10.5px] font-semibold opacity-80">{visitante?.corto}</span>{' '}
                          {liveStats.predictor.away.toFixed(0)}%
                        </span>
                      </div>
                      <div className="mt-2.5 flex h-[6px] w-full gap-0.5 overflow-hidden rounded-full bg-white/10">
                        <div className="gq-bar-grow rounded-l-full bg-gradient-to-r from-[#0284C7] to-[#38BDF8]" style={{ width: `${liveStats.predictor.home}%` }} />
                        <div className="gq-bar-grow-right rounded-r-full bg-gradient-to-r from-[#F59E0B] to-[#FBBF24]" style={{ width: `${liveStats.predictor.away}%` }} />
                      </div>
                    </section>
                  )}

                  {(liveStats?.odds || match?.linea) && (
                    <section className="aq-surface rounded-[22px] p-4">
                      <div className="mb-2.5 flex items-center justify-between text-[11px] font-semibold">
                        <span className="text-slate-300">Línea de referencia</span>
                        <span className="text-[10px] font-medium text-slate-400">Mercado</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {liveStats?.odds?.details && (
                          <span className="aq-pill rounded-xl px-2.5 py-1 font-mono-num text-[12px] font-bold text-white">
                            {liveStats.odds.details}
                          </span>
                        )}
                        {liveStats?.odds?.overUnder !== null && liveStats?.odds?.overUnder !== undefined && (
                          <span className="aq-pill rounded-xl px-2.5 py-1 font-mono-num text-[12px] font-bold text-[#7DD3FC]">
                            O/U {liveStats.odds.overUnder}
                          </span>
                        )}
                        {!liveStats?.odds?.details && !liveStats?.odds?.overUnder && match?.linea && (
                          <span className="aq-pill rounded-xl px-2.5 py-1 font-mono-num text-[12px] font-bold text-white">
                            {match.linea}
                          </span>
                        )}
                      </div>
                    </section>
                  )}
                </div>
              )}

              {/* Claves del duelo + acceso rápido a Stats */}
              {(() => {
                const previewRows = buildStatsWithAverages(match, liveStats, local, visitante).slice(0, 3)
                if (previewRows.length === 0) return null
                return (
                  <section className="aq-surface rounded-[22px] p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-[11.5px] font-semibold text-slate-200">
                        Claves del duelo
                      </span>
                      <button
                        type="button"
                        onClick={() => switchModalTab('stats')}
                        className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#7DD3FC] transition hover:opacity-80"
                      >
                        Ver todas
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="space-y-3">
                      {previewRows.map((st) => {
                        const hVal = parseStatNum(st.home)
                        const aVal = parseStatNum(st.away)
                        const sum = hVal !== null && aVal !== null && hVal + aVal > 0 ? hVal + aVal : null
                        const hPct = sum ? (hVal / sum) * 100 : 50
                        const aPct = sum ? (aVal / sum) * 100 : 50
                        const homeLeads = hVal !== null && aVal !== null && hVal > aVal
                        const awayLeads = hVal !== null && aVal !== null && aVal > hVal
                        return (
                          <div key={`prev-${st.name}`} className="space-y-1.5">
                            <div className="flex items-center justify-between text-[12px]">
                              <span className={`font-mono-num ${homeLeads ? 'font-extrabold text-[#7DD3FC]' : 'font-semibold text-slate-400'}`}>
                                {st.home}
                              </span>
                              <span className="text-[10.5px] font-medium text-slate-400">{st.label}</span>
                              <span className={`font-mono-num ${awayLeads ? 'font-extrabold text-amber-300' : 'font-semibold text-slate-400'}`}>
                                {st.away}
                              </span>
                            </div>
                            {sum !== null && (
                              <div className="relative flex h-[4px] w-full gap-0.5 overflow-hidden rounded-full bg-white/8">
                                <div className="rounded-l-full bg-gradient-to-r from-[#0284C7]/70 to-[#38BDF8]" style={{ width: `${hPct}%` }} />
                                <div className="rounded-r-full bg-gradient-to-r from-[#F59E0B] to-[#D97706]/70" style={{ width: `${aPct}%` }} />
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </section>
                )
              })()}

              {/* Balance y racha agrupado (Apple Inset Grouped) */}
              {(liveStats?.homeRecords?.length > 0 || liveStats?.awayRecords?.length > 0 || liveStats?.lastFive?.length > 0) && (
                <section className="aq-surface grid grid-cols-2 divide-x aq-hairline overflow-hidden rounded-[22px]">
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
                    <div key={col.side} className="p-3.5">
                      <div className="flex items-center justify-between gap-1.5">
                        <p className="truncate text-[12px] font-bold tracking-tight text-white">{col.team}</p>
                        {col.rank && (
                          <span className={`font-mono-num text-[10px] font-bold ${col.side === 'away' ? 'text-amber-300' : 'text-[#7DD3FC]'}`}>
                            {col.rank}
                          </span>
                        )}
                      </div>
                      {col.records.length > 0 && (
                        <p className="mt-1 font-mono-num text-[10.5px] text-slate-400">
                          {col.records.slice(0, 2).join(' · ')}
                        </p>
                      )}
                      {col.last?.games?.length > 0 && (
                        <div className="mt-2.5 flex items-center gap-1">
                          {col.last.games.slice(0, 5).map((g, i) => (
                            <ResultPill key={`${col.side}-rf-${i}`} r={g.result} />
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </section>
              )}

              {/* Reglas aplicadas */}
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {rules.map((r) => (
                  <span
                    key={r.label}
                    title={r.desc}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-semibold ${TONE_MAP[r.tone] || TONE_MAP.cyan}`}
                  >
                    <CheckCircle2 className="h-3 w-3 shrink-0" />
                    {r.label}
                  </span>
                ))}
              </div>

              {/* Estadio / Contexto */}
              {(match?.contexto || liveStats?.venue) && (
                <div className="flex items-center gap-1.5 px-1 pt-0.5 text-[11px] text-slate-400">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#38BDF8]/80" />
                  <span className="truncate">{liveStats?.venue || match?.contexto}</span>
                </div>
              )}
            </div>
          )}

          {modalTab === 'stats' && (
            <div className={modalTabExiting ? 'gq-fade-out space-y-3.5' : 'gq-fade-up space-y-3.5'}>
              {statsLoading ? (
                <div className="aq-surface space-y-3 rounded-[22px] p-4">
                  <div className="flex items-center justify-between text-[11.5px] font-semibold text-[#7DD3FC]">
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Cargando métricas…
                    </span>
                    <span className="font-mono-num text-[10px] uppercase text-slate-400">DATA</span>
                  </div>
                  <div className="relative h-1 w-full overflow-hidden rounded-full bg-white/10">
                    <div className="gq-scan-bar h-full w-2/5 rounded-full bg-gradient-to-r from-transparent via-[#38BDF8] to-transparent" />
                  </div>
                  <div className="gq-skeleton h-7 rounded-xl" />
                  <div className="gq-skeleton h-7 rounded-xl" />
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

                  {/* Anillos comparativos estilo Activity */}
                  {pctRings.length > 0 && (
                    <div className={`grid gap-2.5 ${pctRings.length === 1 ? 'grid-cols-1' : pctRings.length === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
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

                  {/* Comparativa completa con barras espejo */}
                  {(() => {
                    const statsRows = buildStatsWithAverages(match, liveStats, local, visitante)
                    if (statsRows.length === 0) return null
                    return (
                      <section className="aq-surface rounded-[22px] p-4">
                        <div className="mb-3 flex items-center justify-between">
                          <p className="text-[11.5px] font-semibold text-slate-200">
                            {liveStats?.live?.state === 'in'
                              ? 'Estadísticas en vivo'
                              : liveStats?.live?.state === 'post'
                                ? 'Estadísticas finales'
                                : 'Comparativa y promedios'}
                          </p>
                          {liveStats?.live?.state === 'in' && (
                            <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-[#7DD3FC]">
                              <span className="gq-live-dot h-1.5 w-1.5 rounded-full bg-[#38BDF8]" />
                              auto 30s
                            </span>
                          )}
                        </div>
                        <div className="divide-y aq-hairline">
                          {statsRows.map((st, idx) => {
                            const hVal = parseStatNum(st.home)
                            const aVal = parseStatNum(st.away)
                            const sum = hVal !== null && aVal !== null && hVal + aVal > 0 ? hVal + aVal : null
                            const hPct = sum ? (hVal / sum) * 100 : 50
                            const aPct = sum ? (aVal / sum) * 100 : 50
                            const homeLeads = hVal !== null && aVal !== null && hVal > aVal
                            const awayLeads = hVal !== null && aVal !== null && aVal > hVal
                            const delay = `${Math.min(idx * 35, 220)}ms`
                            return (
                              <div key={st.name} className="space-y-1.5 py-2.5 first:pt-0 last:pb-0">
                                <div className="flex items-center justify-between text-[12px]">
                                  <span className={`font-mono-num ${homeLeads ? 'font-extrabold text-[#7DD3FC]' : 'font-semibold text-slate-400'}`}>
                                    {st.home}
                                  </span>
                                  <span className="text-[10.5px] font-medium text-slate-400">{st.label}</span>
                                  <span className={`font-mono-num ${awayLeads ? 'font-extrabold text-amber-300' : 'font-semibold text-slate-400'}`}>
                                    {st.away}
                                  </span>
                                </div>
                                {sum !== null && (
                                  <div className="relative flex h-[5px] w-full gap-0.5 overflow-hidden rounded-full bg-white/8">
                                    <div
                                      className="gq-bar-grow rounded-l-full bg-gradient-to-r from-[#0284C7]/65 to-[#38BDF8]"
                                      style={{ width: `${hPct}%`, animationDelay: delay }}
                                    />
                                    <div
                                      className="gq-bar-grow-right rounded-r-full bg-gradient-to-r from-[#F59E0B] to-[#D97706]/65"
                                      style={{ width: `${aPct}%`, animationDelay: delay }}
                                    />
                                    <span className="pointer-events-none absolute top-0 bottom-0 left-1/2 w-px -translate-x-1/2 bg-white/25" />
                                  </div>
                                )}
                              </div>
                            )
                          })}
                        </div>
                      </section>
                    )
                  })()}

                  {/* Líderes por equipo (sin cajas anidadas) */}
                  {liveStats?.leaders?.length > 0 && (
                    <div className="grid gap-3 sm:grid-cols-2">
                      {liveStats.leaders.map((group) => {
                        const isAway = group.side === 'away'
                        return (
                          <section key={group.team} className="aq-surface rounded-[22px] p-4">
                            <p className="mb-2.5 flex items-center gap-1.5 text-[11.5px] font-bold tracking-tight text-white">
                              <Trophy className="h-3.5 w-3.5 text-amber-400" />
                              <span className="truncate">{group.team}</span>
                            </p>
                            <div className="divide-y aq-hairline">
                              {group.items.map((item, i) => (
                                <div
                                  key={`${group.team}-l-${i}`}
                                  style={{ animationDelay: `${i * 50}ms` }}
                                  className="gq-player-rise flex items-center gap-2.5 py-2 first:pt-0 last:pb-0"
                                >
                                  <PlayerVisual item={item} side={isAway ? 'away' : 'home'} size="sm" isLight={isLightTheme} />
                                  <div className="min-w-0 flex-1">
                                    <p className="truncate text-[11.5px] font-semibold leading-tight text-white">{item.player}</p>
                                    <p className="mt-0.5 truncate text-[10px] text-slate-400">{item.category}</p>
                                  </div>
                                  <div className="shrink-0 text-right">
                                    <p className={`font-mono-num text-[13px] font-extrabold leading-none ${isAway ? 'text-amber-300' : 'text-[#7DD3FC]'}`}>
                                      {item.mainValue || item.value}
                                    </p>
                                    {item.subValue && (
                                      <p className="mt-0.5 text-[9px] font-semibold uppercase text-slate-400">{item.subValue}</p>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </section>
                        )
                      })}
                    </div>
                  )}

                  {/* Últimos 5 partidos */}
                  {liveStats.lastFive.length > 0 && (
                    <div className="grid gap-3 sm:grid-cols-2">
                      {liveStats.lastFive.map((group) => (
                        <section key={group.team} className="aq-surface rounded-[22px] p-3.5">
                          <div className="mb-2.5 flex items-center justify-between gap-2">
                            <p className="truncate text-[11.5px] font-bold text-white">{group.team}</p>
                            <div className="flex shrink-0 gap-1">
                              {group.games.map((g, i) => <ResultPill key={`${group.team}-p-${i}`} r={g.result} />)}
                            </div>
                          </div>
                          <div className="divide-y aq-hairline">
                            {group.games.slice(0, 3).map((g, i) => (
                              <div key={`${group.team}-${i}`} className="flex items-center justify-between py-1.5 text-[11px] text-slate-400 first:pt-0 last:pb-0">
                                <span className="truncate">{g.homeAway === 'V' ? '@' : 'vs'} {g.opponent}</span>
                                <span className="font-mono-num shrink-0 font-semibold text-slate-200">{g.score}</span>
                              </div>
                            ))}
                          </div>
                        </section>
                      ))}
                    </div>
                  )}

                  {!liveStats.predictor && liveStats.stats.length === 0 && liveStats.lastFive.length === 0 && !liveStats.leaders?.length && (
                    <div className="aq-surface rounded-[22px] px-4 py-8 text-center text-xs text-slate-400">
                      <Activity className="mx-auto mb-1.5 h-4 w-4 text-slate-500" />
                      Sin estadísticas extendidas disponibles.
                    </div>
                  )}
                </>
              ) : (
                <div className="aq-surface rounded-[22px] px-4 py-8 text-center text-xs text-slate-400">
                  No hay estadísticas extendidas disponibles.
                </div>
              )}
            </div>
          )}

          {modalTab === 'bajas' && (
            <div className={modalTabExiting ? 'gq-fade-out space-y-3' : 'gq-fade-up space-y-3'}>
              {statsLoading ? (
                <div className="aq-surface space-y-2.5 rounded-[22px] p-4">
                  <div className="gq-skeleton h-7 rounded-xl" />
                  <div className="gq-skeleton h-7 rounded-xl" />
                </div>
              ) : (
                <>
                  {liveStats?.injuries?.length > 0 ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between px-1">
                        <p className="flex items-center gap-1.5 text-[11.5px] font-semibold text-amber-300">
                          <HeartPulse className="h-3.5 w-3.5" />
                          Parte médico reportado
                        </p>
                        <span className="aq-pill font-mono-num rounded-full px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                          {totalInjuries} {totalInjuries === 1 ? 'jugador' : 'jugadores'}
                        </span>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {liveStats.injuries.map((group) => (
                          <section key={group.team} className="aq-surface rounded-[22px] p-4">
                            <div className="mb-2.5 flex items-center justify-between gap-2">
                              <p className="truncate text-[12px] font-bold tracking-tight text-white">{group.team}</p>
                              <span className="font-mono-num text-[10px] font-semibold text-slate-400">
                                {group.items.length}
                              </span>
                            </div>
                            <ul className="divide-y aq-hairline">
                              {group.items.map((it, i) => {
                                const isOut = it.status === 'Baja' || it.status === 'Lesionado'
                                return (
                                  <li key={`${group.team}-inj-${i}`} className="flex items-center gap-2.5 py-2.5 first:pt-0 last:pb-0">
                                    {it.headshot && (
                                      <PlayerVisual item={it} side={group.side === 'away' ? 'away' : 'home'} size="sm" isLight={isLightTheme} />
                                    )}
                                    <div className="min-w-0 flex-1">
                                      <p className="truncate text-[12px] font-semibold leading-tight text-white">{it.name}</p>
                                      <p className={`mt-0.5 flex items-center gap-1.5 truncate text-[10px] font-medium ${isOut ? 'text-rose-300' : 'text-amber-300'}`}>
                                        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${isOut ? 'bg-rose-400' : 'bg-amber-400'}`} />
                                        {it.status}{it.position ? ` · ${it.position}` : ''}
                                      </p>
                                    </div>
                                  </li>
                                )
                              })}
                            </ul>
                          </section>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="aq-surface rounded-[22px] px-4 py-8 text-center text-xs text-slate-400">
                      <HeartPulse className="mx-auto mb-1.5 h-4 w-4 text-slate-500" />
                      Sin bajas reportadas por ahora.
                    </div>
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
