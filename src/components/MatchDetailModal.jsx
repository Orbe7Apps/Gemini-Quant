import React, { useEffect, useState } from 'react'
import { X, ShieldCheck, ShieldAlert, Clock, MapPin, BarChart2, CheckCircle2, Activity, HeartPulse, Trophy, Loader2 } from 'lucide-react'
import { TeamBadge } from './TeamBadge'
import { getTrafficLight } from '../utils/format'
import { fetchMatchDetails } from '../utils/espnStats'

function getAppliedRules(match, picks, trampaInfo) {
  const rules = []
  const allText = [trampaInfo?.motivo || '', ...picks.map((p) => `${p.mercado} ${p.nota || ''}`)].join(' ').toLowerCase()
  rules.push(trampaInfo
    ? { label: 'Bloqueo Total · No Tocar · Trampa', desc: 'Excluido de todos los boletos por alto ruido, paridad o fatiga.', tone: 'rose' }
    : { label: 'Pre-partido verificado', desc: 'El encuentro no ha comenzado y superó el filtro de calendario oficial VET.', tone: 'emerald' })
  if (allText.includes('1x') || allText.includes('x2') || allText.includes('dnb')) rules.push({ label: 'Auditoría de Localía (1X / X2 / DNB)', desc: 'Protege el boleto contra el empate.', tone: 'cyan' })
  if (allText.includes('1h') || allText.includes('mitad')) rules.push({ label: 'Protección 1H (1ra Mitad NBA)', desc: 'Reduce el riesgo de desplome en el 4.° cuarto o garbage time.', tone: 'amber' })
  if (allText.includes('-1.5') || allText.includes('bloque bajo') || allText.includes('más de 1.5')) rules.push({ label: 'Veto al -1.5 en Fútbol', desc: 'Se priorizan líneas más seguras y correlacionadas.', tone: 'cyan' })
  if (match?.deporte === 'futbol') rules.push({ label: 'Solo Fútbol Europeo', desc: 'Cumple el alcance obligatorio (cero fútbol de América).', tone: 'cyan' })
  return rules
}

const TONE_MAP = {
  cyan: 'border-[#38BDF8]/25 bg-[#00C8FF]/8 text-[#7DD3FC]',
  emerald: 'border-emerald-400/25 bg-emerald-500/8 text-emerald-300',
  amber: 'border-amber-400/25 bg-amber-500/8 text-amber-300',
  rose: 'border-rose-400/30 bg-rose-500/10 text-rose-300',
}

function ResultPill({ r }) {
  const cls = r === 'G' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/35' : r === 'P' ? 'bg-rose-500/20 text-rose-300 border-rose-400/35' : 'bg-amber-500/20 text-amber-300 border-amber-400/35'
  return <span className={`inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-md border text-[9px] font-bold sm:h-5 sm:w-5 sm:text-[10px] ${cls}`}>{r}</span>
}

