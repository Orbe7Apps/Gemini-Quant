import React, { useMemo, useState } from 'react'
import { AlertTriangle, Flame } from 'lucide-react'
import { MatchupBadges } from '../TeamBadge'
import { formatBs, formatPct, getTrafficLight } from '../../utils/format'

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
    match: (d) => d.toLowerCase().includes('lvbp') || d.toLowerCase().includes('mlb'),
    label: 'LVBP · Venezuela',
    dot: 'bg-amber-400 shadow-[0_0_10px_#FBBF24]',
  },
]

export function ParleySonadorTab({ sonador, sonadorCombinado, bankroll, trampaIds, onSelectMatch }) {
  const [comboSport, setComboSport] = useState('todos')
  const units = Math.min(0.25, Number(sonador.unidades) || 0.25)
  const montoBs = bankroll * 0.01 * units

  const comboUnits = Math.min(0.15, Number(sonadorCombinado?.unidades) || 0.1)
  const comboMontoBs = bankroll * 0.01 * comboUnits
  const comboSels = Array.isArray(sonadorCombinado?.selecciones)
    ? sonadorCombinado.selecciones
    : []

  const availableComboSports = useMemo(() => {
    const sports = new Set()
    for (const sel of comboSels) {
      const d = String(sel.deporte || '').toLowerCase()
      if (d.includes('fút') || d.includes('fut')) sports.add('futbol')
      else if (d.includes('nba')) sports.add('nba')
      else if (d.includes('lvbp') || d.includes('mlb')) sports.add('lvbp')
    }
    const opts = [{ id: 'todos', label: 'Combinado' }]
    if (sports.has('futbol')) opts.push({ id: 'futbol', label: 'Fútbol' })
    if (sports.has('nba')) opts.push({ id: 'nba', label: 'NBA' })
    if (sports.has('lvbp')) opts.push({ id: 'lvbp', label: 'LVBP' })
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
      if (activeSport === 'lvbp') return d.includes('lvbp') || d.includes('mlb')
      return true
    })
    const product = filtered.reduce(
      (acc, sel) => acc * (Number(sel.probabilidad) / 100),
      1,
    )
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
    const product = sonador.selecciones.reduce(
      (acc, sel) => acc * (Number(sel.probabilidad) / 100),
      1,
    )
    const conflict = sonador.selecciones.some((sel) => trampaIds.has(sel.partidoId))

    const groups = SPORT_GROUPS.map((g) => ({
      ...g,
      items: sonador.selecciones.filter((s) => g.match(s.deporte || '')),
    })).filter((g) => g.items.length > 0)

    const knownKeys = new Set(groups.flatMap((g) => g.items.map((i) => `${i.partidoId}-${i.mercado}`)))
    const extras = sonador.selecciones.filter(
      (s) => !knownKeys.has(`${s.partidoId}-${s.mercado}`),
    )
    if (extras.length > 0) {
      groups.push({
        key: 'otros',
        label: 'OTRAS SELECCIONES',
        dot: 'bg-purple-400',
        items: extras,
      })
    }

    return {
      probConjunta: product * 100,
      hasTrampaConflict: conflict,
      grouped: groups,
    }
  }, [sonador.selecciones, trampaIds])

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex flex-col items-center gap-2.5 text-center sm:flex-row sm:items-center sm:justify-between sm:text-left">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
            Parley <span className="text-[#38BDF8]">Soñador</span>
          </h2>
          <p className="text-xs text-slate-400">
            Probabilidad conjunta:{' '}
            <strong className="font-mono-num text-[#7DD3FC]">{formatPct(probConjunta)}</strong>
          </p>
        </div>

        <div className="gq-pill-glow rounded-full px-4 py-1.5 font-mono-num text-xs font-semibold text-white whitespace-nowrap">
          {units.toFixed(2)} U · {formatBs(montoBs)}
        </div>
      </div>

      {/* Banner glass principal con leyenda semáforo */}
      <div className="gq-card overflow-hidden rounded-[22px] border border-purple-400/20">
        <div className="flex flex-nowrap items-center justify-between gap-2 px-4 pt-3.5 pb-2.5 sm:px-5">
          <div className="flex min-w-0 items-center gap-2">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-purple-400 shadow-[0_0_10px_#C084FC]" />
            <span className="min-w-0 truncate text-[12.5px] font-bold tracking-tight text-white sm:text-sm">
              Parley Soñador · {sonador.cintillo}
            </span>
          </div>
          <span className="gq-dark-pill shrink-0 whitespace-nowrap font-mono-num rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold text-purple-200">
            Mín. {units.toFixed(2)} U
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4 border-t border-white/6 bg-black/15 px-4 py-2.5 text-[11px] font-medium text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Alta (70%+)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            Media (55–69%)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-orange-400" />
            Valor (45–54%)
          </span>
        </div>
      </div>

      {hasTrampaConflict && (
        <div className="flex items-center gap-2 rounded-xl border border-[#F43F5E]/55 bg-[#F43F5E]/15 px-4 py-2.5 text-xs font-semibold text-rose-200">
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
          Advertencia: Se detectó un partido de &quot;No Tocar · Trampa&quot; dentro del boleto.
        </div>
      )}

      {/* Bloques agrupados por deporte estilo Minimal Glass */}
      <div className="space-y-4">
        {grouped.map((group) => (
          <section key={group.key} className="gq-card overflow-hidden rounded-[22px]">
            <div className="flex items-center justify-between gap-2 px-4 pt-4 pb-2.5 sm:px-5">
              <div className="flex items-center gap-2.5">
                <span className={`h-2.5 w-2.5 rounded-full ${group.dot || 'bg-purple-400'}`} />
                <h3 className="text-[13px] font-bold tracking-tight text-white sm:text-base">
                  {group.label}
                </h3>
              </div>
              <span className="gq-dark-pill font-mono-num rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold text-slate-300">
                {group.items.length}
              </span>
            </div>

            <div className="divide-y divide-white/6 px-2 pb-2 sm:px-3">
              {group.items.map((sel, idx) => {
                const light = getTrafficLight(sel.probabilidad)
                return (
                  <button
                    key={`${sel.partidoId}-${idx}`}
                    type="button"
                    onClick={() => onSelectMatch?.(sel.partidoId)}
                    className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl px-2.5 py-3 text-left transition hover:bg-white/6 active:scale-[0.99] sm:px-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`h-2 w-2 rounded-full shrink-0 ${light.dot}`}
                        title={`${light.label} (${sel.probabilidad}%)`}
                      />
                      <MatchupBadges local={sel.local} visitante={sel.visitante} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-[13.5px] font-semibold text-white">
                          {sel.mercado}
                        </p>
                        <p className="truncate text-[11px] text-slate-400">
                          {sel.local.nombre} vs {sel.visitante.nombre}
                        </p>
                      </div>
                    </div>

                    <span className={`shrink-0 font-mono-num text-[13px] font-bold ${light.text}`}>
                      {sel.probabilidad}%
                    </span>
                  </button>
                )
              })}
            </div>
          </section>
        ))}
      </div>

      {/* Parley Combinado Aparte (SGP · Alto Riesgo) */}
      <div className="pt-4 space-y-3 border-t border-white/10">
        <div className="flex flex-col items-center gap-2.5 text-center sm:flex-row sm:items-center sm:justify-between sm:text-left">
          <div>
            <h3 className="flex items-center justify-center gap-1.5 text-base font-bold tracking-tight text-white sm:justify-start sm:text-lg">
              <Flame className="h-4.5 w-4.5 text-amber-400 shrink-0" />
              <span>
                Parley <span className="text-rose-400">Combinado</span> (Alto Riesgo)
              </span>
            </h3>
            <p className="text-xs text-slate-400">
              {comboSels.length > 0 ? (
                <>
                  Prob. conjunta estimada:{' '}
                  <strong className="font-mono-num text-rose-300">
                    {formatPct(comboProbConjunta)}
                  </strong>
                  <span className="ml-1 text-[10px] text-slate-500">(patas correlacionadas)</span>
                </>
              ) : (
                'Pendiente del próximo ciclo automático'
              )}
            </p>
          </div>

          <div className="rounded-full border border-rose-400/35 bg-rose-500/12 px-3.5 py-1 font-mono-num text-xs font-semibold text-rose-200 whitespace-nowrap">
            {comboUnits.toFixed(2)} U · {formatBs(comboMontoBs)}
          </div>
        </div>

        {availableComboSports.length > 1 && (
          <div className="flex justify-center">
            <div className="inline-flex flex-nowrap rounded-full border border-white/12 bg-white/5 p-1 backdrop-blur-xl">
              {availableComboSports.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setComboSport(opt.id)}
                  className={`whitespace-nowrap rounded-full px-3.5 py-1 text-xs font-semibold transition ${
                    comboSport === opt.id
                      ? 'bg-rose-500/80 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-400/25 bg-amber-500/10 px-4 py-3 text-xs text-amber-100 backdrop-blur-xl">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <p className="leading-relaxed">
            <strong className="text-amber-300">Riesgo aumentado:</strong> este boleto combina{' '}
            <strong>varias jugadas dentro del mismo partido</strong>. Usa solo un monto simbólico (tope sugerido: <strong>{comboUnits.toFixed(2)} U</strong>).
          </p>
        </div>

        {comboHasTrampa && (
          <div className="flex items-center gap-2 rounded-xl border border-[#F43F5E]/55 bg-[#F43F5E]/15 px-4 py-2.5 text-xs font-semibold text-rose-200">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
            Advertencia: Se detectó un partido de &quot;No Tocar · Trampa&quot; dentro del boleto combinado.
          </div>
        )}

        {comboByMatch.length > 0 ? (
          <div className="gq-card overflow-hidden rounded-[22px] border border-rose-400/20">
            <div className="flex flex-nowrap items-center justify-between gap-2 px-4 pt-4 pb-2.5 sm:px-5">
              <div className="flex min-w-0 items-center gap-2">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-rose-400 shadow-[0_0_10px_#FB7185]" />
                <span className="min-w-0 truncate text-[12.5px] font-bold tracking-tight text-white sm:text-sm">
                  Combinadas · SGP
                </span>
              </div>
              <span className="gq-dark-pill shrink-0 whitespace-nowrap font-mono-num rounded-full px-2.5 py-0.5 text-[10px] font-semibold text-rose-200 sm:px-3 sm:text-[11px]">
                {filteredComboSels.length} {filteredComboSels.length === 1 ? 'pata' : 'patas'} · {comboByMatch.length} {comboByMatch.length === 1 ? 'juego' : 'juegos'}
              </span>
            </div>

            <div className="divide-y divide-white/6 px-2 pb-2 sm:px-3">
              {comboByMatch.map((group) => (
                <button
                  key={group.partidoId}
                  type="button"
                  onClick={() => onSelectMatch?.(group.partidoId)}
                  className="flex w-full cursor-pointer flex-col gap-2 rounded-2xl px-2.5 py-3 text-left transition hover:bg-rose-500/8 sm:px-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <MatchupBadges local={group.local} visitante={group.visitante} size="sm" />
                      <span className="truncate text-[13.5px] font-semibold text-white">
                        {group.local.nombre} vs {group.visitante.nombre}
                      </span>
                      <span className="hidden rounded-full bg-white/8 px-2 py-0.5 text-[10px] font-medium text-slate-300 sm:inline">
                        {group.liga}
                      </span>
                    </div>
                    <span className="shrink-0 rounded-full border border-rose-400/25 bg-rose-500/12 px-2 py-0.5 font-mono-num text-[10px] font-semibold text-rose-200 whitespace-nowrap">
                      {group.picks.length} {group.picks.length === 1 ? 'pata' : 'patas'}
                    </span>
                  </div>

                  <div className="space-y-1.5 pl-1">
                    {group.picks.map((sel, i) => {
                      const light = getTrafficLight(sel.probabilidad)
                      return (
                        <div
                          key={`${sel.partidoId}-${i}`}
                          className="flex items-center justify-between gap-2 rounded-xl border border-white/8 bg-black/20 px-3 py-1.5 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className={`h-2 w-2 rounded-full shrink-0 ${light.dot}`} />
                            <span className="truncate font-semibold text-slate-100">
                              {sel.mercado}
                            </span>
                          </div>
                          <span className={`shrink-0 font-mono-num font-bold ${light.text}`}>
                            {sel.probabilidad}%
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="gq-card rounded-2xl px-4 py-5 text-center text-xs text-slate-300">
            Aún no se ha generado el boleto combinado de hoy. Se llenará automáticamente en el próximo ciclo (<strong>7:00 AM</strong>, <strong>12:00 PM</strong>, <strong>4:30 PM</strong> o <strong>9:00 PM VET</strong>).
          </div>
        )}
      </div>
    </div>
  )
}
