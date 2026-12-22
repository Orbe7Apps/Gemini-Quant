import React, { useEffect, useState } from 'react'
import { X, ShieldCheck, ShieldAlert, Clock, MapPin, BarChart2, CheckCircle2, Activity, HeartPulse, Trophy, Loader2 } from 'lucide-react'
import { TeamBadge } from './TeamBadge'
import { getTrafficLight } from '../utils/format'
import { fetchMatchDetails } from '../utils/espnStats'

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
  const cls = r === 'G' ? 'bg-emerald-500/18 text-emerald-300 border-emerald-400/30' : r === 'P' ? 'bg-rose-500/18 text-rose-300 border-rose-400/30' : 'bg-amber-500/18 text-amber-300 border-amber-400/30'
  return <span className={`inline-flex h-[17px] w-[17px] shrink-0 items-center justify-center rounded-md border text-[9px] font-bold ${cls}`}>{r}</span>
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
  const [closing, setClosing] = useState(false)
  const closeMs = motion === 'reducida' ? 20 : motion === 'rapida' ? 165 : 295

  const handleClose = () => {
    if (closing) return
    setClosing(true)
    window.setTimeout(() => {
      setClosing(false)
      onClose()
    }, closeMs)
  }
  const switchModalTab = (next) => {
    if (next === modalTab) return
    setModalTabExiting(true)
    window.setTimeout(() => {
      setModalTab(next)
      setModalTabExiting(false)
    }, 110)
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
    collect(data.parleySonador, 'Parley Soñador', 'text-purple-300')
  }
  const trampaInfo = data?.futbol?.trampa?.find((t) => t.partidoId === partidoId) || data?.nba?.trampa?.find((t) => t.partidoId === partidoId) || null
  const local = match?.local || picks[0]?.local || trampaInfo?.local
  const visitante = match?.visitante || picks[0]?.visitante || trampaInfo?.visitante
  const liga = match?.liga || picks[0]?.liga || trampaInfo?.liga || ''

  useEffect(() => {
    if (open) setModalTab('resumen')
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

  if (!open || !partidoId || !data) return null
  const rules = getAppliedRules(match, picks, trampaInfo)

  return (
    <div
      className={`fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-0 backdrop-blur-md sm:items-center sm:p-4 ${closing ? 'gq-backdrop-out' : 'gq-backdrop-in'}`}
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`gq-scrollbar relative max-h-[76vh] w-full max-w-xl overflow-y-auto overflow-x-hidden rounded-t-[28px] border border-white/14 bg-gradient-to-b from-[#0E182B]/86 to-[#070D1B]/92 shadow-[0_-12px_60px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-2xl sm:max-h-[82vh] sm:rounded-[26px] ${closing ? 'gq-modal-out' : 'gq-modal-in'}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header compacto glass */}
        <div className="sticky top-0 z-10 border-b border-white/8 bg-[#0B1426]/80 px-4 pt-2.5 pb-2.5 backdrop-blur-2xl">
          <div className="mx-auto mb-2 h-1 w-9 rounded-full bg-white/20 sm:hidden" />
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2 text-white">
              <span className={`h-2 w-2 shrink-0 rounded-full ${trampaInfo ? 'bg-rose-400 shadow-[0_0_8px_#FB7185]' : 'bg-[#38BDF8] shadow-[0_0_8px_#38BDF8]'}`} />
              {trampaInfo ? <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-rose-400" /> : <BarChart2 className="h-3.5 w-3.5 shrink-0 text-[#38BDF8]" />}
              <span className="truncate text-[12px] font-bold tracking-tight">{liga}</span>
              {match?.horaVet && (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/10 bg-white/[0.06] px-2 py-0.5 font-mono-num text-[10px] font-medium text-slate-300">
                  <Clock className="h-2.5 w-2.5 text-[#38BDF8]" />
                  {match.horaVet.replace(' VET', '')}
                </span>
              )}
            </div>
            <button
              onClick={handleClose}
              className="shrink-0 rounded-full border border-white/12 bg-white/[0.07] p-1 text-slate-200 transition hover:bg-white/15"
              aria-label="Cerrar desglose"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Matchup estilo Quant Terminal Minimal Glass */}
          <div
            className="relative mt-2.5 overflow-hidden rounded-2xl border border-white/10 px-3 py-2.5"
            style={{
              background:
                liveStats?.live?.state === 'in'
                  ? 'radial-gradient(ellipse 80% 120% at 50% 0%, rgba(var(--gq-accent-rgb), 0.16), rgba(255,255,255,0.03) 70%)'
                  : 'rgba(255,255,255,0.035)',
            }}
          >
            <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <TeamBadge team={local} size="sm" />
                <div className="min-w-0">
                  <p className="truncate text-[12.5px] font-bold leading-tight text-white">{local?.nombre}</p>
                  <div className="mt-0.5 flex items-center gap-1">
                    {local?.record && <span className="font-mono-num text-[9.5px] text-slate-400">{local.record}</span>}
                    {match?.b2bLocal && <span className="rounded-full bg-rose-500/20 px-1.5 text-[8.5px] font-bold text-rose-300">B2B</span>}
                  </div>
                </div>
              </div>
              {liveStats?.live && (liveStats.live.state === 'in' || liveStats.live.state === 'post') && liveStats.live.scoreHome !== null && liveStats.live.scoreAway !== null ? (
                <div className="flex flex-col items-center px-1.5">
                  <div className="flex items-center gap-1.5 font-mono-num text-[20px] font-extrabold leading-none tracking-tight text-white">
                    <span>{liveStats.live.scoreHome}</span>
                    <span className="text-[11px] font-medium text-white/30">:</span>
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
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">vs</span>
              )}
              <div className="flex min-w-0 items-center justify-end gap-2 text-right">
                <div className="min-w-0">
                  <p className="truncate text-[12.5px] font-bold leading-tight text-white">{visitante?.nombre}</p>
                  <div className="mt-0.5 flex items-center justify-end gap-1">
                    {match?.b2bVisita && <span className="rounded-full bg-rose-500/20 px-1.5 text-[8.5px] font-bold text-rose-300">B2B</span>}
                    {visitante?.record && <span className="font-mono-num text-[9.5px] text-slate-400">{visitante.record}</span>}
                  </div>
                </div>
                <TeamBadge team={visitante} size="sm" />
              </div>
            </div>

            {/* Barra de dominio / momentum en vivo (solo si hay posesión o TC%) */}
            {(() => {
              const dom = liveStats?.stats?.find((s) => s.name === 'possessionPct' || s.name === 'fieldGoalPct')
              if (!dom || (liveStats?.live?.state !== 'in' && liveStats?.live?.state !== 'post')) return null
              const hv = parseStatNum(dom.home)
              const av = parseStatNum(dom.away)
              if (hv === null || av === null || hv + av <= 0) return null
              const hp = (hv / (hv + av)) * 100
              return (
                <div className="mt-2.5 space-y-1 border-t border-white/6 pt-2">
                  <div className="flex items-center justify-between text-[9px] font-semibold uppercase tracking-wider text-slate-400">
                    <span className="font-mono-num text-[#7DD3FC]">{dom.home}%</span>
                    <span>Dominio · {dom.name === 'possessionPct' ? 'Posesión' : 'Efectividad TC'}</span>
                    <span className="font-mono-num text-amber-300">{dom.away}%</span>
                  </div>
                  <div className="flex h-1 w-full overflow-hidden rounded-full bg-white/10 gap-0.5">
                    <div className="rounded-l-full bg-gradient-to-r from-[#0284C7] to-[#38BDF8] transition-all duration-500" style={{ width: `${hp}%` }} />
                    <div className="rounded-r-full bg-gradient-to-r from-[#F59E0B] to-[#FBBF24] transition-all duration-500" style={{ width: `${100 - hp}%` }} />
                  </div>
                </div>
              )
            })()}
          </div>

          {/* Pestañas compactas pill glass */}
          <div className="mt-2.5 grid grid-cols-3 gap-1 rounded-full border border-white/10 bg-white/[0.04] p-0.5">
            {[
              { id: 'resumen', label: 'Resumen' },
              { id: 'stats', label: 'Stats' },
              { id: 'bajas', label: 'Bajas' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => switchModalTab(t.id)}
                className={`rounded-full py-1 text-[11px] font-semibold transition ${
                  modalTab === t.id
                    ? 'bg-[#00C8FF]/22 text-[#7DD3FC] ring-1 ring-[#38BDF8]/35'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Contenido compacto y respirable */}
        <div className="space-y-3 p-3.5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          {modalTab === 'resumen' && (
            <div className={modalTabExiting ? 'gq-fade-out space-y-2.5' : 'gq-fade-up space-y-2.5'}>
              {/* Fila fija de Línea / O/U con skeleton mientras carga (siempre arriba, sin salto brusco) */}
              {statsLoading && !liveStats ? (
                <div className="grid grid-cols-3 gap-1.5" aria-label="Cargando líneas">
                  {['Línea', 'Total O/U', 'Cuota O/U'].map((lbl) => (
                    <div key={lbl} className="rounded-2xl border border-white/8 bg-white/[0.035] px-2.5 py-2 text-center">
                      <p className="truncate text-[9px] font-semibold uppercase tracking-wide text-slate-500">{lbl}</p>
                      <div className="gq-skeleton mx-auto mt-1 h-4 w-12 rounded-md" />
                    </div>
                  ))}
                </div>
              ) : liveStats?.odds && (liveStats.odds.details || liveStats.odds.overUnder !== null) ? (
                <div className="grid grid-cols-3 gap-1.5 transition-opacity duration-300">
                  <div className="rounded-2xl border border-white/8 bg-white/[0.035] px-2.5 py-2 text-center">
                    <p className="truncate text-[9px] font-semibold uppercase tracking-wide text-slate-400">Línea</p>
                    <p className="font-mono-num mt-0.5 text-[12px] font-bold text-amber-300">{liveStats.odds.details || '—'}</p>
                  </div>
                  <div className="rounded-2xl border border-white/8 bg-white/[0.035] px-2.5 py-2 text-center">
                    <p className="truncate text-[9px] font-semibold uppercase tracking-wide text-slate-400">Total O/U</p>
                    <p className="font-mono-num mt-0.5 text-[12px] font-bold text-[#7DD3FC]">{liveStats.odds.overUnder ?? '—'}</p>
                  </div>
                  <div className="rounded-2xl border border-white/8 bg-white/[0.035] px-2.5 py-2 text-center">
                    <p className="truncate text-[9px] font-semibold uppercase tracking-wide text-slate-400">Cuota O/U</p>
                    <p className="font-mono-num mt-0.5 text-[10.5px] font-semibold text-slate-200">{liveStats.odds.overOdds ?? '—'}/{liveStats.odds.underOdds ?? '—'}</p>
                  </div>
                </div>
              ) : null}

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
                          className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 ${
                            isRed
                              ? 'border-rose-400/25 bg-rose-500/[0.09]'
                              : isAway
                                ? 'border-amber-400/20 bg-amber-500/[0.06]'
                                : 'border-emerald-400/20 bg-emerald-500/[0.06]'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2">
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
                              <p className="truncate text-[12px] font-bold text-white leading-tight">
                                {isRed ? '🟥 ' : '⚽ '}
                                {ev.player}
                              </p>
                              <p className="truncate text-[9.5px] text-slate-400">
                                {ev.label}{ev.teamName ? ` · ${ev.teamName}` : ''}
                              </p>
                            </div>
                          </div>
                          <span className="shrink-0 rounded-full border border-white/10 bg-black/25 px-2 py-0.5 text-[9.5px] font-semibold uppercase text-slate-300">
                            {ev.side === 'home' ? 'Local' : ev.side === 'away' ? 'Visita' : ev.label}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {liveStats?.live?.periods?.length > 0 && (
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

              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {rules.map((r) => (
                  <span key={r.label} className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-semibold ${TONE_MAP[r.tone] || TONE_MAP.cyan}`}>
                    <CheckCircle2 className="h-3 w-3 shrink-0" />{r.label}
                  </span>
                ))}
              </div>

              {match?.contexto && (
                <div className="flex items-center gap-1.5 px-1 text-[10.5px] text-slate-400">
                  <MapPin className="h-3 w-3 shrink-0 text-[#38BDF8]/80" />
                  <span className="truncate">{match.contexto}</span>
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
                    <span className="font-mono-num text-[9.5px] uppercase text-slate-400">ESPN</span>
                  </div>
                  <div className="relative h-1 w-full overflow-hidden rounded-full bg-white/10">
                    <div className="gq-scan-bar h-full w-2/5 rounded-full bg-gradient-to-r from-transparent via-[#38BDF8] to-transparent" />
                  </div>
                  <div className="gq-skeleton h-6 rounded-xl" />
                  <div className="gq-skeleton h-6 rounded-xl" />
                </div>
              ) : liveStats ? (
                <>
                  {liveStats.predictor && (
                    <div className="rounded-2xl border border-white/8 bg-white/[0.035] p-3">
                      <div className="mb-1.5 flex items-center justify-between text-[10.5px] font-bold">
                        <span className="text-[#7DD3FC]">{local?.corto} {liveStats.predictor.home.toFixed(1)}%</span>
                        <span className="uppercase tracking-wider text-slate-400">Proyección</span>
                        <span className="text-amber-300">{liveStats.predictor.away.toFixed(1)}% {visitante?.corto}</span>
                      </div>
                      <div className="flex h-2 w-full overflow-hidden rounded-full bg-white/10">
                        <div className="bg-gradient-to-r from-[#0284C7] to-[#38BDF8]" style={{ width: `${liveStats.predictor.home}%` }} />
                        <div className="bg-gradient-to-r from-[#F59E0B] to-[#FBBF24]" style={{ width: `${liveStats.predictor.away}%` }} />
                      </div>
                    </div>
                  )}

                  {/* Comparativa visual en barras enfrentadas Minimal Glass */}
                  {(() => {
                    const statsRows = buildStatsWithAverages(match, liveStats, local, visitante)
                    if (statsRows.length === 0) return null
                    return (
                      <div className="space-y-2 rounded-2xl border border-white/8 bg-white/[0.035] p-3">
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
                        {statsRows.map((st) => {
                          const hVal = parseStatNum(st.home)
                          const aVal = parseStatNum(st.away)
                          const sum = hVal !== null && aVal !== null && hVal + aVal > 0 ? hVal + aVal : null
                          const hPct = sum ? (hVal / sum) * 100 : 50
                          const aPct = sum ? (aVal / sum) * 100 : 50
                          return (
                            <div key={st.name} className="space-y-1">
                              <div className="flex items-center justify-between text-[11px]">
                                <span className="font-mono-num font-bold text-[#7DD3FC]">{st.home}</span>
                                <span className="text-[10px] font-medium text-slate-400">{st.label}</span>
                                <span className="font-mono-num font-bold text-amber-300">{st.away}</span>
                              </div>
                              {sum !== null && (
                                <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-white/8 gap-0.5">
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

                  {!liveStats.predictor && liveStats.stats.length === 0 && liveStats.lastFive.length === 0 && (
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
                      <div className="grid gap-2 sm:grid-cols-2">
                        {liveStats.injuries.map((group) => (
                          <div key={group.team}>
                            <p className="text-[10.5px] font-bold text-white">{group.team}</p>
                            <ul className="mt-1 space-y-0.5 text-[10.5px] text-slate-300">
                              {group.items.map((it, i) => (
                                <li key={`${group.team}-inj-${i}`}>
                                  • <span className="font-semibold text-white">{it.name}</span> <span className="text-amber-300">({it.status})</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <p className="rounded-2xl border border-white/8 bg-white/[0.03] px-4 py-4 text-center text-xs text-slate-400">
                      Sin bajas reportadas en ESPN.
                    </p>
                  )}

                  {liveStats?.leaders?.length > 0 && (
                    <div className="grid gap-2 sm:grid-cols-2">
                      {liveStats.leaders.map((group) => (
                        <div key={group.team} className="rounded-2xl border border-white/8 bg-white/[0.035] p-3">
                          <p className="mb-1.5 flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wide text-slate-200">
                            <Trophy className="h-3 w-3 text-amber-400" /> {group.team}
                          </p>
                          <div className="space-y-1">
                            {group.items.map((item, i) => (
                              <div key={`${group.team}-l-${i}`} className="flex items-center justify-between gap-2 text-[10.5px]">
                                <span className="truncate text-slate-400">{item.category}</span>
                                <span className="shrink-0 font-semibold text-slate-100">
                                  {item.player} <span className="font-mono-num text-[#7DD3FC]">{item.value}</span>
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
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