export function MatchDetailModal({ open, onClose, partidoId, data }) {
  const [liveStats, setLiveStats] = useState(null)
  const [statsLoading, setStatsLoading] = useState(false)
  const [modalTab, setModalTab] = useState('resumen')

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
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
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
    return () => { cancelled = true }
  }, [open, partidoId, liga, local?.corto, visitante?.corto])

  if (!open || !partidoId || !data) return null
  const rules = getAppliedRules(match, picks, trampaInfo)

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-md sm:items-center sm:p-4" onClick={onClose} role="dialog" aria-modal="true">
      <div
        className="gq-scrollbar gq-modal-in relative max-h-[90vh] w-full max-w-2xl overflow-y-auto overflow-x-hidden rounded-t-[28px] border border-white/14 bg-[#081020]/90 shadow-[0_24px_70px_rgba(0,0,0,0.75)] backdrop-blur-2xl sm:rounded-[26px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 border-b border-white/8 bg-[#081020]/85 px-4 pt-3 pb-2.5 backdrop-blur-2xl sm:px-5">
          <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-white/20 sm:hidden" />
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2 text-white">
              <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${trampaInfo ? 'bg-rose-400 shadow-[0_0_10px_#FB7185]' : 'bg-[#38BDF8] shadow-[0_0_10px_#38BDF8]'}`} />
              {trampaInfo ? <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400" /> : <BarChart2 className="h-4 w-4 shrink-0 text-[#38BDF8]" />}
              <span className="truncate text-xs font-bold tracking-tight sm:text-sm">{liga} · Informe</span>
            </div>
            <button
              onClick={onClose}
              className="shrink-0 rounded-full border border-white/12 bg-white/8 p-1.5 text-slate-200 transition hover:bg-white/15"
              aria-label="Cerrar desglose"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-1 rounded-full border border-white/10 bg-white/5 p-1">
            {[
              { id: 'resumen', label: 'Resumen' },
              { id: 'stats', label: 'Stats' },
              { id: 'bajas', label: 'Bajas' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setModalTab(t.id)}
                className={`rounded-full py-1.5 text-[11.5px] font-semibold transition ${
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

        <div className="space-y-4 p-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:p-5">
          <div className="overflow-hidden rounded-[20px] border border-white/10 bg-white/[0.04] p-3.5 sm:p-4">
            {match?.horaVet && (
              <div className="mb-2.5 flex justify-center sm:hidden">
                <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-[#38BDF8]/25 bg-[#00C8FF]/10 px-2.5 py-0.5 font-mono-num text-[10px] font-semibold text-[#7DD3FC]">
                  <Clock className="h-3 w-3 shrink-0" /> {match.horaVet}
                </span>
              </div>
            )}
            <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-3">
              <div className="flex min-w-0 flex-col items-center gap-1.5 text-center">
                <TeamBadge team={local} size="lg" />
                <p className="w-full truncate text-sm font-bold leading-tight text-white">{local?.nombre}</p>
                <div className="flex max-w-full flex-wrap items-center justify-center gap-1">
                  <span className="font-mono-num rounded-full border border-white/8 bg-white/6 px-2 py-0.5 text-[9.5px] font-medium leading-tight text-slate-300 sm:text-[10px]">{liveStats?.homeRank ? `${liveStats.homeRank} · ` : ''}Local {local?.record ? `· ${local.record}` : ''}</span>
                  {match?.b2bLocal && <span className="rounded-full border border-rose-400/35 bg-rose-500/15 px-1.5 py-0.5 text-[9.5px] font-bold text-rose-300">B2B</span>}
                </div>
                {liveStats?.formLocal?.length > 0 && <div className="mt-1 flex max-w-full flex-wrap items-center justify-center gap-1">{liveStats.formLocal.map((r, i) => <ResultPill key={`fl-${i}`} r={r} />)}</div>}
              </div>
              <div className="flex shrink-0 flex-col items-center gap-1.5 px-1 sm:px-2">
                <span className="text-[11px] font-bold uppercase text-slate-500">VS</span>
                {match?.horaVet && <span className="hidden items-center gap-1 whitespace-nowrap rounded-full border border-[#38BDF8]/25 bg-[#00C8FF]/10 px-2.5 py-0.5 font-mono-num text-[10px] font-semibold text-[#7DD3FC] sm:inline-flex"><Clock className="h-3 w-3 shrink-0" /> {match.horaVet}</span>}
              </div>
              <div className="flex min-w-0 flex-col items-center gap-1.5 text-center">
                <TeamBadge team={visitante} size="lg" />
                <p className="w-full truncate text-sm font-bold leading-tight text-white">{visitante?.nombre}</p>
                <div className="flex max-w-full flex-wrap items-center justify-center gap-1">
                  <span className="font-mono-num rounded-full border border-white/8 bg-white/6 px-2 py-0.5 text-[9.5px] font-medium leading-tight text-slate-300 sm:text-[10px]">{liveStats?.awayRank ? `${liveStats.awayRank} · ` : ''}Visita {visitante?.record ? `· ${visitante.record}` : ''}</span>
                  {match?.b2bVisita && <span className="rounded-full border border-rose-400/35 bg-rose-500/15 px-1.5 py-0.5 text-[9.5px] font-bold text-rose-300">B2B</span>}
                </div>
                {liveStats?.formVisita?.length > 0 && <div className="mt-1 flex max-w-full flex-wrap items-center justify-center gap-1">{liveStats.formVisita.map((r, i) => <ResultPill key={`fv-${i}`} r={r} />)}</div>}
              </div>
            </div>
          </div>

          {modalTab === 'resumen' && (
            <div className="gq-fade-up space-y-3.5">
              {match?.contexto && (
                <div className="flex min-w-0 items-start gap-2 rounded-2xl border border-white/8 bg-white/[0.03] px-3.5 py-2.5 text-xs text-slate-300">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#38BDF8]" />
                  <span className="min-w-0 break-words">{match.contexto}</span>
                </div>
              )}

              {liveStats?.odds && (liveStats.odds.details || liveStats.odds.overUnder !== null) && (
                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-2xl border border-amber-400/20 bg-amber-500/8 px-3 py-2.5">
                    <p className="truncate text-[9.5px] font-semibold uppercase tracking-wide text-amber-300">{liveStats.odds.provider}</p>
                    <p className="font-mono-num mt-0.5 text-[13px] font-bold text-white">{liveStats.odds.details || '—'}</p>
                  </div>
                  <div className="rounded-2xl border border-[#38BDF8]/20 bg-[#00C8FF]/8 px-3 py-2.5">
                    <p className="truncate text-[9.5px] font-semibold uppercase tracking-wide text-[#7DD3FC]">Total O/U</p>
                    <p className="font-mono-num mt-0.5 text-[13px] font-bold text-white">{liveStats.odds.overUnder ?? '—'}</p>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
                    <p className="truncate text-[9.5px] font-semibold uppercase tracking-wide text-slate-400">Cuota O/U</p>
                    <p className="font-mono-num mt-0.5 text-[11.5px] font-semibold text-slate-200">{liveStats.odds.overOdds ?? '—'} / {liveStats.odds.underOdds ?? '—'}</p>
                  </div>
                </div>
              )}

              {trampaInfo && (
                <div className="rounded-2xl border border-rose-400/30 bg-rose-500/10 p-4">
                  <p className="flex items-center gap-1.5 text-xs font-bold text-rose-300">
                    <ShieldAlert className="h-4 w-4" /> Bloqueado (No Tocar · Trampa)
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-200">{trampaInfo.motivo}</p>
                </div>
              )}

              {picks.length > 0 && (
                <div className="space-y-2.5">
                  <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-200">
                    <ShieldCheck className="h-4 w-4 text-[#38BDF8]" /> Análisis de la jugada ({picks.length})
                  </h4>
                  {picks.map((p, idx) => {
                    const light = getTrafficLight(p.probabilidad)
                    return (
                      <div key={`${p.boleto}-${idx}`} className="space-y-2.5 rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className={`text-[11px] font-bold ${p.color}`}>{p.boleto}</span>
                          <span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-bold ${light.bg} ${light.border} ${light.text}`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${light.dot}`} />{light.label} · {p.probabilidad}%
                          </span>
                        </div>
                        <p className="text-sm font-bold text-white">{p.mercado}</p>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                          <div className="gq-bar-grow h-full rounded-full" style={{ width: `${Math.min(100, Math.max(5, p.probabilidad))}%`, backgroundColor: light.color }} />
                        </div>
                        {p.nota && (
                          <div className="space-y-1 pt-0.5">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-[#7DD3FC]">Tesis estadística</p>
                            <p className="text-xs leading-relaxed text-slate-200">{p.nota}</p>
                          </div>
                        )}
                        {p.riesgo && (
                          <div className="rounded-xl border border-amber-400/25 bg-amber-500/8 px-3 py-2">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-amber-300">Riesgo crítico</p>
                            <p className="mt-0.5 text-[11.5px] leading-relaxed text-amber-100/90">{p.riesgo}</p>
                          </div>
                        )}
                        {p.edge && (
                          <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/8 px-3 py-2">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">Lectura vs línea</p>
                            <p className="mt-0.5 text-[11.5px] leading-relaxed text-emerald-100/90">{p.edge}</p>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}

              <div className="space-y-2">
                <h4 className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Criterios aplicados</h4>
                <div className="grid gap-2 sm:grid-cols-2">
                  {rules.map((r) => (
                    <div key={r.label} className={`rounded-2xl border p-2.5 ${TONE_MAP[r.tone] || TONE_MAP.cyan}`}>
                      <p className="flex items-center gap-1.5 text-[11px] font-bold"><CheckCircle2 className="h-3.5 w-3.5 shrink-0" />{r.label}</p>
                      <p className="mt-1 text-[10.5px] leading-snug text-slate-200/85">{r.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {modalTab === 'stats' && (
            <div className="gq-fade-up space-y-3.5">
              {statsLoading ? (
                <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#7DD3FC]">
                    <span className="inline-flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" />Cargando métricas de ESPN…</span>
                    <span className="font-mono-num text-[10px] uppercase tracking-wider text-cyan-300/80">En vivo</span>
                  </div>
                  <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div className="gq-scan-bar h-full w-2/5 rounded-full bg-gradient-to-r from-transparent via-[#38BDF8] to-transparent" />
                  </div>
                  <div className="space-y-2">
                    <div className="gq-skeleton h-7 rounded-xl" /><div className="gq-skeleton h-7 rounded-xl" /><div className="gq-skeleton h-7 rounded-xl" />
                  </div>
                </div>
              ) : liveStats ? (
                <>
                  {liveStats.predictor && (
                    <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
                      <div className="mb-2 flex items-center justify-between text-[11px] font-bold">
                        <span className="text-[#7DD3FC]">{local?.corto} {liveStats.predictor.home.toFixed(1)}%</span>
                        <span className="uppercase tracking-wider text-slate-400">Proyección ESPN</span>
                        <span className="text-amber-300">{liveStats.predictor.away.toFixed(1)}% {visitante?.corto}</span>
                      </div>
                      <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                        <div className="bg-gradient-to-r from-[#0284C7] to-[#38BDF8]" style={{ width: `${liveStats.predictor.home}%` }} />
                        <div className="bg-gradient-to-r from-[#F59E0B] to-[#FBBF24]" style={{ width: `${liveStats.predictor.away}%` }} />
                      </div>
                    </div>
                  )}

                  {liveStats.stats.length > 0 && (
                    <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">
                      <div className="grid grid-cols-3 bg-white/[0.06] px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        <span className="text-left text-[#7DD3FC]">{local?.nombre}</span>
                        <span className="text-center">Métrica</span>
                        <span className="text-right text-amber-300">{visitante?.nombre}</span>
                      </div>
                      <div className="divide-y divide-white/6">
                        {liveStats.stats.map((st) => (
                          <div key={st.name} className="grid grid-cols-3 items-center px-3 py-2.5 text-xs">
                            <span className="font-mono-num font-bold text-white">{st.home}</span>
                            <span className="text-center text-[11px] text-slate-400">{st.label}</span>
                            <span className="font-mono-num text-right font-bold text-white">{st.away}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {liveStats.lastFive.length > 0 && (
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {liveStats.lastFive.map((group) => (
                        <div key={group.team} className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
                          <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-300">Últimos 5 · {group.team}</p>
                          <div className="space-y-1.5">
                            {group.games.map((g, i) => (
                              <div key={`${group.team}-${i}`} className="flex items-center justify-between text-[11px]">
                                <div className="flex items-center gap-2"><ResultPill r={g.result} /><span className="text-slate-300">{g.homeAway === 'V' ? '@' : 'vs'} {g.opponent}</span></div>
                                <span className="font-mono-num font-semibold text-slate-200">{g.score}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {!liveStats.predictor && liveStats.stats.length === 0 && liveStats.lastFive.length === 0 && (
                    <p className="rounded-2xl border border-white/8 bg-white/[0.03] px-4 py-6 text-center text-xs text-slate-400">
                      <Activity className="mx-auto mb-1.5 h-4 w-4 text-slate-500" />
                      Sin estadísticas extendidas disponibles todavía.
                    </p>
                  )}
                </>
              ) : (
                <p className="rounded-2xl border border-white/8 bg-white/[0.03] px-4 py-6 text-center text-xs text-slate-400">
                  No hay estadísticas extendidas disponibles para este encuentro.
                </p>
              )}
            </div>
          )}

          {modalTab === 'bajas' && (
            <div className="gq-fade-up space-y-3.5">
              {statsLoading ? (
                <div className="space-y-2 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                  <div className="gq-skeleton h-7 rounded-xl" />
                  <div className="gq-skeleton h-7 rounded-xl" />
                </div>
              ) : (
                <>
                  {liveStats?.injuries?.length > 0 ? (
                    <div className="rounded-2xl border border-amber-400/25 bg-amber-500/8 p-3.5">
                      <p className="mb-2.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-amber-300">
                        <HeartPulse className="h-3.5 w-3.5" /> Parte médico / bajas
                      </p>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {liveStats.injuries.map((group) => (
                          <div key={group.team}>
                            <p className="text-[11px] font-bold text-white">{group.team}</p>
                            <ul className="mt-1 space-y-1 text-[11px] text-slate-300">
                              {group.items.map((it, i) => (
                                <li key={`${group.team}-inj-${i}`}>
                                  • <span className="font-semibold text-white">{it.name}</span> — <span className="text-amber-300">{it.status}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <p className="rounded-2xl border border-white/8 bg-white/[0.03] px-4 py-5 text-center text-xs text-slate-400">
                      Sin bajas reportadas en ESPN para este encuentro.
                    </p>
                  )}

                  {liveStats?.leaders?.length > 0 && (
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {liveStats.leaders.map((group) => (
                        <div key={group.team} className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5">
                          <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-200">
                            <Trophy className="h-3.5 w-3.5 text-amber-400" /> Líderes · {group.team}
                          </p>
                          <div className="space-y-1.5">
                            {group.items.map((item, i) => (
                              <div key={`${group.team}-l-${i}`} className="flex items-center justify-between gap-2 text-[11px]">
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
