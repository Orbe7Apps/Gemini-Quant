import React, { useState, useMemo, useEffect, useCallback } from 'react'
import { ShieldAlert, Filter, Lock, CheckCircle2, Radio, RefreshCw } from 'lucide-react'
import { MatchupBadges } from '../TeamBadge'

const GROUPS = [
  { key: 'futbol', label: 'FÚTBOL EUROPA', icon: '⚽' },
  { key: 'nba', label: 'NBA', icon: '🏀' },
  { key: 'lvbp', label: 'LVBP', icon: '⚾' },
]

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

export function CarteleraTab({ cartelera, onSelectMatch }) {
  const [deporteFiltro, setDeporteFiltro] = useState('todos')
  const [soloPrepartido, setSoloPrepartido] = useState(false)
  const [liveMap, setLiveMap] = useState(new Map())
  const [refreshing, setRefreshing] = useState(false)

  const refreshLiveStatus = useCallback(async () => {
    setRefreshing(true)
    const compact = getTodayCompactVet()
    const map = new Map()
    await Promise.all(
      LIVE_FEEDS.map(async (f) => {
        try {
          const res = await fetch(`${f.url}?dates=${compact}`)
          if (!res.ok) return
          const j = await res.json()
          for (const ev of j.events || []) {
            const c = ev.competitions?.[0]
            if (!c?.competitors || c.competitors.length < 2) continue
            const h = c.competitors.find((x) => x.homeAway === 'home') || c.competitors[0]
            const a = c.competitors.find((x) => x.homeAway === 'away') || c.competitors[1]
            const st = ev.status?.type?.state || 'pre'
            map.set(`${f.deporte}-${ev.id}`, {
              estado: st === 'in' ? 'en-curso' : st === 'post' ? 'finalizado' : 'pre-partido',
              scoreLocal: h.score ?? null,
              scoreVisitante: a.score ?? null,
              detail: ev.status?.type?.shortDetail || '',
            })
          }
        } catch {
          // ignorar fallo individual
        }
      }),
    )
    if (map.size > 0) setLiveMap(map)
    setRefreshing(false)
  }, [])

  useEffect(() => {
    refreshLiveStatus()
    const id = setInterval(refreshLiveStatus, 60000)
    return () => clearInterval(id)
  }, [refreshLiveStatus])

  const enrichedCartelera = useMemo(() => {
    return cartelera.map((m) => {
      const live = liveMap.get(m.id)
      if (!live) return m
      return {
        ...m,
        estado: live.estado,
        scoreLocal: live.scoreLocal,
        scoreVisitante: live.scoreVisitante,
        liveDetail: live.detail,
      }
    })
  }, [cartelera, liveMap])

  const filtered = useMemo(() => {
    return enrichedCartelera.filter((p) => {
      if (deporteFiltro !== 'todos' && p.deporte !== deporteFiltro) return false
      if (soloPrepartido && p.estado !== 'pre-partido') return false
      return true
    })
  }, [enrichedCartelera, deporteFiltro, soloPrepartido])

  const liveCount = useMemo(
    () => enrichedCartelera.filter((p) => p.estado === 'en-curso').length,
    [enrichedCartelera],
  )

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex flex-col items-center gap-2.5 text-center sm:flex-row sm:items-center sm:justify-between sm:text-left">
        <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
          <h2 className="text-lg font-extrabold uppercase tracking-wide text-white sm:text-xl">
            Cartelera Oficial del Día (VET)
          </h2>
          {liveCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#00C8FF]/45 bg-[#00C8FF]/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-[#38BDF8]">
              <Radio className="h-3 w-3 animate-pulse" />
              {liveCount} en vivo
            </span>
          )}
        </div>

        <div className="flex w-full flex-nowrap items-center justify-center gap-1.5 sm:w-auto sm:justify-end sm:gap-2">
          <div className="inline-flex shrink-0 rounded-xl border border-slate-700/80 bg-[#0E1F30] p-0.5 sm:p-1">
            {[
              { id: 'todos', label: 'Todos' },
              { id: 'futbol', label: 'Fútbol' },
              { id: 'nba', label: 'NBA' },
              { id: 'lvbp', label: 'LVBP' },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setDeporteFiltro(item.id)}
                className={`whitespace-nowrap rounded-lg px-2 py-1 text-[10.5px] font-semibold transition sm:px-2.5 sm:text-xs ${
                  deporteFiltro === item.id
                    ? 'bg-[#00C8FF] text-[#07131F]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            onClick={() => setSoloPrepartido((v) => !v)}
            className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl border px-2 py-1 text-[10.5px] font-semibold transition sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-xs ${
              soloPrepartido
                ? 'border-[#00C8FF]/70 bg-[#00C8FF]/15 text-[#00C8FF]'
                : 'border-slate-700/80 bg-[#0E1F30] text-slate-300 hover:border-slate-600'
            }`}
          >
            <Filter className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
            <span className="sm:hidden">Solo pre</span>
            <span className="hidden sm:inline">Solo pre-partido</span>
          </button>

          <button
            onClick={refreshLiveStatus}
            disabled={refreshing}
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border border-slate-700/80 bg-[#0E1F30] text-slate-300 transition hover:border-[#00C8FF]/50 hover:text-[#00C8FF] disabled:opacity-50 sm:h-8 sm:w-8"
            title="Actualizar estado en vivo"
            aria-label="Actualizar estado en vivo"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin text-[#00C8FF]' : ''}`} />
          </button>
        </div>
      </div>

      {filtered.length === 0 && (
        <div className="gq-card rounded-2xl border border-slate-700/60 px-4 py-10 text-center">
          <p className="text-sm font-semibold text-slate-200">
            No hay partidos para este filtro hoy.
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Prueba cambiar a <strong className="text-[#00C8FF]">Todos</strong> o desactivar <strong className="text-[#00C8FF]">Solo pre-partido</strong>.
          </p>
        </div>
      )}

      {GROUPS.map((group) => {
        if (deporteFiltro !== 'todos' && deporteFiltro !== group.key) return null
        const items = filtered.filter((p) => p.deporte === group.key)
        if (items.length === 0) return null

        return (
          <section key={group.key} className="gq-card overflow-hidden rounded-2xl border border-[#0284C7]/55">
            <div className="flex items-center justify-between gap-2 bg-gradient-to-r from-[#0284C7] via-[#0EA5E9] to-[#0369A1] px-4 py-2.5">
              <div className="flex items-center gap-2">
                <span className="text-base">{group.icon}</span>
                <h3 className="text-sm font-extrabold uppercase tracking-wide text-white sm:text-base">
                  {group.label}
                </h3>
              </div>
              <span className="gq-dark-pill font-mono-num rounded-full px-3 py-0.5 text-[11px] font-extrabold text-white">
                {items.length} {items.length === 1 ? 'PARTIDO' : 'PARTIDOS'}
              </span>
            </div>

            <div className="divide-y divide-slate-700/45 bg-[#0E1F30]/95">
              {items.map((match) => {
                const isTrampa = match.filtro === 'trampa'
                const isLive = match.estado === 'en-curso'
                const isFinal = match.estado === 'finalizado'
                const hasScore =
                  (isLive || isFinal) &&
                  match.scoreLocal !== null &&
                  match.scoreLocal !== undefined &&
                  match.scoreVisitante !== null &&
                  match.scoreVisitante !== undefined

                return (
                  <button
                    key={match.id}
                    type="button"
                    onClick={() => onSelectMatch?.(match.id)}
                    className={`flex w-full cursor-pointer flex-col gap-2 px-4 py-2.5 text-left transition sm:flex-row sm:items-center sm:justify-between ${
                      isTrampa
                        ? 'bg-[#F43F5E]/8 hover:bg-[#F43F5E]/14'
                        : isLive
                          ? 'bg-[#00C8FF]/6 hover:bg-[#00C8FF]/12'
                          : isFinal
                            ? 'opacity-70 hover:opacity-90'
                            : 'hover:bg-[#00C8FF]/8'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                          isLive ? 'bg-[#00C8FF] animate-pulse' : 'bg-white'
                        }`}
                      />
                      <MatchupBadges local={match.local} visitante={match.visitante} size="sm" />
                      <div className="min-w-0 flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-white">
                          {match.local.nombre} vs {match.visitante.nombre}
                        </span>
                        <span className="rounded bg-slate-800/90 px-1.5 py-0.5 text-[10px] font-medium text-slate-300">
                          {match.liga}
                        </span>
                        {isTrampa && (
                          <span className="inline-flex items-center gap-1 rounded bg-[#F43F5E]/20 px-1.5 py-0.5 text-[10px] font-bold text-rose-300">
                            <ShieldAlert className="h-3 w-3" /> Trampa
                          </span>
                        )}
                        {isLive && (
                          <span className="inline-flex items-center gap-1 rounded border border-[#00C8FF]/45 bg-[#00C8FF]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#38BDF8]">
                            <Lock className="h-3 w-3" /> En curso
                          </span>
                        )}
                        {isFinal && (
                          <span className="inline-flex items-center gap-1 rounded border border-emerald-500/35 bg-emerald-500/12 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" /> Finalizado
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 pl-5 sm:pl-0">
                      {hasScore ? (
                        <span
                          className={`font-mono-num rounded-md px-2 py-0.5 text-xs font-extrabold ${
                            isLive
                              ? 'bg-[#00C8FF]/20 text-[#38BDF8]'
                              : 'bg-slate-800 text-slate-200'
                          }`}
                        >
                          {match.scoreLocal} - {match.scoreVisitante}
                        </span>
                      ) : (
                        <span className="font-mono-num text-sm font-semibold text-slate-200">
                          {match.horaVet}
                        </span>
                      )}
                      <span className="text-xs font-bold text-[#00C8FF]/80">›</span>
                    </div>
                  </button>
                )
              })}
            </div>
          </section>
        )
      })}
    </div>
  )
}
