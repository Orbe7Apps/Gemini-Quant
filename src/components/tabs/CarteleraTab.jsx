import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react'
import { ShieldAlert, Filter, CheckCircle2, RefreshCw, Search, X, ChevronRight } from 'lucide-react'
import { TeamBadge } from '../TeamBadge'
import { LeagueBadge } from '../LeagueBadge'
import { matchesSearchQuery } from '../../utils/teamSearch'

const GROUPS = [
  { key: 'futbol', label: 'Fútbol' },
  { key: 'nba', label: 'NBA' },
  { key: 'lvbp', label: 'Baseball' },
]

function SportIcon({ sport }) {
  return (
    <span
      className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.06] text-slate-200"
      aria-hidden="true"
    >
      {sport === 'futbol' ? (
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9.5" />
          <polygon points="12,7.2 15.8,9.9 14.3,14.4 9.7,14.4 8.2,9.9" />
          <path d="M12 7.2V2.5M15.8 9.9l4.5-1.4M14.3 14.4l2.9 4.1M9.7 14.4l-2.9 4.1M8.2 9.9L3.7 8.5" />
        </svg>
      ) : sport === 'nba' ? (
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9.5" />
          <path d="M2.5 12h19M12 2.5v19" />
          <path d="M5.6 5.2a13 13 0 0 1 0 13.6M18.4 5.2a13 13 0 0 0 0 13.6" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9.5" />
          <path d="M6.4 4.6c2.8 4.4 2.8 10.4 0 14.8M17.6 4.6c-2.8 4.4-2.8 10.4 0 14.8" />
        </svg>
      )}
    </span>
  )
}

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

