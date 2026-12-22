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
  cyan: 'border-[#00C8FF]/35 bg-[#00C8FF]/10 text-[#38BDF8]',
  emerald: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300',
  amber: 'border-amber-500/35 bg-amber-500/10 text-amber-300',
  rose: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
}

function ResultPill({ r }) {
  const cls = r === 'G' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' : r === 'P' ? 'bg-rose-500/20 text-rose-300 border-rose-500/40' : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
  return <span className={`inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded border text-[9px] font-extrabold sm:h-5 sm:w-5 sm:text-[10px] ${cls}`}>{r}</span>
}

export function MatchDetailModal({ open, onClose, partidoId, data }) {
  const [liveStats, setLiveStats] = useState(null)
  const [statsLoading, setStatsLoading] = useState(false)
  const match = data?.cartelera?.find((m) => m.id === partidoId) || null
  const picks = []
  if (data && partidoId) {
    const collect = (t, label, color) => t?.selecciones?.forEach((s) => { if (s.partidoId === partidoId) picks.push({ ...s, boleto: label, color }) })
    collect(data.futbol?.dobleSegura, 'Fútbol · Doble Segura', 'text-[#38BDF8]')
    collect(data.futbol?.combinada1, 'Fútbol · Combinada 1', 'text-emerald-400')
    collect(data.futbol?.combinada2, 'Fútbol · Combinada 2', 'text-amber-300')
    collect(data.nba?.dobleSegura, 'NBA · Doble Segura', 'text-[#38BDF8]')
    collect(data.nba?.combinada1, 'NBA · Combinada 1', 'text-emerald-400')
    collect(data.nba?.combinada2, 'NBA · Combinada 2', 'text-amber-300')
    collect(data.parleySonador, 'Parley Soñador', 'text-purple-300')
  }
  const trampaInfo = data?.futbol?.trampa?.find((t) => t.partidoId === partidoId) || data?.nba?.trampa?.find((t) => t.partidoId === partidoId) || null
  const local = match?.local || picks[0]?.local || trampaInfo?.local
  const visitante = match?.visitante || picks[0]?.visitante || trampaInfo?.visitante
  const liga = match?.liga || picks[0]?.liga || trampaInfo?.liga || ''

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-4 backdrop-blur-sm" onClick={onClose} role="dialog" aria-modal="true">
      <div className="gq-card gq-scrollbar gq-modal-in relative max-h-[90vh] w-full max-w-2xl overflow-y-auto overflow-x-hidden rounded-2xl border border-[#00C8FF]/45 shadow-[0_24px_60px_rgba(0,0,0,0.65)]" onClick={(e) => e.stopPropagation()}>
        <div className={`sticky top-0 z-10 flex items-center justify-between gap-2 px-4 py-3 sm:px-5 ${trampaInfo ? 'bg-gradient-to-r from-[#F43F5E] to-[#E11D48]' : 'bg-gradient-to-r from-[#0284C7] via-[#00B4FF] to-[#0369A1]'}`}>
          <div className="flex min-w-0 items-center gap-2 text-white">{trampaInfo ? <ShieldAlert className="h-4.5 w-4.5 shrink-0" /> : <BarChart2 className="h-4.5 w-4.5 shrink-0" />}<span className="truncate text-xs font-extrabold uppercase tracking-wider sm:text-sm">{liga} · Informe Estadístico</span></div>
          <button onClick={onClose} className="shrink-0 rounded-lg bg-black/25 p-1.5 text-white transition hover:bg-black/45" aria-label="Cerrar desglose"><X className="h-4 w-4" /></button>
        </div>
        <div className="space-y-4 p-3 sm:p-5">
          <div className="overflow-hidden rounded-xl border border-slate-700/60 bg-[#0A1624]/80 p-3 sm:p-4">
            {match?.horaVet && (
              <div className="mb-2.5 flex justify-center sm:hidden">
                <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-[#00C8FF]/30 bg-[#00C8FF]/10 px-2.5 py-0.5 font-mono-num text-[10px] font-bold text-[#38BDF8]">
                  <Clock className="h-3 w-3 shrink-0" /> {match.horaVet}
                </span>
              </div>
            )}
            <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-3">
              <div className="flex min-w-0 flex-col items-center gap-1.5 text-center">
                <TeamBadge team={local} size="lg" />
                <p className="w-full truncate text-sm font-extrabold leading-tight text-white">{local?.nombre}</p>
                <div className="flex max-w-full flex-wrap items-center justify-center gap-1">
                  <span className="font-mono-num rounded bg-slate-800 px-1.5 py-0.5 text-[9.5px] font-semibold leading-tight text-slate-300 sm:px-2 sm:text-[10px]">{liveStats?.homeRank ? `${liveStats.homeRank} · ` : ''}Local {local?.record ? `· ${local.record}` : ''}</span>
                  {match?.b2bLocal && <span className="rounded border border-rose-500/45 bg-rose-500/15 px-1.5 py-0.5 text-[9.5px] font-extrabold text-rose-300">B2B</span>}
                </div>
                {liveStats?.formLocal?.length > 0 && <div className="mt-1 flex max-w-full flex-wrap items-center justify-center gap-1">{liveStats.formLocal.map((r, i) => <ResultPill key={`fl-${i}`} r={r} />)}</div>}
              </div>
              <div className="flex shrink-0 flex-col items-center gap-1.5 px-1 sm:px-2">
                <span className="text-xs font-extrabold uppercase text-slate-500">VS</span>
                {match?.horaVet && <span className="hidden items-center gap-1 whitespace-nowrap rounded-full border border-[#00C8FF]/30 bg-[#00C8FF]/10 px-2.5 py-0.5 font-mono-num text-[10px] font-bold text-[#38BDF8] sm:inline-flex"><Clock className="h-3 w-3 shrink-0" /> {match.horaVet}</span>}
              </div>
              <div className="flex min-w-0 flex-col items-center gap-1.5 text-center">
                <TeamBadge team={visitante} size="lg" />
                <p className="w-full truncate text-sm font-extrabold leading-tight text-white">{visitante?.nombre}</p>
                <div className="flex max-w-full flex-wrap items-center justify-center gap-1">
                  <span className="font-mono-num rounded bg-slate-800 px-1.5 py-0.5 text-[9.5px] font-semibold leading-tight text-slate-300 sm:px-2 sm:text-[10px]">{liveStats?.awayRank ? `${liveStats.awayRank} · ` : ''}Visita {visitante?.record ? `· ${visitante.record}` : ''}</span>
                  {match?.b2bVisita && <span className="rounded border border-rose-500/45 bg-rose-500/15 px-1.5 py-0.5 text-[9.5px] font-extrabold text-rose-300">B2B</span>}
                </div>
                {liveStats?.formVisita?.length > 0 && <div className="mt-1 flex max-w-full flex-wrap items-center justify-center gap-1">{liveStats.formVisita.map((r, i) => <ResultPill key={`fv-${i}`} r={r} />)}</div>}
              </div>
            </div>
          </div>
          {match?.contexto && <div className="flex min-w-0 items-start gap-2 rounded-xl border border-slate-800 bg-[#0A1624]/60 px-3.5 py-2.5 text-xs text-slate-300"><MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#00C8FF]" /><span className="min-w-0 break-words">{match.contexto}</span></div>}
          {liveStats?.odds && (liveStats.odds.details || liveStats.odds.overUnder !== null) && (
            <div className="gq-fade-up grid gap-2.5 sm:grid-cols-3">
              <div className="rounded-xl border border-amber-500/35 bg-amber-500/8 px-3 py-2.5"><p className="text-[10px] font-bold uppercase tracking-wider text-amber-300">Línea ({liveStats.odds.provider})</p><p className="font-mono-num mt-0.5 text-sm font-extrabold text-white">{liveStats.odds.details || '—'}</p></div>
              <div className="rounded-xl border border-[#00C8FF]/35 bg-[#00C8FF]/8 px-3 py-2.5"><p className="text-[10px] font-bold uppercase tracking-wider text-[#38BDF8]">Total (Over / Under)</p><p className="font-mono-num mt-0.5 text-sm font-extrabold text-white">{liveStats.odds.overUnder ?? '—'}</p></div>
              <div className="rounded-xl border border-slate-700/70 bg-[#0A1624]/75 px-3 py-2.5"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Cuota O / U</p><p className="font-mono-num mt-0.5 text-xs font-bold text-slate-200">{liveStats.odds.overOdds ?? '—'} / {liveStats.odds.underOdds ?? '—'}</p></div>
            </div>
          )}
          {liveStats?.predictor && (
            <div className="gq-fade-up rounded-xl border border-[#00C8FF]/35 bg-[#0A1624]/80 p-3.5">
              <div className="mb-2 flex items-center justify-between text-[11px] font-bold">
                <span className="text-[#38BDF8]">{local?.corto} {liveStats.predictor.home.toFixed(1)}%</span>
                <span className="uppercase tracking-wider text-slate-400">Proyección Pre-Partido</span>
                <span className="text-amber-300">{liveStats.predictor.away.toFixed(1)}% {visitante?.corto}</span>
              </div>
              <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div className="bg-gradient-to-r from-[#0284C7] to-[#00C8FF]" style={{ width: `${liveStats.predictor.home}%` }} />
                <div className="bg-gradient-to-r from-[#F59E0B] to-[#D97706]" style={{ width: `${liveStats.predictor.away}%` }} />
              </div>
            </div>
          )}
          {trampaInfo && (
            <div className="rounded-xl border border-[#F43F5E]/45 bg-[#F43F5E]/10 p-4">
              <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-rose-300"><ShieldAlert className="h-4 w-4" /> Por qué está bloqueado (No Tocar · Trampa)</p>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-200">{trampaInfo.motivo}</p>
            </div>
          )}
          {picks.length > 0 && (
            <div className="space-y-2.5">
              <h4 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-white"><ShieldCheck className="h-4 w-4 text-[#00C8FF]" />Análisis Crítico de la Jugada ({picks.length})</h4>
              {picks.map((p, idx) => {
                const light = getTrafficLight(p.probabilidad)
                return (
                  <div key={`${p.boleto}-${idx}`} className="rounded-xl border border-slate-700/70 bg-[#0A1624]/75 p-3.5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className={`text-[11px] font-bold uppercase tracking-wide ${p.color}`}>{p.boleto}</span>
                      <span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-bold ${light.bg} ${light.border} ${light.text}`}><span className={`h-1.5 w-1.5 rounded-full ${light.dot}`} />{light.label} · {p.probabilidad}%</span>
                    </div>
                    <p className="text-sm font-bold text-white">{p.mercado}</p>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800"><div className="gq-bar-grow h-full rounded-full" style={{ width: `${Math.min(100, Math.max(5, p.probabilidad))}%`, backgroundColor: light.color }} /></div>
                    {p.nota && (
                      <div className="space-y-1 pt-0.5">
                        <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#38BDF8]">Tesis Estadística</p>
                        <p className="text-xs leading-relaxed text-slate-200">{p.nota}</p>
                      </div>
                    )}
                    {p.riesgo && (
                      <div className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-2">
                        <p className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300">Contra-análisis · Riesgo Crítico</p>
                        <p className="mt-0.5 text-[11.5px] leading-relaxed text-amber-100/90">{p.riesgo}</p>
                      </div>
                    )}
                    {p.edge && (
                      <div className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-2">
                        <p className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">Lectura vs Línea / Valor</p>
                        <p className="mt-0.5 text-[11.5px] leading-relaxed text-emerald-100/90">{p.edge}</p>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
          <div className="space-y-3">
            <h4 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-white"><Activity className="h-4 w-4 text-[#00C8FF]" />Estadísticas Reales de Temporada (ESPN)</h4>
            {statsLoading ? (
              <div className="space-y-3 rounded-2xl border border-[#00C8FF]/30 bg-[#0A1624]/85 p-4">
                <div className="flex items-center justify-between text-xs font-semibold text-[#38BDF8]">
                  <span className="inline-flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" />Analizando métricas, cuotas, bajas y últimos 5…</span>
                  <span className="font-mono-num text-[10px] uppercase tracking-wider text-cyan-300/80">ESPN en vivo</span>
                </div>
                <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div className="gq-scan-bar h-full w-2/5 rounded-full bg-gradient-to-r from-transparent via-[#00C8FF] to-transparent" />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="gq-skeleton h-12 rounded-xl" /><div className="gq-skeleton h-12 rounded-xl" /><div className="gq-skeleton h-12 rounded-xl" />
                </div>
                <div className="space-y-2">
                  <div className="gq-skeleton h-7 rounded-lg" /><div className="gq-skeleton h-7 rounded-lg" /><div className="gq-skeleton h-7 rounded-lg" />
                </div>
              </div>
            ) : liveStats ? (
              <div className="gq-fade-up space-y-3">
                {liveStats.stats.length > 0 && (
                  <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#0A1624]/75">
                    <div className="grid grid-cols-3 bg-[#0E1F30] px-3 py-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                      <span className="text-left text-[#38BDF8]">{local?.nombre}</span><span className="text-center">Métrica</span><span className="text-right text-amber-300">{visitante?.nombre}</span>
                    </div>
                    <div className="divide-y divide-slate-800/80">
                      {liveStats.stats.map((st) => (
                        <div key={st.name} className="grid grid-cols-3 items-center px-3 py-2 text-xs">
                          <span className="font-mono-num font-bold text-white">{st.home}</span><span className="text-center text-[11px] text-slate-400">{st.label}</span><span className="font-mono-num text-right font-bold text-white">{st.away}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {liveStats.lastFive.length > 0 && (
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {liveStats.lastFive.map((group) => (
                      <div key={group.team} className="rounded-xl border border-slate-800 bg-[#0A1624]/70 p-3">
                        <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wide text-slate-300">Últimos 5 · {group.team}</p>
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
                {liveStats.leaders.length > 0 && (
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {liveStats.leaders.map((group) => (
                      <div key={group.team} className="rounded-xl border border-slate-800 bg-[#0A1624]/70 p-3">
                        <p className="mb-2 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-slate-300"><Trophy className="h-3.5 w-3.5 text-amber-400" />Líderes · {group.team}</p>
                        <div className="space-y-1">
                          {group.items.map((item, i) => (
                            <div key={`${group.team}-l-${i}`} className="flex items-center justify-between gap-2 text-[11px]">
                              <span className="truncate text-slate-400">{item.category}</span>
                              <span className="shrink-0 font-semibold text-slate-100">{item.player} <span className="font-mono-num text-[#38BDF8]">{item.value}</span></span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                {liveStats.injuries.length > 0 && (
                  <div className="rounded-xl border border-amber-500/35 bg-amber-500/8 p-3">
                    <p className="mb-2 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-amber-300"><HeartPulse className="h-3.5 w-3.5" />Parte Médico / Bajas Reportadas</p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {liveStats.injuries.map((group) => (
                        <div key={group.team}>
                          <p className="text-[10.5px] font-bold text-slate-200">{group.team}</p>
                          <ul className="mt-1 space-y-0.5 text-[10.5px] text-slate-300">
                            {group.items.map((it, i) => <li key={`${group.team}-inj-${i}`}>• <span className="font-semibold text-white">{it.name}</span> — <span className="text-amber-300">{it.status}</span></li>)}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="rounded-xl border border-slate-800 bg-[#0A1624]/60 px-3.5 py-3 text-xs text-slate-400">No hay estadísticas extendidas disponibles para este encuentro en este momento.</p>
            )}
          </div>
          <div className="space-y-2">
            <h4 className="text-xs font-extrabold uppercase tracking-wide text-slate-300">Criterios del Manual Maestro Aplicados</h4>
            <div className="grid gap-2 sm:grid-cols-2">
              {rules.map((r) => (
                <div key={r.label} className={`rounded-xl border p-2.5 ${TONE_MAP[r.tone] || TONE_MAP.cyan}`}>
                  <p className="flex items-center gap-1.5 text-[11px] font-bold"><CheckCircle2 className="h-3.5 w-3.5 shrink-0" />{r.label}</p>
                  <p className="mt-1 text-[10.5px] leading-snug text-slate-200/85">{r.desc}</p>
                </div>
              ))}
            </div>
          </div>
          <p className="text-center text-[10.5px] text-slate-500">Toca fuera o pulsa <kbd className="rounded border border-slate-700 px-1 py-0.5 text-slate-400">Esc</kbd> para cerrar.</p>
        </div>
      </div>
    </div>
  )
}
