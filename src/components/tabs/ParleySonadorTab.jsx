import React, { useMemo, useState } from 'react'
import { AlertTriangle, Flame, Sparkles } from 'lucide-react'
import { MatchupBadges } from '../TeamBadge'
import { formatPct, formatStakeAmount, getTrafficLight } from '../../utils/format'

const SPORT_GROUPS = [
  {
    key: 'futbol',
    match: (d) => d.toLowerCase().includes('fút') || d.toLowerCase().includes('fut'),
    label: 'Fútbol · Europa',
    dot: 'bg-[#38BDF8] shadow-[0_0_10px_#38BDF8]',
  },
  {
    key: 'nba',
    match: (d) => d.toLowerCase().includes('nba'),
    label: 'NBA · Estados Unidos',
    dot: 'bg-emerald-400 shadow-[0_0_10px_#34D399]',
  },
  {
    key: 'lvbp',
    match: (d) => {
      const s = d.toLowerCase()
      return s.includes('baseball') || s.includes('lvbp') || s.includes('mlb')
    },
    label: 'Baseball',
    dot: 'bg-amber-400 shadow-[0_0_10px_#FBBF24]',
  },
]

export function ParleySonadorTab({ sonador, sonadorCombinado, trampaIds, bankroll = 0, bankrollCurrency = 'USD', onSelectMatch }) {
  const [viewMode, setViewMode] = useState('estandar')
  const [modeExiting, setModeExiting] = useState(false)
  const [hasSwitchedMode, setHasSwitchedMode] = useState(false)
  const [comboSport, setComboSport] = useState('todos')

  const switchMode = (next) => {
    if (next === viewMode) return
    setHasSwitchedMode(true)
    setModeExiting(true)
    window.setTimeout(() => {
      setViewMode(next)
      setModeExiting(false)
    }, 110)
  }

  const units = Math.min(0.25, Number(sonador.unidades) || 0.25)

  const comboUnits = Math.min(0.15, Number(sonadorCombinado?.unidades) || 0.1)
  const stdStake = formatStakeAmount(units, bankroll, bankrollCurrency)
  const comboStake = formatStakeAmount(comboUnits, bankroll, bankrollCurrency)
  const comboSels = Array.isArray(sonadorCombinado?.selecciones)
    ? sonadorCombinado.selecciones
    : []

  const availableComboSports = useMemo(() => {
    const sports = new Set()
    for (const sel of comboSels) {
      const d = String(sel.deporte || '').toLowerCase()
      if (d.includes('fút') || d.includes('fut')) sports.add('futbol')
      else if (d.includes('nba')) sports.add('nba')
      else if (d.includes('baseball') || d.includes('lvbp') || d.includes('mlb')) sports.add('lvbp')
    }
    const opts = [{ id: 'todos', label: 'Combinado' }]
    if (sports.has('futbol')) opts.push({ id: 'futbol', label: 'Fútbol' })
    if (sports.has('nba')) opts.push({ id: 'nba', label: 'NBA' })
    if (sports.has('lvbp')) opts.push({ id: 'lvbp', label: 'Baseball' })
    return opts
  }, [comboSels])

  const { filteredComboSels, comboProbConjunta, comboHasTrampa, comboByMatch } = useMemo(() => {
    const activeSport = availableComboSports.some((o) => o.id === comboSport)
      ? comboSport
      : 'todos'
    const filtered = comboSels.filter((sel) => {
      if (activeSport === 'todos') return true
      const d = String(sel.deporte || '').toLowerCase()
      if (activeSport === 'futbol') return d.includes('fút') || d.includes('fut')
      if (activeSport === 'nba') return d.includes('nba')
      if (activeSport === 'lvbp') return d.includes('baseball') || d.includes('lvbp') || d.includes('mlb')
      return true
    })
    const product = filtered.reduce((acc, sel) => acc * (Number(sel.probabilidad) / 100), 1)
    const conflict = filtered.some((sel) => trampaIds.has(sel.partidoId))
    const byMatch = new Map()
    for (const sel of filtered) {
      if (!byMatch.has(sel.partidoId)) {
        byMatch.set(sel.partidoId, {
          partidoId: sel.partidoId,
          deporte: sel.deporte,
          liga: sel.liga,
          local: sel.local,
          visitante: sel.visitante,
          picks: [],
        })
      }
      byMatch.get(sel.partidoId).picks.push(sel)
    }
    return {
      filteredComboSels: filtered,
      comboProbConjunta: filtered.length > 0 ? product * 100 : 0,
      comboHasTrampa: conflict,
      comboByMatch: Array.from(byMatch.values()),
    }
  }, [comboSels, comboSport, availableComboSports, trampaIds])

  const { probConjunta, hasTrampaConflict, grouped } = useMemo(() => {
    const product = sonador.selecciones.reduce((acc, sel) => acc * (Number(sel.probabilidad) / 100), 1)
    const conflict = sonador.selecciones.some((sel) => trampaIds.has(sel.partidoId))

    const groups = SPORT_GROUPS.map((g) => ({
      ...g,
      items: sonador.selecciones.filter((s) => g.match(s.deporte || '')),
    })).filter((g) => g.items.length > 0)

    const knownKeys = new Set(groups.flatMap((g) => g.items.map((i) => `${i.partidoId}-${i.mercado}`)))
    const extras = sonador.selecciones.filter((s) => !knownKeys.has(`${s.partidoId}-${s.mercado}`))
    if (extras.length > 0) {
      groups.push({ key: 'otros', label: 'Otras selecciones', dot: 'bg-purple-400', items: extras })
    }

    return {
      probConjunta: sonador.selecciones.length > 0 ? product * 100 : 0,
      hasTrampaConflict: conflict,
      grouped: groups,
    }
  }, [sonador.selecciones, trampaIds])

  const isCombo = viewMode === 'sgp'

  return (
    <div className="mx-auto max-w-4xl space-y-3.5">
      {/* Encabezado unificado y selector Estándar vs SGP */}
      <div className="flex flex-col items-center gap-3 text-center sm:flex-row sm:items-center sm:justify-between sm:text-left">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
            {isCombo ? (
              <>Combinado <span className="text-rose-400">SGP</span></>
            ) : (
              <span className="text-[#38BDF8]">Múltiple</span>
            )}
          </h2>
          <p className="text-xs text-slate-400">
            {isCombo ? (
              <>
                {comboSels.length > 0 ? (
                  <>Prob. estimada: <strong className="font-mono-num text-rose-300">{formatPct(comboProbConjunta)}</strong> · correlacionado</>
                ) : (
                  'Pendiente del próximo ciclo'
                )}
              </>
            ) : (
              <>
                Prob. conjunta: <strong className="font-mono-num text-[#7DD3FC]">{formatPct(probConjunta)}</strong> · {sonador.selecciones.length} {sonador.selecciones.length === 1 ? 'pata' : 'patas'}
              </>
            )}
          </p>
        </div>

        <div className={`rounded-full border px-3.5 py-1.5 font-mono-num text-xs font-semibold whitespace-nowrap ${
          isCombo
            ? 'border-rose-400/35 bg-rose-500/12 text-rose-200'
            : 'gq-pill-glow text-white'
        }`}>
          {isCombo ? `${comboUnits.toFixed(2)} U` : `${units.toFixed(2)} U`}
        </div>
      </div>

      {/* Selector compacto con indicador deslizante */}
      <div className="flex justify-center">
        <div className="w-full max-w-sm rounded-full border border-white/12 bg-white/[0.05] p-1 backdrop-blur-xl">
          <div className="relative grid grid-cols-2">
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute inset-y-0 left-0 w-1/2 rounded-full transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                isCombo
                  ? 'bg-rose-500/30 ring-1 ring-rose-400/40 shadow-[0_0_16px_rgba(244,63,94,0.28)]'
                  : 'bg-purple-500/28 ring-1 ring-purple-400/40 shadow-[0_0_16px_rgba(168,85,247,0.28)]'
              }`}
              style={{ transform: `translateX(${isCombo ? 100 : 0}%)` }}
            />
            <button
              type="button"
              onClick={() => switchMode('estandar')}
              className={`relative z-10 inline-flex items-center justify-center gap-1.5 rounded-full py-1.5 text-[11.5px] font-semibold transition-colors duration-200 ${
                !isCombo ? 'text-purple-100' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Estándar ({units.toFixed(2)} U)
            </button>
            <button
              type="button"
              onClick={() => switchMode('sgp')}
              className={`relative z-10 inline-flex items-center justify-center gap-1.5 rounded-full py-1.5 text-[11.5px] font-semibold transition-colors duration-200 ${
                isCombo ? 'text-rose-100' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              SGP ({comboUnits.toFixed(2)} U)
            </button>
          </div>
        </div>
      </div>

      {(isCombo ? comboStake : stdStake) && (
        <div className="flex justify-center">
          <span className="font-mono-num rounded-full border border-white/10 bg-white/[0.045] px-3 py-1 text-[10.5px] font-semibold text-slate-200 backdrop-blur-xl">
            Apuesta sugerida ({isCombo ? 'SGP' : 'Estándar'}):{' '}
            <span className="text-[#7DD3FC]">{isCombo ? comboStake : stdStake}</span>
          </span>
        </div>
      )}

      {/* Contenido con transición solo al alternar Estándar vs SGP (evita doble animación al entrar) */}
      <div className={modeExiting ? 'gq-fade-out space-y-3.5' : hasSwitchedMode ? 'gq-fade-up space-y-3.5' : 'space-y-3.5'}>
        {!isCombo ? (
          <>
            <div className="flex flex-wrap items-center justify-center gap-4 rounded-full border border-white/8 bg-white/[0.03] px-4 py-2 text-[10.5px] font-medium text-slate-300 backdrop-blur-xl">
              <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-emerald-400" />Alta 70%+</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-amber-400" />Media 55–69%</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-orange-400" />Valor 45–54%</span>
            </div>

            {hasTrampaConflict && (
              <div className="flex items-center gap-2 rounded-2xl border border-rose-400/40 bg-rose-500/12 px-4 py-2.5 text-xs font-semibold text-rose-200">
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
                Advertencia: Se detectó un partido de &quot;No Tocar · Trampa&quot;.
              </div>
            )}

            <div className="space-y-3">
              {grouped.length === 0 ? (
                <div className="gq-card rounded-[22px] px-4 py-8 text-center text-xs text-slate-400">
                  Sin selecciones limpias hoy para el Múltiple.
                </div>
              ) : (
                grouped.map((group) => (
                  <section key={group.key} className="gq-card overflow-hidden rounded-[22px]">
                    <div className="flex items-center justify-between gap-2 px-4 pt-3.5 pb-2">
                      <div className="flex items-center gap-2">
                        <span className={`h-2 w-2 rounded-full ${group.dot || 'bg-purple-400'}`} />
                        <h3 className="text-[12.5px] font-bold tracking-tight text-white">{group.label}</h3>
                      </div>
                      <span className="gq-dark-pill font-mono-num rounded-full px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                        {group.items.length}
                      </span>
                    </div>

                    <div className="divide-y divide-white/6 px-2 pb-2">
                      {group.items.map((sel, idx) => {
                        const light = getTrafficLight(sel.probabilidad)
                        return (
                          <button
                            key={`${sel.partidoId}-${idx}`}
                            type="button"
                            onClick={() => onSelectMatch?.(sel.partidoId)}
                            className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl px-2.5 py-2.5 text-left transition hover:bg-white/6 active:scale-[0.99]"
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <span className={`h-2 w-2 rounded-full shrink-0 ${light.dot}`} />
                              <MatchupBadges local={sel.local} visitante={sel.visitante} size="sm" />
                              <div className="min-w-0">
                                <p className="text-[13.5px] font-semibold leading-snug text-white">{sel.mercado}</p>
                                <p className="truncate text-[11px] text-slate-400">{sel.local.nombre} vs {sel.visitante.nombre}</p>
                              </div>
                            </div>
                            <span className={`shrink-0 font-mono-num text-[12.5px] font-bold ${light.text}`}>{sel.probabilidad}%</span>
                          </button>
                        )
                      })}
                    </div>
                  </section>
                ))
              )}
            </div>
          </>
        ) : (
          <>
            {availableComboSports.length > 1 && (
              <div className="flex justify-center">
                <div className="inline-flex flex-nowrap rounded-full border border-white/10 bg-white/[0.04] p-0.5 backdrop-blur-xl">
                  {availableComboSports.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setComboSport(opt.id)}
                      className={`whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                        comboSport === opt.id
                          ? 'bg-rose-500/75 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-start gap-2 rounded-2xl border border-amber-400/20 bg-amber-500/[0.07] px-3.5 py-2.5 text-[11px] text-amber-100/90 backdrop-blur-xl">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
              <p className="leading-snug">
                <strong className="text-amber-300">Alto riesgo:</strong> varias patas del mismo partido · Máx. <strong>{comboUnits.toFixed(2)} U</strong>.
              </p>
            </div>

            {comboHasTrampa && (
              <div className="flex items-center gap-2 rounded-2xl border border-rose-400/40 bg-rose-500/12 px-4 py-2.5 text-xs font-semibold text-rose-200">
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
                Advertencia: Se detectó un partido de &quot;No Tocar · Trampa&quot;.
              </div>
            )}

            {comboByMatch.length > 0 ? (
              <div className="gq-card overflow-hidden rounded-[22px] border border-rose-400/20">
                <div className="flex flex-nowrap items-center justify-between gap-2 px-4 pt-3.5 pb-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="h-2 w-2 shrink-0 rounded-full bg-rose-400 shadow-[0_0_8px_#FB7185]" />
                    <span className="min-w-0 truncate text-[12.5px] font-bold text-white">Combinadas · SGP</span>
                  </div>
                  <span className="gq-dark-pill shrink-0 whitespace-nowrap font-mono-num rounded-full px-2.5 py-0.5 text-[10px] font-semibold text-rose-200">
                    {filteredComboSels.length} {filteredComboSels.length === 1 ? 'pata' : 'patas'} · {comboByMatch.length} {comboByMatch.length === 1 ? 'juego' : 'juegos'}
                  </span>
                </div>

                <div className="divide-y divide-white/6 px-2 pb-2">
                  {comboByMatch.map((group) => (
                    <button
                      key={group.partidoId}
                      type="button"
                      onClick={() => onSelectMatch?.(group.partidoId)}
                      className="flex w-full cursor-pointer flex-col gap-2 rounded-2xl px-2.5 py-2.5 text-left transition hover:bg-rose-500/8"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <MatchupBadges local={group.local} visitante={group.visitante} size="sm" />
                          <span className="truncate text-[13px] font-semibold text-white">
                            {group.local.nombre} vs {group.visitante.nombre}
                          </span>
                        </div>
                        <span className="shrink-0 rounded-full border border-rose-400/25 bg-rose-500/12 px-2 py-0.5 font-mono-num text-[10px] font-semibold text-rose-200 whitespace-nowrap">
                          {group.picks.length} {group.picks.length === 1 ? 'pata' : 'patas'}
                        </span>
                      </div>

                      <div className="space-y-1 pl-1">
                        {group.picks.map((sel, i) => {
                          const light = getTrafficLight(sel.probabilidad)
                          return (
                            <div
                              key={`${sel.partidoId}-${i}`}
                              className="flex items-center justify-between gap-2 rounded-xl border border-white/8 bg-black/20 px-3 py-1.5 text-xs"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${light.dot}`} />
                                <span className="truncate font-semibold text-slate-100">{sel.mercado}</span>
                              </div>
                              <span className={`shrink-0 font-mono-num font-bold ${light.text}`}>{sel.probabilidad}%</span>
                            </div>
                          )
                        })}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="gq-card rounded-[22px] px-4 py-6 text-center text-xs text-slate-300">
                Aún no hay boleto combinado SGP hoy. Se generará en el próximo ciclo automático.
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