export function CarteleraTab({ cartelera, onSelectMatch, onLiveCountChange, onOpenLive }) {
  const [deporteFiltro, setDeporteFiltro] = useState('todos')
  const [soloPrepartido, setSoloPrepartido] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [liveMap, setLiveMap] = useState(new Map())
  const [refreshing, setRefreshing] = useState(false)
  const [flashIds, setFlashIds] = useState(() => new Set())
  const prevScoresRef = useRef(new Map())
  const flashTimerRef = useRef(null)

  useEffect(() => () => window.clearTimeout(flashTimerRef.current), [])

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
    if (map.size > 0) {
      const changed = new Set()
      for (const [id, info] of map.entries()) {
        const key = `${info.scoreLocal}-${info.scoreVisitante}`
        const prev = prevScoresRef.current.get(id)
        if (prev !== undefined && prev !== key && info.estado === 'en-curso') {
          changed.add(id)
        }
        prevScoresRef.current.set(id, key)
      }
      setLiveMap(map)
      if (changed.size > 0) {
        setFlashIds(changed)
        window.clearTimeout(flashTimerRef.current)
        flashTimerRef.current = window.setTimeout(() => setFlashIds(new Set()), 720)
      }
    }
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
      if (searchQuery.trim() && !matchesSearchQuery(p, searchQuery)) return false
      return true
    })
  }, [enrichedCartelera, deporteFiltro, soloPrepartido, searchQuery])

  const liveCount = useMemo(
    () => enrichedCartelera.filter((p) => p.estado === 'en-curso').length,
    [enrichedCartelera],
  )

  useEffect(() => {
    onLiveCountChange?.(liveCount)
  }, [liveCount, onLiveCountChange])

  const filterCounts = useMemo(() => {
    const base = soloPrepartido
      ? enrichedCartelera.filter((p) => p.estado === 'pre-partido')
      : enrichedCartelera
    return {
      todos: base.length,
      futbol: base.filter((p) => p.deporte === 'futbol').length,
      nba: base.filter((p) => p.deporte === 'nba').length,
      lvbp: base.filter((p) => p.deporte === 'lvbp').length,
    }
  }, [enrichedCartelera, soloPrepartido])

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex flex-col items-center gap-3 text-center sm:flex-row sm:items-center sm:justify-between sm:text-left">
        <div className="flex min-h-[30px] flex-wrap items-center justify-center gap-2 sm:justify-start">
          <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
            Cartelera
          </h2>
          {liveCount > 0 && (
            <button
              type="button"
              onClick={onOpenLive}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#38BDF8]/35 bg-[#00C8FF]/15 px-2.5 py-0.5 text-[10.5px] font-semibold text-[#7DD3FC] transition hover:bg-[#00C8FF]/25 active:scale-95"
              title="Abrir Apuestas Live"
            >
              <span className="gq-live-dot h-1.5 w-1.5 rounded-full bg-[#38BDF8]" />
              {liveCount} en vivo →
            </button>
          )}
        </div>

        <div className="flex w-full flex-nowrap items-center justify-center gap-1.5 sm:w-auto sm:justify-end sm:gap-2">
          <div className="inline-flex shrink-0 rounded-full border border-white/12 bg-white/5 p-1 backdrop-blur-xl">
            {[
              { id: 'todos', label: 'Todos' },
              { id: 'futbol', label: 'Fútbol' },
              { id: 'nba', label: 'Basket' },
              { id: 'lvbp', label: 'Baseball' },
            ].map((item) => {
              const count = filterCounts[item.id] ?? 0
              const active = deporteFiltro === item.id
              return (
                <button
                  key={item.id}
                  onClick={() => setDeporteFiltro(item.id)}
                  className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-1 text-[11px] font-semibold transition sm:px-3 sm:text-xs ${
                    active
                      ? 'bg-[#00C8FF]/22 text-[#7DD3FC] ring-1 ring-[#38BDF8]/35'
                      : count === 0
                        ? 'text-slate-500 hover:text-slate-300'
                        : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <span>{item.label}</span>
                  <span
                    className={`font-mono-num text-[9.5px] ${
                      active ? 'text-[#7DD3FC]/90' : 'text-slate-500'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              )
            })}
          </div>

          <button
            onClick={() => setSoloPrepartido((v) => !v)}
            className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-1.5 text-[11px] font-semibold backdrop-blur-xl transition sm:gap-1.5 sm:px-3 sm:text-xs ${
              soloPrepartido
                ? 'border-[#38BDF8]/40 bg-[#00C8FF]/18 text-[#7DD3FC]'
                : 'border-white/12 bg-white/5 text-slate-300 hover:border-white/20'
            }`}
          >
            <Filter className="h-3 w-3 shrink-0" />
            <span className="sm:hidden">Pre</span>
            <span className="hidden sm:inline">Solo pre</span>
          </button>

          <button
            onClick={refreshLiveStatus}
            disabled={refreshing}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/12 bg-white/5 text-slate-300 backdrop-blur-xl transition hover:border-[#38BDF8]/40 hover:text-[#7DD3FC] disabled:opacity-50"
            title="Actualizar estado en vivo"
            aria-label="Actualizar estado en vivo"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin text-[#38BDF8]' : ''}`} />
          </button>
        </div>
      </div>

      {/* Barra de progreso en espacio fijo (sin saltar el layout al actualizar) */}
      <div className="relative !mt-2 h-[2px] w-full overflow-hidden rounded-full bg-transparent">
        <div
          className={`gq-scan-bar h-full w-2/5 rounded-full bg-gradient-to-r from-transparent via-[#38BDF8] to-transparent transition-opacity duration-200 ${
            refreshing ? 'opacity-100' : 'opacity-0'
          }`}
        />
      </div>

      {/* Buscador rápido por equipo, ciudad o liga */}
      <div className="relative !mt-2">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Buscar equipo, ciudad o liga..."
          aria-label="Buscar equipo, ciudad o liga"
          className="w-full rounded-full border border-white/12 bg-white/[0.045] py-2 pl-9 pr-9 text-xs text-white placeholder-slate-400 backdrop-blur-xl transition focus:border-[#38BDF8]/45 focus:outline-none sm:text-[12.5px]"
        />
        <Search className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="Limpiar búsqueda"
            className="absolute right-2.5 top-1/2 z-10 inline-flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-slate-300 transition hover:bg-white/20 hover:text-white"
          >
            <X className="h-3 w-3" />
          </button>
        )}
      </div>

      {filtered.length === 0 && (
        <div className="gq-card rounded-[22px] border border-white/10 px-5 py-10 text-center">
          <div className="mx-auto mb-2.5 flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.05] text-slate-400">
            <Filter className="h-4.5 w-4.5" />
          </div>
          <p className="text-sm font-semibold text-white">
            {searchQuery.trim()
              ? `Sin resultados para "${searchQuery.trim()}"`
              : 'No hay partidos para este filtro hoy'}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {searchQuery.trim()
              ? 'Prueba con otro equipo, liga o limpia la búsqueda.'
              : 'Cambia a todos los deportes o desactiva el filtro pre-partido.'}
          </p>
          {(deporteFiltro !== 'todos' || soloPrepartido || searchQuery.trim()) && (
            <button
              type="button"
              onClick={() => { setDeporteFiltro('todos'); setSoloPrepartido(false); setSearchQuery('') }}
              className="mt-3.5 inline-flex items-center rounded-full border border-[#38BDF8]/35 bg-[#00C8FF]/15 px-4 py-1.5 text-xs font-semibold text-[#7DD3FC] transition active:scale-95"
            >
              Ver todos los partidos
            </button>
          )}
        </div>
      )}

      <div className="space-y-5 !mt-3">
      {GROUPS.map((group) => {
        if (deporteFiltro !== 'todos' && deporteFiltro !== group.key) return null
        const items = filtered.filter((p) => p.deporte === group.key)
        if (items.length === 0) return null

        return (
          <section key={group.key} className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-2">
                <SportIcon sport={group.key} />
                <h3 className="text-[14px] font-bold tracking-tight text-white sm:text-[15px]">
                  {group.label}
                </h3>
              </div>
              <span className="aq-pill font-mono-num rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold text-slate-300">
                {items.length} {items.length === 1 ? 'partido' : 'partidos'}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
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
                const sL = hasScore ? Number(match.scoreLocal) : null
                const sV = hasScore ? Number(match.scoreVisitante) : null
                const localLeads = hasScore && Number.isFinite(sL) && Number.isFinite(sV) && sL > sV
                const awayLeads = hasScore && Number.isFinite(sL) && Number.isFinite(sV) && sV > sL

                return (
                  <button
                    key={match.id}
                    type="button"
                    onClick={() => onSelectMatch?.(match.id)}
                    className={`aq-surface aq-match-row group relative flex w-full cursor-pointer flex-col overflow-hidden rounded-[22px] p-3.5 text-left active:scale-[0.988] ${
                      flashIds.has(match.id) ? 'gq-score-flash ' : ''
                    }${
                      isLive
                        ? 'ring-1 ring-[#38BDF8]/30'
                        : isTrampa
                          ? 'ring-1 ring-rose-400/20'
                          : isFinal
                            ? 'opacity-80 hover:opacity-100'
                            : ''
                    }`}
                  >
                    {/* Indicador lateral sutil para partidos en vivo o trampa */}
                    {(isLive || isTrampa) && (
                      <span
                        className={`pointer-events-none absolute top-3.5 bottom-3.5 left-0 w-[3px] rounded-r-full ${
                          isLive ? 'bg-[#38BDF8]' : 'bg-rose-400/80'
                        }`}
                      />
                    )}

                    {/* Cabecera minimalista: Liga + Estado + Hora / Chevron */}
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-1.5 text-[10.5px] font-medium text-slate-400">
                        <LeagueBadge liga={match.liga} size="xs" />
                        <span className="truncate">{match.liga}</span>
                        {isTrampa && (
                          <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full border border-rose-400/25 bg-rose-500/12 px-1.5 py-0.2 text-[9.5px] font-semibold text-rose-300">
                            <ShieldAlert className="h-2.5 w-2.5" /> Trampa
                          </span>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {isLive ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-[#38BDF8]/30 bg-[#00C8FF]/14 px-2 py-0.5 text-[9.5px] font-semibold text-[#7DD3FC]">
                            <span className="gq-live-dot h-1.5 w-1.5 rounded-full bg-[#38BDF8]" />
                            {match.liveDetail || 'En vivo'}
                          </span>
                        ) : isFinal ? (
                          <span className="aq-pill inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9.5px] font-semibold text-emerald-300">
                            <CheckCircle2 className="h-2.5 w-2.5" /> Final
                          </span>
                        ) : (
                          <span className="aq-pill font-mono-num rounded-full px-2 py-0.5 text-[10.5px] font-semibold text-slate-300">
                            {match.horaVet.replace(' VET', '')}
                          </span>
                        )}
                        <ChevronRight className="h-3.5 w-3.5 text-slate-500 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-slate-300" />
                      </div>
                    </div>

                    {/* Filas de equipos estilo Apple Sports */}
                    <div className="space-y-2">
                      {/* Local */}
                      <div className="flex items-center justify-between gap-2.5">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <TeamBadge team={match.local} size="sm" />
                          <div className="min-w-0">
                            <p
                              className={`truncate text-[13.5px] leading-tight tracking-tight ${
                                hasScore && awayLeads ? 'font-medium text-slate-400' : 'font-semibold text-white'
                              }`}
                            >
                              {match.local.nombre}
                            </p>
                          </div>
                          {match.local.record && (
                            <span className="font-mono-num shrink-0 text-[10px] font-medium text-slate-400">
                              {match.local.record}
                            </span>
                          )}
                        </div>
                        {hasScore && (
                          <span
                            className={`font-mono-num shrink-0 text-[16px] leading-none tracking-tight ${
                              localLeads
                                ? isLive
                                  ? 'font-extrabold text-[#7DD3FC]'
                                  : 'font-extrabold text-white'
                                : 'font-semibold text-slate-400'
                            }`}
                          >
                            {match.scoreLocal}
                          </span>
                        )}
                      </div>

                      {/* Visitante */}
                      <div className="flex items-center justify-between gap-2.5">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <TeamBadge team={match.visitante} size="sm" />
                          <div className="min-w-0">
                            <p
                              className={`truncate text-[13.5px] leading-tight tracking-tight ${
                                hasScore && localLeads ? 'font-medium text-slate-400' : 'font-semibold text-white'
                              }`}
                            >
                              {match.visitante.nombre}
                            </p>
                          </div>
                          {match.visitante.record && (
                            <span className="font-mono-num shrink-0 text-[10px] font-medium text-slate-400">
                              {match.visitante.record}
                            </span>
                          )}
                        </div>
                        {hasScore && (
                          <span
                            className={`font-mono-num shrink-0 text-[16px] leading-none tracking-tight ${
                              awayLeads
                                ? isLive
                                  ? 'font-extrabold text-[#7DD3FC]'
                                  : 'font-extrabold text-white'
                                : 'font-semibold text-slate-400'
                            }`}
                          >
                            {match.scoreVisitante}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          </section>
        )
      })}
      </div>
    </div>
  )
}
