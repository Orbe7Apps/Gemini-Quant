import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { Radio, RefreshCw, Sparkles, Copy, Check, Clock, ChevronRight, AlertTriangle } from 'lucide-react'
import { MatchupBadges } from '../TeamBadge'
import { fetchMatchDetails } from '../../utils/espnStats'
import { generateLiveSignals, buildLiveAiPrompt } from '../../utils/liveSignals'

const LIVE_FEEDS = [
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/esp.1/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/ita.1/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/ger.1/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/fra.1/scoreboard' },
  { deporte: 'futbol', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/por.1/scoreboard' },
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

const TONE_CLASSES = {
  emerald: 'border-emerald-400/25 bg-emerald-500/[0.08] text-emerald-300',
  cyan: 'border-[#38BDF8]/30 bg-[#00C8FF]/10 text-[#7DD3FC]',
  amber: 'border-amber-400/25 bg-amber-500/[0.08] text-amber-300',
  rose: 'border-rose-400/30 bg-rose-500/[0.09] text-rose-300',
}

function getTodayCompactVet() {
  try {
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat('es-VE', {
        timeZone: 'America/Caracas',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      })
        .formatToParts(new Date())
        .map((p) => [p.type, p.value]),
    )
    return `${parts.year}${parts.month}${parts.day}`
  } catch {
    return new Date().toISOString().slice(0, 10).replaceAll('-', '')
  }
}

export function LiveTab({ cartelera, appData, onSelectMatch }) {
  const [liveMap, setLiveMap] = useState(new Map())
  const [detailsMap, setDetailsMap] = useState(new Map())
  const [refreshing, setRefreshing] = useState(false)
  const [copiedId, setCopiedId] = useState(null)
  const [aiCache, setAiCache] = useState({})
  const [aiLoadingId, setAiLoadingId] = useState(null)
  const [aiElapsed, setAiElapsed] = useState(0)

  useEffect(() => {
    if (!aiLoadingId) {
      setAiElapsed(0)
      return
    }
    const start = Date.now()
    const t = window.setInterval(() => {
      setAiElapsed(((Date.now() - start) / 1000))
    }, 150)
    return () => window.clearInterval(t)
  }, [aiLoadingId])

  const liveAiEndpoint =
    import.meta.env?.VITE_LIVE_AI_URL || 'https://homninhiimgcpkbqbycg.supabase.co/functions/v1/live-ai'

  const scanLive = useCallback(async () => {
    setRefreshing(true)
    const compact = getTodayCompactVet()
    const nextLive = new Map()
    await Promise.all(
      LIVE_FEEDS.map(async (f) => {
        try {
          const res = await fetch(`${f.url}?dates=${compact}`)
          if (!res.ok) return
          const j = await res.json()
          for (const ev of j.events || []) {
            const st = ev.status?.type?.state || 'pre'
            if (st === 'in' || st === 'post') {
              nextLive.set(`${f.deporte}-${ev.id}`, {
                estado: st === 'in' ? 'en-curso' : 'finalizado',
                detail: ev.status?.type?.shortDetail || '',
              })
            }
          }
        } catch {
          // ignorar fallo individual
        }
      }),
    )
    setLiveMap(nextLive)

    const liveMatches = (cartelera || []).filter((m) => nextLive.get(m.id)?.estado === 'en-curso')
    const nextDetails = new Map()
    await Promise.all(
      liveMatches.map(async (m) => {
        try {
          const det = await fetchMatchDetails(m.id, m.liga, m.local?.corto, m.visitante?.corto, { force: true })
          if (det) nextDetails.set(m.id, det)
        } catch {
          // ignorar
        }
      }),
    )
    setDetailsMap(nextDetails)
    setRefreshing(false)
  }, [cartelera])

  useEffect(() => {
    scanLive()
    const id = window.setInterval(scanLive, 30000)
    return () => window.clearInterval(id)
  }, [scanLive])

  const liveMatches = useMemo(() => {
    return (cartelera || []).filter((m) => liveMap.get(m.id)?.estado === 'en-curso')
  }, [cartelera, liveMap])

  const upcomingMatches = useMemo(() => {
    return (cartelera || []).filter((m) => {
      const st = liveMap.get(m.id)?.estado
      return st !== 'en-curso' && st !== 'finalizado'
    })
  }, [cartelera, liveMap])

  const handleAiOpinion = async (match, det, signals) => {
    const prePicks = []
    if (appData) {
      const collect = (t, label) =>
        t?.selecciones?.forEach((s) => {
          if (s.partidoId === match.id) prePicks.push({ ...s, boleto: label })
        })
      collect(appData.futbol?.dobleSegura, 'Fútbol · Doble Segura')
      collect(appData.futbol?.combinada1, 'Fútbol · Comb. 1')
      collect(appData.futbol?.combinada2, 'Fútbol · Comb. 2')
      collect(appData.nba?.dobleSegura, 'NBA · Doble Segura')
      collect(appData.nba?.combinada1, 'NBA · Comb. 1')
      collect(appData.nba?.combinada2, 'NBA · Comb. 2')
      collect(appData.parleySonador, 'Soñador')
    }
    const trampa =
      appData?.futbol?.trampa?.find((t) => t.partidoId === match.id) ||
      appData?.nba?.trampa?.find((t) => t.partidoId === match.id) ||
      null
    const recentLessons = (appData?.calibracion?.auditorias || [])
      .slice(0, 2)
      .map((a) => a.ajuste)
      .filter(Boolean)

    const prompt = buildLiveAiPrompt(match, det, signals, {
      prePicks,
      trampaMotivo: trampa?.motivo || null,
      recentLessons,
    })
    const cached = aiCache[match.id]
    if (cached && Date.now() - cached.ts < 5 * 60 * 1000) {
      return
    }

    if (liveAiEndpoint) {
      setAiLoadingId(match.id)
      try {
        const res = await fetch(liveAiEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt, matchId: match.id }),
        })
        const json = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`)
        setAiCache((prev) => ({
          ...prev,
          [match.id]: { ts: Date.now(), text: json.analysis || json.text || 'Sin respuesta.' },
        }))
      } catch (err) {
        setAiCache((prev) => ({
          ...prev,
          [match.id]: { ts: Date.now(), text: `No se pudo consultar la IA (${err.message}). Copia el prompt y consúltalo manualmente.` },
        }))
      } finally {
        setAiLoadingId(null)
      }
      return
    }

    try {
      await navigator.clipboard.writeText(prompt)
      setCopiedId(match.id)
      window.setTimeout(() => setCopiedId((curr) => (curr === match.id ? null : curr)), 2200)
    } catch {
      // ignore
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-3.5">
      {/* Header compacto */}
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="gq-live-dot h-2.5 w-2.5 shrink-0 rounded-full bg-[#38BDF8]" />
          <div className="min-w-0">
            <h2 className="truncate text-xl font-bold tracking-tight text-white sm:text-2xl">
              Apuestas <span style={{ color: 'var(--gq-accent-light)' }}>Live</span>
            </h2>
            <p className="truncate text-[11px] text-slate-400">
              Motor cuantitativo en vivo (0 tokens) · auto 30 s
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={scanLive}
          disabled={refreshing}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/12 bg-white/6 px-3 py-1.5 text-[11px] font-semibold text-slate-200 backdrop-blur-xl transition hover:border-white/25 hover:text-white disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} style={refreshing ? { color: 'var(--gq-accent-light)' } : undefined} />
          <span className="font-mono-num">{liveMatches.length}</span> en vivo
        </button>
      </div>

      {/* Barra fija sin salto de layout */}
      <div className="relative h-[2px] w-full overflow-hidden rounded-full bg-transparent">
        <div
          className={`gq-scan-bar h-full w-2/5 rounded-full bg-gradient-to-r from-transparent via-[#38BDF8] to-transparent transition-opacity duration-200 ${
            refreshing ? 'opacity-100' : 'opacity-0'
          }`}
        />
      </div>

      {/* Aviso breve del modo híbrido */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-white/8 bg-white/[0.03] px-3.5 py-2.5 text-[11px] text-slate-300 backdrop-blur-xl">
        <Radio className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#38BDF8]" />
        <p className="leading-snug">
          Las señales de cada partido se calculan en código con métricas reales de ESPN (<strong className="text-white">0 tokens</strong>). Toca <strong className="text-white">Consultar con IA</strong> para analizar un momento clave bajo demanda.
        </p>
      </div>

      {/* Tarjetas en vivo */}
      {liveMatches.length === 0 ? (
        <div className="gq-card rounded-[22px] px-4 py-8 text-center">
          <p className="text-sm font-bold text-white">No hay partidos en vivo ahora mismo</p>
          <p className="mt-1 text-xs text-slate-400">
            Cuando inicie el próximo juego de la cartelera, aparecerá aquí con sus señales automáticas.
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {liveMatches.map((match) => {
            const det = detailsMap.get(match.id)
            const signals = generateLiveSignals(match, det)
            const scoreH = det?.live?.scoreHome ?? '0'
            const scoreA = det?.live?.scoreAway ?? '0'
            const clock = det?.live?.detail || liveMap.get(match.id)?.detail || 'En vivo'
            const aiEntry = aiCache[match.id]

            return (
              <section key={match.id} className="gq-card overflow-hidden rounded-[22px]">
                {/* Cabecera del partido live */}
                <button
                  type="button"
                  onClick={() => onSelectMatch?.(match.id)}
                  className="flex w-full items-center justify-between gap-3 border-b border-white/6 px-4 py-3 text-left transition hover:bg-white/[0.03]"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <MatchupBadges local={match.local} visitante={match.visitante} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-[13.5px] font-bold text-white">
                        {match.local.nombre} vs {match.visitante.nombre}
                      </p>
                      <p className="truncate text-[10.5px] text-slate-400">{match.liga}</p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <div className="text-right">
                      <p className="font-mono-num text-[15px] font-extrabold leading-none text-white">
                        {scoreH} : {scoreA}
                      </p>
                      <p className="mt-1 inline-flex items-center gap-1 text-[9.5px] font-bold text-[#7DD3FC]">
                        <span className="gq-live-dot h-1.5 w-1.5 rounded-full bg-[#38BDF8]" />
                        {clock}
                      </p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-slate-500" />
                  </div>
                </button>

                {/* Goleadores breves */}
                {det?.keyEvents?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 border-b border-white/6 bg-black/15 px-4 py-2">
                    {det.keyEvents.map((ev, i) => (
                      <span
                        key={`${match.id}-ev-${i}`}
                        className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] font-semibold text-slate-200"
                      >
                        <span>{ev.kind === 'red' ? '🟥' : '⚽'}</span>
                        <span className="font-mono-num text-[#7DD3FC]">{ev.minute}</span>
                        <span>{ev.player}</span>
                      </span>
                    ))}
                  </div>
                )}

                {/* Señales cuantitativas Live */}
                <div className="space-y-2 p-3.5">
                  {signals.length === 0 ? (
                    <p className="rounded-xl border border-white/6 bg-white/[0.025] px-3 py-2.5 text-[11.5px] text-slate-400">
                      Sin señal clara todavía — el motor espera más volumen estadístico antes de sugerir jugada (evita ruido).
                    </p>
                  ) : (
                    signals.map((sig, i) => (
                      <div
                        key={`${match.id}-sig-${i}`}
                        className={`rounded-2xl border px-3 py-2.5 ${TONE_CLASSES[sig.tone] || TONE_CLASSES.cyan}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider opacity-90">
                            {sig.etiqueta}
                          </span>
                          <span className="font-mono-num rounded-full border border-white/12 bg-black/25 px-2 py-0.5 text-[10.5px] font-bold text-white">
                            {sig.confianza}% · {sig.riesgo}
                          </span>
                        </div>
                        <p className="mt-1 text-[13px] font-bold text-white">{sig.mercado}</p>
                        <p className="mt-0.5 text-[11px] leading-snug text-slate-200/90">{sig.motivo}</p>
                      </div>
                    ))
                  )}

                  {/* Botón Consultar con IA (bajo demanda) */}
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="inline-flex items-center gap-1 text-[10px] text-slate-400">
                      <AlertTriangle className="h-3 w-3 text-amber-400/80" />
                      Tope sugerido: 0.25 U
                    </span>
                    <button
                      type="button"
                      onClick={() => handleAiOpinion(match, det, signals)}
                      disabled={aiLoadingId === match.id}
                      className="inline-flex items-center gap-1.5 rounded-full border border-purple-400/35 bg-purple-500/18 px-3 py-1.5 text-[11px] font-semibold text-purple-100 transition hover:bg-purple-500/28 disabled:opacity-50"
                    >
                      {copiedId === match.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-300" />
                          Prompt copiado
                        </>
                      ) : liveAiEndpoint ? (
                        <>
                          <Sparkles className="h-3.5 w-3.5" />
                          {aiLoadingId === match.id ? 'Analizando…' : 'Consultar con IA'}
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copiar para IA
                        </>
                      )}
                    </button>
                  </div>

                  {aiLoadingId === match.id && (
                    <div className="gq-fade-up space-y-2 rounded-2xl border border-purple-400/25 bg-purple-500/[0.08] px-3.5 py-3">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <div className="flex items-center gap-2 font-semibold text-purple-100">
                          <span className="inline-flex items-center gap-1" aria-hidden="true">
                            <span className="h-1.5 w-1.5 rounded-full bg-purple-300 animate-bounce [animation-delay:0ms]" />
                            <span className="h-1.5 w-1.5 rounded-full bg-purple-300 animate-bounce [animation-delay:140ms]" />
                            <span className="h-1.5 w-1.5 rounded-full bg-purple-300 animate-bounce [animation-delay:280ms]" />
                          </span>
                          <span>
                            {aiElapsed < 1.5
                              ? 'Leyendo stats en vivo…'
                              : aiElapsed < 3.2
                                ? 'Aplicando filtro Anti-Trampa…'
                                : 'Evaluando valor y riesgo…'}
                          </span>
                        </div>
                        <span className="font-mono-num shrink-0 text-[10px] font-semibold text-purple-200/80">
                          {aiElapsed.toFixed(1)}s · ~2–5 s
                        </span>
                      </div>
                      <div className="h-[3px] w-full overflow-hidden rounded-full bg-white/10">
                        <div className="gq-scan-bar h-full w-2/5 rounded-full bg-gradient-to-r from-transparent via-purple-400 to-transparent" />
                      </div>
                    </div>
                  )}

                  {aiEntry && aiLoadingId !== match.id && (
                    <div className="gq-fade-up whitespace-pre-line rounded-xl border border-purple-400/25 bg-purple-500/[0.08] px-3 py-2.5 text-[11px] leading-relaxed text-purple-100">
                      {aiEntry.text}
                    </div>
                  )}
                </div>
              </section>
            )
          })}
        </div>
      )}

      {/* Próximos partidos del día */}
      {upcomingMatches.length > 0 && (
        <section className="gq-card overflow-hidden rounded-[22px]">
          <div className="flex items-center justify-between px-4 pt-3.5 pb-2">
            <h3 className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-slate-300">
              <Clock className="h-3.5 w-3.5 text-[#38BDF8]" />
              Próximos a entrar en vivo
            </h3>
            <span className="font-mono-num text-[10.5px] text-slate-400">{upcomingMatches.length}</span>
          </div>
          <div className="divide-y divide-white/6 px-2 pb-2">
            {upcomingMatches.slice(0, 6).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => onSelectMatch?.(m.id)}
                className="flex w-full items-center justify-between gap-2 rounded-2xl px-2.5 py-2.5 text-left transition hover:bg-white/6"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <MatchupBadges local={m.local} visitante={m.visitante} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] font-semibold text-white">
                      {m.local.nombre} vs {m.visitante.nombre}
                    </p>
                    <p className="truncate text-[10px] text-slate-400">{m.liga}</p>
                  </div>
                </div>
                <span className="font-mono-num shrink-0 text-[11px] font-semibold text-slate-300">
                  {m.horaVet.replace(' VET', '')}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
