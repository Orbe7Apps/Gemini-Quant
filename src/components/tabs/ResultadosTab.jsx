import React, { useState, useEffect, useMemo } from 'react'
import {
  CheckCircle2,
  XCircle,
  Clock,
  RotateCcw,
  RefreshCw,
  CalendarDays,
  Loader2,
  Info,
  Search,
  X,
  ShieldCheck,
} from 'lucide-react'
import { MatchupBadges } from '../TeamBadge'
import { formatStakeAmount } from '../../utils/format'
import { normalizeSearchText, buildMatchSearchIndex } from '../../utils/teamSearch'

const SCOREBOARD_FEEDS = [
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/esp.1/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/ita.1/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/ger.1/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/fra.1/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/por.1/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/ned.1/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/ksa.1/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/usa.1/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/bra.1/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/arg.1/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/mex.1/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/conmebol.libertadores/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/conmebol.sudamericana/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.champions/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.europa/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.europa.conf/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.super_cup/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/eng.fa/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/eng.league_cup/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/eng.charity/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/esp.copa_del_rey/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/esp.super_cup/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/ita.coppa_italia/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/ita.super_cup/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/ger.dfb_pokal/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/ger.super_cup/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/fra.coupe_de_france/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/fra.super_cup/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/por.taca.portugal/scoreboard' },
  { deporte: 'nba', url: 'https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard' },
]

