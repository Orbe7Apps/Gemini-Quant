import React, { useMemo, useState } from 'react'
import { AlertTriangle, Flame } from 'lucide-react'
import { MatchupBadges } from '../TeamBadge'
import { formatBs, formatPct, getTrafficLight } from '../../utils/format'

const SPORT_GROUPS = [
  {
    key: 'futbol',
    match: (d) => d.toLowerCase().includes('fút') || d.toLowerCase().includes('fut'),
    label: 'FÚTBOL · EUROPA',
    bar: 'bg-gradient-to-r from-[#00B4FF] via-[#00C8FF] to-[#0EA5E9]',
    border: 'border-[#00C8FF]/55',
    titleText: 'text-white',
  },
  {
    key: 'nba',
    match: (d) => d.toLowerCase().includes('nba'),
    label: 'NBA · ESTADOS UNIDOS',
    bar: 'bg-gradient-to-r from-[#16A34A] via-[#22C55E] to-[#16A34A]',
    border: 'border-[#22C55E]/55',
    titleText: 'text-white',
  },
  {
    key: 'lvbp',
    match: (d) => d.toLowerCase().includes('lvbp') || d.toLowerCase().includes('mlb'),
    label: 'LVBP · VENEZUELA',
    bar: 'bg-gradient-to-r from-[#F59E0B] via-[#FBBF24] to-[#F59E0B]',
    border: 'border-[#F59E0B]/60',
    titleText: 'text-[#07131F]',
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
        bar: 'bg-gradient-to-r from-[#7C3AED] to-[#9333EA]',
        border: 'border-[#9333EA]/55',
        titleText: 'text-white',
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
          <h2 className="text-lg font-extrabold uppercase tracking-wide text-white sm:text-xl">
            Parley <span className="text-[#00C8FF]">Soñador</span>
          </h2>
          <p className="text-xs text-slate-400">
            Probabilidad conjunta:{' '}
            <strong className="font-mono-num text-[#38BDF8]">{formatPct(probConjunta)}</strong>
          </p>
        </div>

        <div className="gq-pill-glow rounded-full px-4 py-1.5 font-mono-num text-xs font-extrabold text-white whitespace-nowrap">
          {units.toFixed(2)} U · {formatBs(montoBs)}
        </div>
      </div>

      {/* Banner Morado principal con leyenda semáforo */}
      <div className="gq-card overflow-hidden rounded-2xl border border-[#9333EA]/65">
        <div className="flex flex-nowrap items-center justify-between gap-2 bg-gradient-to-r from-[#7C3AED] via-[#8B5CF6] to-[#9333EA] px-3 py-2.5 sm:px-4">
          <span className="min-w-0 truncate text-[11.5px] font-extrabold uppercase tracking-wide text-white sm:text-sm">
            PARLEY SOÑADOR · {sonador.cintillo}
          </span>
          <span className="gq-dark-pill shrink-0 whitespace-nowrap font-mono-num rounded-full px-2.5 py-0.5 text-[10px] font-extrabold text-white sm:px-3 sm:py-1 sm:text-[11px]">
            MÍN. {units.toFixed(2)} U
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-5 bg-[#0E1F30]/95 px-4 py-2.5 text-xs font-medium text-slate-200">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
            Alta (70%+)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400 shadow-[0_0_8px_#fbbf24]" />
            Media (55-69%)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-orange-400 shadow-[0_0_8px_#fb923c]" />
            Valor (45-54%)
          </span>
        </div>
      </div>

      {hasTrampaConflict && (
        <div className="flex items-center gap-2 rounded-xl border border-[#F43F5E]/55 bg-[#F43F5E]/15 px-4 py-2.5 text-xs font-semibold text-rose-200">
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
          Advertencia: Se detectó un partido de &quot;No Tocar · Trampa&quot; dentro del boleto.
        </div>
      )}

      {/* Bloques agrupados por deporte con barras sólidas de color */}
      <div className="space-y-4">
        {grouped.map((group) => (
          <section key={group.key} className={`gq-card overflow-hidden rounded-2xl border ${group.border}`}>
            <div className={`flex items-center justify-between gap-2 px-4 py-2.5 ${group.bar}`}>
              <h3 className={`text-sm font-extrabold uppercase tracking-wide sm:text-base ${group.titleText}`}>
                {group.label}
              </h3>
              <span className="gq-dark-pill font-mono-num rounded-full px-3 py-0.5 text-[11px] font-extrabold text-white">
                {group.items.length} {group.items.length === 1 ? 'SELECCIÓN' : 'SELECCIONES'}
              </span>
            </div>

            <div className="divide-y divide-slate-700/45 bg-[#0E1F30]/95">
              {group.items.map((sel, idx) => {
                const light = getTrafficLight(sel.probabilidad)
                return (
                  <button
                    key={`${sel.partidoId}-${idx}`}
                    type="button"
                    onClick={() => onSelectMatch?.(sel.partidoId)}
                    className="flex w-full cursor-pointer flex-col gap-2 px-4 py-3 text-left transition hover:bg-[#00C8FF]/8 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`h-2.5 w-2.5 rounded-full shrink-0 ${light.dot}`}
                        title={`${light.label} (${sel.probabilidad}%)`}
                      />
                      <MatchupBadges local={sel.local} visitante={sel.visitante} size="sm" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white">
                          {sel.mercado}{' '}
                          <span className="font-normal text-slate-300/85">
                            ({sel.local.nombre} vs {sel.visitante.nombre})
                          </span>
                        </p>
                      </div>
                    </div>

                    <span className="shrink-0 pl-5 text-xs font-semibold text-slate-300 sm:pl-0">
                      {light.label} {light.range} ·{' '}
                      <span className={`font-mono-num ${light.text}`}>{sel.probabilidad}%</span>
                    </span>
                  </button>
                )
              })}
            </div>
          </section>
        ))}
      </div>

      {/* Parley Combinado Aparte (SGP · Alto Riesgo) */}
      <div className="pt-4 space-y-3 border-t border-slate-700/50">
        <div className="flex flex-col items-center gap-2.5 text-center sm:flex-row sm:items-center sm:justify-between sm:text-left">
          <div>
            <h3 className="flex items-center justify-center gap-1.5 text-base font-extrabold uppercase tracking-wide text-white sm:justify-start sm:text-lg">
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

          <div className="rounded-full border border-[#F43F5E]/50 bg-[#F43F5E]/15 px-3.5 py-1 font-mono-num text-xs font-extrabold text-rose-200 whitespace-nowrap">
            {comboUnits.toFixed(2)} U · {formatBs(comboMontoBs)}
          </div>
        </div>

        {/* Selector por deporte: Combinado o solo un deporte */}
        {availableComboSports.length > 1 && (
          <div className="flex justify-center">
            <div className="inline-flex flex-nowrap rounded-xl border border-[#F43F5E]/35 bg-[#0E1F30] p-1">
              {availableComboSports.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setComboSport(opt.id)}
                  className={`whitespace-nowrap rounded-lg px-3 py-1 text-xs font-semibold transition ${
                    comboSport === opt.id
                      ? 'bg-[#F43F5E] text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Aviso obligatorio de riesgo aumentado */}
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/45 bg-amber-500/12 px-4 py-3 text-xs text-amber-100">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <p className="leading-relaxed">
            <strong className="text-amber-300">Riesgo aumentado:</strong> este boleto combina{' '}
            <strong>varias jugadas dentro del mismo partido</strong> y suma más encuentros que el
            Parley Soñador estándar. Si un partido se desvía, puede tumbar varias patas a la vez.
            Usa solo un monto simbólico (tope sugerido: <strong>{comboUnits.toFixed(2)} U</strong>).
          </p>
        </div>

        {comboHasTrampa && (
          <div className="flex items-center gap-2 rounded-xl border border-[#F43F5E]/55 bg-[#F43F5E]/15 px-4 py-2.5 text-xs font-semibold text-rose-200">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
            Advertencia: Se detectó un partido de &quot;No Tocar · Trampa&quot; dentro del boleto combinado.
          </div>
        )}

        {comboByMatch.length > 0 ? (
          <div className="gq-card overflow-hidden rounded-2xl border border-[#F43F5E]/55">
            <div className="flex flex-nowrap items-center justify-between gap-2 bg-gradient-to-r from-[#E11D48] via-[#F43F5E] to-[#BE123C] px-3 py-2.5 sm:px-4">
              <span className="min-w-0 truncate text-[11.5px] font-extrabold uppercase tracking-wide text-white sm:text-sm">
                COMBINADAS DEL MISMO PARTIDO · SGP
              </span>
              <span className="gq-dark-pill shrink-0 whitespace-nowrap font-mono-num rounded-full px-2.5 py-0.5 text-[10px] font-extrabold text-white sm:px-3 sm:text-[11px]">
                {filteredComboSels.length} {filteredComboSels.length === 1 ? 'PATA' : 'PATAS'} · {comboByMatch.length} {comboByMatch.length === 1 ? 'JUEGO' : 'JUEGOS'}
              </span>
            </div>

            <div className="divide-y divide-slate-700/45 bg-[#0E1F30]/95">
              {comboByMatch.map((group) => (
                <button
                  key={group.partidoId}
                  type="button"
                  onClick={() => onSelectMatch?.(group.partidoId)}
                  className="flex w-full cursor-pointer flex-col gap-2 px-4 py-3 text-left transition hover:bg-[#F43F5E]/8"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <MatchupBadges local={group.local} visitante={group.visitante} size="sm" />
                      <span className="truncate text-sm font-bold text-white">
                        {group.local.nombre} vs {group.visitante.nombre}
                      </span>
                      <span className="hidden rounded bg-slate-800/90 px-1.5 py-0.5 text-[10px] font-medium text-slate-300 sm:inline">
                        {group.liga}
                      </span>
                    </div>
                    <span className="shrink-0 rounded-full border border-rose-500/40 bg-rose-500/15 px-2 py-0.5 font-mono-num text-[10px] font-bold text-rose-200 whitespace-nowrap">
                      {group.picks.length} {group.picks.length === 1 ? 'pata' : 'patas'}
                    </span>
                  </div>

                  <div className="space-y-1.5 pl-1">
                    {group.picks.map((sel, i) => {
                      const light = getTrafficLight(sel.probabilidad)
                      return (
                        <div
                          key={`${sel.partidoId}-${i}`}
                          className="flex items-center justify-between gap-2 rounded-lg border border-slate-700/50 bg-[#091522]/75 px-3 py-1.5 text-xs"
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
          <div className="rounded-xl border border-slate-700/60 bg-[#0E1F30]/80 px-4 py-5 text-center text-xs text-slate-300">
            Aún no se ha generado el boleto combinado de hoy. Se llenará automáticamente en el próximo ciclo (<strong>7:00 AM</strong>, <strong>12:00 PM</strong>, <strong>4:30 PM</strong> o <strong>9:00 PM VET</strong>) o si ejecutas <strong>Actualizar Gemini Quant</strong> manualmente en GitHub.
          </div>
        )}
      </div>
    </div>
  )
}
