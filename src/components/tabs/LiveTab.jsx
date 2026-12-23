import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { Radio, RefreshCw, Sparkles, Copy, Check, Clock, ChevronRight, AlertTriangle, ShieldAlert, TrendingUp } from 'lucide-react'
import { MatchupBadges } from '../TeamBadge'
import { LeagueBadge } from '../LeagueBadge'
import { fetchMatchDetails } from '../../utils/espnStats'
import { generateLiveSignals, buildLiveAiPrompt } from '../../utils/liveSignals'

const LIVE_FEEDS = [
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

function parseAiResponse(raw) {
  const text = String(raw || '').trim()
  const pick = (re) => {
    const m = text.match(re)
    return m ? m[1].trim() : ''
  }

  const veredicto = pick(/1\)\s*Veredicto:\s*([^\n]+)/i)
  const mercado = pick(/2\)\s*Mercado:\s*([^\n]+)/i)
  const probConf = pick(/3\)\s*Prob\.?\s*estimada:\s*([^\n]+)/i)
  const razonRiesgo = pick(/4\)\s*Raz[oó]n(?:\s*y\s*riesgo)?:\s*([^\n]+)/i)
  const riesgo = pick(/5\)\s*Riesgo:\s*([^\n]+)/i)

  const probMatch = probConf.match(/(\d{1,3})\s*%/)
  const probNum = probMatch ? Math.min(99, Math.max(1, Number(probMatch[1]))) : null
  const confMatch = probConf.match(/Confianza:\s*([A-Za-zÁÉÍÓÚáéíóú]+)/i)
  const confianza = confMatch ? confMatch[1] : ''

  const upper = veredicto.toUpperCase()
  let tone = 'slate'
  if (upper.includes('JUGAR')) tone = 'emerald'
  else if (upper.includes('MANTENER')) tone = 'cyan'
  else if (upper.includes('CUBRIR') || upper.includes('ESPERAR')) tone = 'amber'
  else if (upper.includes('NO TOCAR')) tone = 'rose'

  const parsed = Boolean(veredicto || mercado || razonRiesgo)
  return { parsed, veredicto, mercado, probNum, confianza, razon: razonRiesgo, riesgo, tone, raw: text }
}

const VEREDICTO_STYLES = {
  emerald: {
    card: 'border-emerald-400/28 bg-emerald-500/[0.07]',
    pill: 'border-emerald-400/40 bg-emerald-500/20 text-emerald-200',
    dot: 'bg-emerald-400 shadow-[0_0_10px_#34D399]',
    bar: 'from-emerald-600 via-emerald-400 to-teal-300',
  },
  cyan: {
    card: 'border-[#38BDF8]/30 bg-[#00C8FF]/[0.07]',
    pill: 'border-[#38BDF8]/40 bg-[#00C8FF]/20 text-[#BAE6FD]',
    dot: 'bg-[#38BDF8] shadow-[0_0_10px_#38BDF8]',
    bar: 'from-[#0284C7] via-[#00C8FF] to-[#7DD3FC]',
  },
  amber: {
    card: 'border-amber-400/28 bg-amber-500/[0.07]',
    pill: 'border-amber-400/40 bg-amber-500/20 text-amber-200',
    dot: 'bg-amber-400 shadow-[0_0_10px_#FBBF24]',
    bar: 'from-amber-600 via-amber-400 to-yellow-200',
  },
  rose: {
    card: 'border-rose-400/30 bg-rose-500/[0.08]',
    pill: 'border-rose-400/40 bg-rose-500/20 text-rose-200',
    dot: 'bg-rose-400 shadow-[0_0_10px_#FB7185]',
    bar: 'from-rose-600 to-rose-400',
  },
  slate: {
    card: 'border-purple-400/25 bg-purple-500/[0.08]',
    pill: 'border-purple-400/35 bg-purple-500/20 text-purple-100',
    dot: 'bg-purple-400 shadow-[0_0_10px_#C084FC]',
    bar: 'from-purple-600 to-purple-300',
  },
}