function evaluateSelection(sel, scoreInfo) {
  if (!scoreInfo) return { status: 'pending', label: 'Sin marcador' }
  if (scoreInfo.state === 'pre') return { status: 'pending', label: 'Por jugar' }
  if (scoreInfo.state === 'in') return { status: 'live', label: 'En curso' }

  const h = Number(scoreInfo.scoreLocal)
  const a = Number(scoreInfo.scoreVisitante)
  if (!Number.isFinite(h) || !Number.isFinite(a)) {
    return { status: 'pending', label: 'Por confirmar' }
  }

  const m = String(sel.mercado || '').toLowerCase()
  const localName = String(sel.local?.nombre || '').toLowerCase()
  const visitName = String(sel.visitante?.nombre || '').toLowerCase()
  const localShort = String(sel.local?.corto || '').toLowerCase()
  const visitShort = String(sel.visitante?.corto || '').toLowerCase()
  const total = h + a

  const isFirstHalf = m.includes('1h') || m.includes('1ra mitad') || m.includes('primera mitad')
  const h1 = scoreInfo.firstHalfLocal
  const a1 = scoreInfo.firstHalfVisitante
  const has1H = Number.isFinite(h1) && Number.isFinite(a1)

  const matchesToken = (full, short) => {
    if (full && m.includes(full)) return true
    if (short && new RegExp(`\\b${short.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(m)) return true
    return false
  }
  const hasLocal = matchesToken(localName, localShort)
  const hasVisit = matchesToken(visitName, visitShort)

  // BTTS / Ambos anotan
  if (m.includes('btts') || m.includes('ambos anotan')) {
    return h > 0 && a > 0
      ? { status: 'win', label: 'Se dio' }
      : { status: 'loss', label: 'No se dio' }
  }

  // Más de / Over X.5
  const overMatch = m.match(/(?:más de|mas de|over|\+)\s*(\d+(?:\.\d+)?)/)
  const underMatch = m.match(/(?:menos de|under)\s*(\d+(?:\.\d+)?)/)

  const isMl = m.includes('ml') || m.includes('moneyline') || m.includes('gana') || m.includes('a ganar') || m.includes('victoria')

  // Combinada "Gana + Más de 1.5 goles"
  if (isMl && (m.includes('más de') || m.includes('mas de') || m.includes('over')) && overMatch) {
    const line = Number(overMatch[1])
    const sideWin = hasVisit && !hasLocal ? a > h : h > a
    return sideWin && total > line
      ? { status: 'win', label: 'Se dio' }
      : { status: 'loss', label: 'No se dio' }
  }

  // Doble oportunidad 1X / X2
  if (m.includes('1x')) {
    const ok = h >= a
    if ((m.includes('más de') || m.includes('mas de') || m.includes('over')) && overMatch) {
      return ok && total > Number(overMatch[1])
        ? { status: 'win', label: 'Se dio' }
        : { status: 'loss', label: 'No se dio' }
    }
    return ok ? { status: 'win', label: 'Se dio' } : { status: 'loss', label: 'No se dio' }
  }
  if (m.includes('x2')) {
    const ok = a >= h
    if ((m.includes('más de') || m.includes('mas de') || m.includes('over')) && overMatch) {
      return ok && total > Number(overMatch[1])
        ? { status: 'win', label: 'Se dio' }
        : { status: 'loss', label: 'No se dio' }
    }
    return ok ? { status: 'win', label: 'Se dio' } : { status: 'loss', label: 'No se dio' }
  }

  // DNB (Empate No Acción)
  if (m.includes('dnb') || m.includes('empate no acci')) {
    if (h === a) return { status: 'push', label: 'Reembolso' }
    const sideWin = hasVisit && !hasLocal ? a > h : h > a
    return sideWin ? { status: 'win', label: 'Se dio' } : { status: 'loss', label: 'No se dio' }
  }

  // Totales puros Over / Under
  if (overMatch && !m.includes('córner') && !m.includes('corner') && !m.includes('tarjeta') && !hasLocal && !hasVisit) {
    const line = Number(overMatch[1])
    if (line >= 150 && scoreInfo.deporte === 'nba') {
      return total > line ? { status: 'win', label: 'Se dio' } : { status: 'loss', label: 'No se dio' }
    }
    if (line < 10 && scoreInfo.deporte === 'futbol') {
      return total > line ? { status: 'win', label: 'Se dio' } : { status: 'loss', label: 'No se dio' }
    }
  }
  if (underMatch && !m.includes('córner') && !m.includes('corner')) {
    const line = Number(underMatch[1])
    if (line >= 150 && scoreInfo.deporte === 'nba') {
      return total < line ? { status: 'win', label: 'Se dio' } : { status: 'loss', label: 'No se dio' }
    }
    if (line < 10 && scoreInfo.deporte === 'futbol') {
      return total < line ? { status: 'win', label: 'Se dio' } : { status: 'loss', label: 'No se dio' }
    }
  }

  // Spread / Hándicap (ej. "San Antonio Spurs -1.5 (1H)", "Miami Heat -7.5", "Wizards +4.5")
  const spreadMatch = m.match(/([+-]\d+(?:\.\d+)?)/)
  if (spreadMatch && (hasLocal || hasVisit) && !m.includes('más de') && !m.includes('mas de') && !m.includes('menos de')) {
    const line = Number(spreadMatch[1])
    if (Number.isFinite(line) && Math.abs(line) < 60) {
      if (isFirstHalf) {
        if (!has1H) return { status: 'manual', label: `Final ${h}-${a} (sin 1H)` }
        const pickIsAway = hasVisit && !hasLocal
        const margin = (pickIsAway ? a1 - h1 : h1 - a1) + line
        if (margin > 0) return { status: 'win', label: 'Se dio' }
        if (margin < 0) return { status: 'loss', label: 'No se dio' }
        return { status: 'push', label: 'Reembolso' }
      }
      const pickIsAway = hasVisit && !hasLocal
      const margin = (pickIsAway ? a - h : h - a) + line
      if (margin > 0) return { status: 'win', label: 'Se dio' }
      if (margin < 0) return { status: 'loss', label: 'No se dio' }
      return { status: 'push', label: 'Reembolso' }
    }
  }

  // ML / Moneyline / Gana directo (1H o partido completo)
  if (isFirstHalf && isMl) {
    if (!has1H) return { status: 'manual', label: `Final ${h}-${a} (sin 1H)` }
    const pickIsAway = hasVisit && !hasLocal
    const diff = pickIsAway ? a1 - h1 : h1 - a1
    if (diff > 0) return { status: 'win', label: 'Se dio' }
    if (diff < 0) return { status: 'loss', label: 'No se dio' }
    return { status: 'push', label: 'Reembolso' }
  }

  if (isFirstHalf) {
    return has1H
      ? { status: 'manual', label: `1H ${h1}-${a1} · Final ${h}-${a}` }
      : { status: 'manual', label: `Final ${h}-${a} (revisar 1H)` }
  }

  if (isMl) {
    const sideWin = hasVisit && !hasLocal ? a > h : hasLocal ? h > a : null
    if (sideWin !== null) {
      return sideWin ? { status: 'win', label: 'Se dio' } : { status: 'loss', label: 'No se dio' }
    }
  }

  return { status: 'manual', label: `Final ${h}-${a}` }
}

function getTicketStatus(evaluations) {
  if (!evaluations.length) return { key: 'pending', label: 'SIN JUGADAS' }
  if (evaluations.some((e) => e.status === 'loss')) return { key: 'loss', label: 'NO SE DIO' }
  if (evaluations.some((e) => e.status === 'live')) return { key: 'live', label: 'EN CURSO' }
  if (evaluations.some((e) => e.status === 'pending')) return { key: 'pending', label: 'PENDIENTE' }
  if (evaluations.some((e) => e.status === 'manual')) return { key: 'manual', label: 'POR CONFIRMAR' }
  return { key: 'win', label: 'SE DIO ✅' }
}

function LegBadge({ evaluation }) {
  const { status, label } = evaluation
  if (status === 'win') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/45 bg-emerald-500/15 px-2.5 py-0.5 text-[10.5px] font-bold text-emerald-300">
        <CheckCircle2 className="h-3.5 w-3.5" /> {label}
      </span>
    )
  }
  if (status === 'loss') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/45 bg-rose-500/15 px-2.5 py-0.5 text-[10.5px] font-bold text-rose-300">
        <XCircle className="h-3.5 w-3.5" /> {label}
      </span>
    )
  }
  if (status === 'push') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/45 bg-amber-500/15 px-2.5 py-0.5 text-[10.5px] font-bold text-amber-300">
        <RotateCcw className="h-3.5 w-3.5" /> {label}
      </span>
    )
  }
  if (status === 'live') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[#00C8FF]/45 bg-[#00C8FF]/15 px-2.5 py-0.5 text-[10.5px] font-bold text-[#38BDF8]">
        <Clock className="h-3.5 w-3.5 animate-pulse" /> {label}
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-slate-600/70 bg-slate-800 px-2.5 py-0.5 text-[10.5px] font-semibold text-slate-300">
      <Clock className="h-3.5 w-3.5" /> {label}
    </span>
  )
}

function TicketResultCard({ title, barClass, borderClass, titleTextClass = 'text-white', ticket, scoresMap, bankroll = 0, bankrollCurrency = 'USD' }) {
  if (!ticket?.selecciones?.length) return null
  const units = Number(ticket.unidades) || 0
  const stakeLabel = formatStakeAmount(units, bankroll, bankrollCurrency)

  const evals = ticket.selecciones.map((sel) => evaluateSelection(sel, scoresMap.get(sel.partidoId)))
  const ticketState = getTicketStatus(evals)
  const winCount = evals.filter((e) => e.status === 'win').length
  const totalLegs = ticket.selecciones.length
  const hasResolvedLeg = evals.some((e) => e.status === 'win' || e.status === 'loss' || e.status === 'push')

  const statePillClass =
    ticketState.key === 'win'
      ? 'bg-emerald-500/90 text-white'
      : ticketState.key === 'loss'
        ? 'bg-rose-600/90 text-white'
        : ticketState.key === 'live'
          ? 'bg-[#07131F]/90 text-[#38BDF8] border border-[#00C8FF]/50'
          : 'gq-dark-pill text-white'

  return (
    <section className="gq-card overflow-hidden rounded-[22px]">
      <div className="flex flex-nowrap items-center justify-between gap-2 px-4 pt-4 pb-2.5 sm:px-5">
        <div className="min-w-0">
          <h3 className="truncate text-[13px] font-bold tracking-tight text-white sm:text-sm">
            {title}
          </h3>
          <p className="whitespace-nowrap text-[10.5px] font-mono-num text-slate-400">
            {units.toFixed(2)} U
            {stakeLabel && (
              <span className="text-[#7DD3FC]"> · {stakeLabel}</span>
            )}
            {hasResolvedLeg && (
              <span className="ml-1.5 text-slate-300/90">
                · {winCount}/{totalLegs} {totalLegs === 1 ? 'pata' : 'patas'}
              </span>
            )}
          </p>
        </div>
        <span className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-[10.5px] font-bold tracking-wide sm:px-3 sm:text-[11px] ${statePillClass}`}>
          {ticketState.label}
        </span>
      </div>

      <div className="divide-y divide-white/6 px-2 pb-2 sm:px-3">
        {ticket.selecciones.map((sel, idx) => {
          const score = scoresMap.get(sel.partidoId)
          const ev = evals[idx]
          const hasScore = score && score.state !== 'pre' && score.scoreLocal !== null
          return (
            <div
              key={`${sel.partidoId}-${idx}`}
              className="flex items-start justify-between gap-3 px-3.5 py-3 sm:items-center sm:px-4"
            >
              <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center">
                <div className="shrink-0 pt-0.5 sm:pt-0">
                  <MatchupBadges local={sel.local} visitante={sel.visitante} size="sm" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[13.5px] font-semibold leading-snug text-white sm:text-sm">
                    {sel.mercado}{' '}
                    <span className="font-normal text-slate-300/85">
                      ({sel.local?.nombre} vs {sel.visitante?.nombre})
                    </span>
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    {sel.liga}{' '}
                    {hasScore ? (
                      <span className="font-mono-num font-bold text-slate-200">
                        {String(sel.mercado || '').toLowerCase().includes('1h') &&
                        Number.isFinite(score.firstHalfLocal) &&
                        Number.isFinite(score.firstHalfVisitante)
                          ? `· 1H: ${score.firstHalfLocal} - ${score.firstHalfVisitante} · Final: ${score.scoreLocal} - ${score.scoreVisitante}`
                          : `· Marcador: ${score.scoreLocal} - ${score.scoreVisitante}`}
                      </span>
                    ) : (
                      <span>· Pendiente de marcador oficial</span>
                    )}
                  </p>
                  <div className="mt-2 sm:hidden">
                    <LegBadge evaluation={ev} />
                  </div>
                </div>
              </div>
              <div className="hidden shrink-0 sm:block">
                <LegBadge evaluation={ev} />
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

export function ResultadosTab({ bankroll = 0, bankrollCurrency = 'USD' }) {
  const [historial, setHistorial] = useState([])
  const [selectedFecha, setSelectedFecha] = useState('')
  const [scoresMap, setScoresMap] = useState(new Map())
  const [loading, setLoading] = useState(true)
  const [loadingScores, setLoadingScores] = useState(false)
  const [statusFiltro, setStatusFiltro] = useState('todos')
  const [searchQuery, setSearchQuery] = useState('')
  const [lastCheckedAt, setLastCheckedAt] = useState(null)

  const loadHistorial = async () => {
    setLoading(true)
    try {
      const res = await fetch(`./data/historial_boletos.json?t=${Date.now()}`, { cache: 'no-store' })
      if (!res.ok) throw new Error('Sin historial')
      const json = await res.json()
      const arr = Array.isArray(json) ? json : []
      setHistorial(arr)
      if (arr.length > 0 && !selectedFecha) {
        setSelectedFecha(arr[0].fecha)
      }
    } catch {
      setHistorial([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadHistorial()
  }, [])

  const fetchScores = async (fechaIso) => {
    if (!fechaIso) return
    setLoadingScores(true)
    const compact = fechaIso.replaceAll('-', '')
    const map = new Map()
    await Promise.all(
      SCOREBOARD_FEEDS.map(async (f) => {
        try {
          const res = await fetch(`${f.url}?dates=${compact}`)
          if (!res.ok) return
          const j = await res.json()
          for (const ev of j.events || []) {
            const c = ev.competitions?.[0]
            if (!c?.competitors) continue
            const h = c.competitors.find((x) => x.homeAway === 'home') || c.competitors[0]
            const a = c.competitors.find((x) => x.homeAway === 'away') || c.competitors[1]
            const h1 =
              f.deporte === 'nba' && Array.isArray(h.linescores) && h.linescores.length >= 2
                ? h.linescores.slice(0, 2).reduce((sum, q) => sum + Number(q?.value || 0), 0)
                : null
            const a1 =
              f.deporte === 'nba' && Array.isArray(a.linescores) && a.linescores.length >= 2
                ? a.linescores.slice(0, 2).reduce((sum, q) => sum + Number(q?.value || 0), 0)
                : null
            map.set(`${f.deporte}-${ev.id}`, {
              deporte: f.deporte,
              state: ev.status?.type?.state || 'pre',
              scoreLocal: h.score ?? null,
              scoreVisitante: a.score ?? null,
              firstHalfLocal: h1,
              firstHalfVisitante: a1,
            })
          }
        } catch {
          // ignorar feed fallido
        }
      }),
    )
    setScoresMap(map)
    setLastCheckedAt(new Date())
    setLoadingScores(false)
  }

  useEffect(() => {
    if (selectedFecha) fetchScores(selectedFecha)
  }, [selectedFecha])

  const snapshot = useMemo(
    () => historial.find((h) => h.fecha === selectedFecha) || null,
    [historial, selectedFecha],
  )

  const ticketEntries = useMemo(() => {
    if (!snapshot) return []
    const defs = [
      {
        key: 'fut-ds',
        title: 'Fútbol · Doble Segura',
        barClass: 'bg-gradient-to-r from-[#00B4FF] via-[#00C8FF] to-[#0EA5E9]',
        borderClass: 'border-[#00C8FF]/55',
        ticket: snapshot.futbol?.dobleSegura,
      },
      {
        key: 'fut-c1',
        title: 'Fútbol · Combinada 1',
        barClass: 'bg-gradient-to-r from-[#16A34A] via-[#22C55E] to-[#16A34A]',
        borderClass: 'border-[#22C55E]/55',
        ticket: snapshot.futbol?.combinada1,
      },
      {
        key: 'fut-c2',
        title: 'Fútbol · Combinada 2',
        barClass: 'bg-gradient-to-r from-[#F59E0B] via-[#FBBF24] to-[#F59E0B]',
        borderClass: 'border-[#F59E0B]/60',
        titleTextClass: 'text-[#07131F]',
        ticket: snapshot.futbol?.combinada2,
      },
      {
        key: 'nba-ds',
        title: 'NBA · Doble Segura',
        barClass: 'bg-gradient-to-r from-[#00B4FF] via-[#00C8FF] to-[#0EA5E9]',
        borderClass: 'border-[#00C8FF]/55',
        ticket: snapshot.nba?.dobleSegura,
      },
      {
        key: 'nba-c1',
        title: 'NBA · Combinada 1',
        barClass: 'bg-gradient-to-r from-[#16A34A] via-[#22C55E] to-[#16A34A]',
        borderClass: 'border-[#22C55E]/55',
        ticket: snapshot.nba?.combinada1,
      },
      {
        key: 'nba-c2',
        title: 'NBA · Combinada 2',
        barClass: 'bg-gradient-to-r from-[#F59E0B] via-[#FBBF24] to-[#F59E0B]',
        borderClass: 'border-[#F59E0B]/60',
        titleTextClass: 'text-[#07131F]',
        ticket: snapshot.nba?.combinada2,
      },
      {
        key: 'sonador',
        title: `Múltiple · ${snapshot.parleySonador?.cintillo || 'MULTI-DEPORTE'}`,
        barClass: 'bg-gradient-to-r from-[#7C3AED] via-[#8B5CF6] to-[#9333EA]',
        borderClass: 'border-[#9333EA]/60',
        ticket: snapshot.parleySonador,
      },
      {
        key: 'sonador-sgp',
        title: 'Parley Combinado · SGP (Alto Riesgo)',
        barClass: 'bg-gradient-to-r from-[#E11D48] via-[#F43F5E] to-[#BE123C]',
        borderClass: 'border-[#F43F5E]/60',
        ticket: snapshot.parleySonadorCombinado,
      },
    ]
    return defs
      .filter((d) => d.ticket?.selecciones?.length > 0)
      .map((d) => {
        const evals = d.ticket.selecciones.map((sel) =>
          evaluateSelection(sel, scoresMap.get(sel.partidoId)),
        )
        const status = getTicketStatus(evals).key
        const searchBlob = normalizeSearchText(
          [
            d.title,
            ...d.ticket.selecciones.flatMap((s) => {
              const pid = String(s.partidoId || '').toLowerCase()
              const rawDep = String(s.deporte || s.liga || '').toLowerCase()
              const normDeporte =
                pid.startsWith('nba-') || rawDep.includes('nba') || rawDep.includes('basket')
                  ? 'nba'
                  : pid.startsWith('lvbp-') || rawDep.includes('baseball') || rawDep.includes('lvbp') || rawDep.includes('mlb')
                    ? 'lvbp'
                    : 'futbol'
              return [s.mercado, buildMatchSearchIndex({ ...s, deporte: normDeporte })]
            }),
          ]
            .filter(Boolean)
            .join(' '),
        )
        return { ...d, status, searchBlob }
      })
  }, [snapshot, scoresMap])

  const statusCounts = useMemo(() => {
    return {
      todos: ticketEntries.length,
      win: ticketEntries.filter((t) => t.status === 'win').length,
      loss: ticketEntries.filter((t) => t.status === 'loss').length,
      live: ticketEntries.filter((t) => t.status === 'live' || t.status === 'pending').length,
    }
  }, [ticketEntries])

  const filteredTickets = useMemo(() => {
    const tokens = normalizeSearchText(searchQuery).split(' ').filter(Boolean)
    return ticketEntries.filter((t) => {
      if (statusFiltro === 'win' && t.status !== 'win') return false
      if (statusFiltro === 'loss' && t.status !== 'loss') return false
      if (statusFiltro === 'live' && t.status !== 'live' && t.status !== 'pending') return false
      if (tokens.length > 0 && !tokens.every((token) => t.searchBlob.includes(token))) return false
      return true
    })
  }, [ticketEntries, statusFiltro, searchQuery])

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex flex-col items-center gap-2.5 text-center sm:flex-row sm:items-center sm:justify-between sm:text-left">
        <div>
          <h2 className="flex items-center justify-center gap-2 text-lg font-extrabold uppercase tracking-wide text-white sm:justify-start sm:text-xl">
            <CalendarDays className="h-5 w-5 text-[#00C8FF]" />
            Resultados de Parleys
          </h2>
        </div>

        <div className="flex items-center justify-center gap-2 sm:justify-end">
          {historial.length > 0 && (
            <select
              value={selectedFecha}
              onChange={(e) => setSelectedFecha(e.target.value)}
              className="font-mono-num rounded-full border border-white/12 bg-white/6 px-3.5 py-2 text-xs font-semibold text-white outline-none backdrop-blur-xl focus:border-[#38BDF8]"
            >
              {historial.map((h) => (
                <option key={h.fecha} value={h.fecha} className="bg-[#0B1426] text-white">
                  {h.fecha} {h.auditado ? '· Auditado' : '· En seguimiento'}
                </option>
              ))}
            </select>
          )}
          <button
            onClick={() => fetchScores(selectedFecha)}
            disabled={loadingScores || !selectedFecha}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/12 bg-white/6 px-3.5 text-xs font-semibold text-slate-200 backdrop-blur-xl transition hover:border-[#38BDF8]/40 hover:text-[#7DD3FC] disabled:opacity-50"
            title="Refrescar marcadores oficiales en vivo"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingScores ? 'animate-spin' : ''}`} />
            Actualizar
          </button>
        </div>
      </div>

      {lastCheckedAt && (
        <div className="flex justify-center sm:justify-start">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/20 bg-emerald-500/[0.08] px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300">
            <ShieldCheck className="h-3 w-3 shrink-0" />
            <span>Verificado ESPN</span>
            <span className="text-emerald-200/70">·</span>
            <span className="font-mono-num text-emerald-100/90">
              {lastCheckedAt.toLocaleTimeString('es-VE', {
                timeZone: 'America/Caracas',
                hour: 'numeric',
                minute: '2-digit',
              })}{' '}
              VET
            </span>
          </span>
        </div>
      )}

      {!loading && snapshot && ticketEntries.length > 0 && (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex justify-center sm:justify-start">
            <div className="inline-flex max-w-full flex-nowrap items-center rounded-full border border-white/12 bg-white/5 p-1 backdrop-blur-xl">
              {[
                { id: 'todos', label: 'Todos', count: statusCounts.todos },
                { id: 'win', label: 'Ganadas', count: statusCounts.win },
                { id: 'loss', label: 'Falladas', count: statusCounts.loss },
                { id: 'live', label: 'Curso', count: statusCounts.live },
              ].map((item) => {
                const active = statusFiltro === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setStatusFiltro(item.id)}
                    className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold transition sm:px-3 sm:text-xs ${
                      active
                        ? 'bg-[#00C8FF]/22 text-[#7DD3FC] ring-1 ring-[#38BDF8]/35'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <span>{item.label}</span>
                    <span
                      className={`font-mono-num text-[9.5px] ${
                        active ? 'text-[#BAE6FD]' : 'text-slate-500'
                      }`}
                    >
                      {item.count}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="relative w-full sm:w-64">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar equipo, ciudad o mercado..."
              aria-label="Buscar boleto por equipo, liga o mercado"
              className="w-full rounded-full border border-white/12 bg-white/[0.045] py-2 pl-9 pr-9 text-xs text-white placeholder-slate-400/80 outline-none backdrop-blur-xl transition focus:border-[#38BDF8]/55 focus:bg-white/[0.07]"
            />
            <Search
              className="pointer-events-none absolute left-3 top-1/2 z-10 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Limpiar búsqueda"
                className="absolute right-2.5 top-1/2 z-10 inline-flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>
      )}

      {loading ? (
        <div className="gq-card flex h-48 items-center justify-center gap-2 rounded-2xl text-xs text-slate-400">
          <Loader2 className="h-4 w-4 animate-spin text-[#00C8FF]" />
          Cargando historial de boletos…
        </div>
      ) : !snapshot ? (
        <div className="gq-card rounded-2xl p-6 text-center text-xs text-slate-400">
          Sin boletos en el historial.
        </div>
      ) : filteredTickets.length === 0 ? (
        <div className="gq-card rounded-2xl p-6 text-center text-xs text-slate-400">
          No hay boletos que coincidan con el filtro actual.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredTickets.map((entry) => (
            <TicketResultCard
              key={entry.key}
              title={entry.title}
              barClass={entry.barClass}
              borderClass={entry.borderClass}
              titleTextClass={entry.titleTextClass}
              ticket={entry.ticket}
              scoresMap={scoresMap}
              bankroll={bankroll}
              bankrollCurrency={bankrollCurrency}
            />
          ))}
        </div>
      )}
    </div>
  )
}