function AiAnalysisCard({ entry, onRefresh, loading }) {
  const parsed = parseAiResponse(entry.text)
  const st = VEREDICTO_STYLES[parsed.tone] || VEREDICTO_STYLES.slate
  const minsAgo = Math.max(0, Math.floor((Date.now() - entry.ts) / 60000))

  if (!parsed.parsed) {
    return (
      <div className="gq-fade-up space-y-2 rounded-2xl border border-purple-400/25 bg-purple-500/[0.08] p-3.5 text-[11.5px] leading-relaxed text-purple-100">
        <p className="whitespace-pre-line">{parsed.raw}</p>
      </div>
    )
  }

  return (
    <div className={`gq-fade-up space-y-2.5 rounded-2xl border p-3.5 backdrop-blur-xl ${st.card}`}>
      <div className="flex items-center justify-between gap-2">
        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10.5px] font-extrabold uppercase tracking-wider ${st.pill}`}>
          <span className={`h-2 w-2 rounded-full ${st.dot}`} />
          {parsed.veredicto}
        </span>

        {parsed.confianza && (
          <span className="font-mono-num rounded-full border border-white/12 bg-black/25 px-2.5 py-0.5 text-[10px] font-bold text-slate-200">
            Confianza {parsed.confianza}
          </span>
        )}
      </div>

      {parsed.mercado && (
        <div className="rounded-xl border border-white/10 bg-black/25 px-3 py-2">
          <p className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400">
            Mercado recomendado
          </p>
          <p className="mt-0.5 text-[13.5px] font-bold leading-snug text-white">
            {parsed.mercado}
          </p>
          {parsed.probNum !== null && (
            <div className="mt-2 space-y-1">
              <div className="flex items-center justify-between text-[10px]">
                <span className="inline-flex items-center gap-1 text-slate-400">
                  <TrendingUp className="h-3 w-3" /> Probabilidad estimada
                </span>
                <span className="font-mono-num font-bold text-white">{parsed.probNum}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className={`gq-bar-grow h-full rounded-full bg-gradient-to-r ${st.bar}`}
                  style={{ width: `${parsed.probNum}%` }}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {parsed.razon && (
        <p className="text-[11.5px] leading-relaxed text-slate-100/95">
          {parsed.razon}
        </p>
      )}

      {parsed.riesgo && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-400/20 bg-amber-500/[0.07] px-2.5 py-2 text-[11px] leading-snug text-amber-100/95">
          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
          <span><strong className="text-amber-300">Riesgo:</strong> {parsed.riesgo}</span>
        </div>
      )}

      <div className="flex items-center justify-between border-t border-white/8 pt-2 text-[10px] text-slate-400">
        <span className="inline-flex items-center gap-1">
          <Sparkles className="h-3 w-3 text-purple-300" />
          IA · {minsAgo === 0 ? 'ahora mismo' : `hace ${minsAgo} min`}
        </span>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/[0.05] px-2 py-0.5 font-semibold text-slate-200 transition hover:bg-white/12 disabled:opacity-50"
        >
          <RefreshCw className={`h-2.5 w-2.5 ${loading ? 'animate-spin' : ''}`} />
          Reanalizar
        </button>
      </div>
    </div>
  )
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
      setAiElapsed((Date.now() - start) / 1000)
    }, 100)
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

  const handleAiOpinion = async (match, det, signals, force = false) => {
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
      collect(appData.parleySonador, 'Múltiple')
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

    if (liveAiEndpoint) {
      setAiLoadingId(match.id)
      try {
        const res = await fetch(liveAiEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt, matchId: match.id, force }),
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
          [match.id]: { ts: Date.now(), text: `No se pudo consultar la IA (${err.message}).` },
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
          Las señales de cada partido se calculan en código con métricas oficiales en tiempo real (<strong className="text-white">0 tokens</strong>). Toca <strong className="text-white">Consultar con IA</strong> para un veredicto profesional en vivo bajo demanda.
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
            const isThinking = aiLoadingId === match.id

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
                      <p className="flex items-center gap-1 truncate text-[10.5px] text-slate-400"><LeagueBadge liga={match.liga} size="xs" /><span>{match.liga}</span></p>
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
                      onClick={() => handleAiOpinion(match, det, signals, Boolean(aiEntry))}
                      disabled={isThinking}
                      className="inline-flex items-center gap-1.5 rounded-full border border-purple-400/40 bg-purple-500/20 px-3.5 py-1.5 text-[11px] font-semibold text-purple-100 shadow-[0_0_16px_rgba(168,85,247,0.18)] transition hover:bg-purple-500/30 active:scale-[0.97] disabled:opacity-65"
                    >
                      {copiedId === match.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-300" />
                          Prompt copiado
                        </>
                      ) : liveAiEndpoint ? (
                        <>
                          <Sparkles className={`h-3.5 w-3.5 ${isThinking ? 'animate-spin' : ''}`} />
                          {isThinking ? 'Analizando…' : 'Consultar con IA'}
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copiar para IA
                        </>
                      )}
                    </button>
                  </div>

                  {/* Tarjeta animada de pensamiento IA */}
                  {isThinking && (
                    <div className="gq-fade-up space-y-2.5 rounded-2xl border border-purple-400/30 bg-gradient-to-br from-purple-500/[0.14] via-purple-500/[0.06] to-black/20 p-3.5 backdrop-blur-xl">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-7 w-7 items-center justify-center rounded-full border border-purple-300/35 bg-purple-500/25 shadow-[0_0_14px_rgba(168,85,247,0.4)]">
                            <Sparkles className="h-3.5 w-3.5 animate-pulse text-purple-100" />
                          </span>
                          <div>
                            <p className="text-[12px] font-bold text-white leading-tight">
                              {aiElapsed < 1.2
                                ? 'Leyendo stats en vivo…'
                                : aiElapsed < 2.6
                                  ? 'Aplicando Anti-Trampa…'
                                  : 'Evaluando valor (-350)…'}
                            </p>
                            <p className="font-mono-num text-[10px] text-purple-200/80">
                              {aiElapsed.toFixed(1)}s · estimado ~1–3 s
                            </p>
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1 pr-1" aria-hidden="true">
                          <span className="h-1.5 w-1.5 rounded-full bg-purple-200 animate-bounce [animation-delay:0ms]" />
                          <span className="h-1.5 w-1.5 rounded-full bg-purple-300 animate-bounce [animation-delay:140ms]" />
                          <span className="h-1.5 w-1.5 rounded-full bg-purple-400 animate-bounce [animation-delay:280ms]" />
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-1.5 text-center text-[9.5px] font-semibold">
                        <span className={`rounded-full border px-2 py-0.5 transition ${aiElapsed >= 0 ? 'border-purple-300/40 bg-purple-400/20 text-purple-100' : 'border-white/10 text-slate-500'}`}>
                          1. Stats
                        </span>
                        <span className={`rounded-full border px-2 py-0.5 transition ${aiElapsed >= 1.2 ? 'border-purple-300/40 bg-purple-400/20 text-purple-100' : 'border-white/10 text-slate-500'}`}>
                          2. Filtros
                        </span>
                        <span className={`rounded-full border px-2 py-0.5 transition ${aiElapsed >= 2.6 ? 'border-purple-300/40 bg-purple-400/20 text-purple-100' : 'border-white/10 text-slate-500'}`}>
                          3. Valor
                        </span>
                      </div>

                      <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
                        <div className="gq-scan-bar h-full w-2/5 rounded-full bg-gradient-to-r from-transparent via-purple-300 to-transparent" />
                      </div>
                    </div>
                  )}

                  {/* Tarjeta visual estructurada con el análisis */}
                  {aiEntry && !isThinking && (
                    <AiAnalysisCard
                      entry={aiEntry}
                      loading={isThinking}
                      onRefresh={() => handleAiOpinion(match, det, signals, true)}
                    />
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
