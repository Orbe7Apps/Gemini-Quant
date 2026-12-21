import React, { useMemo } from 'react'
import { AlertTriangle } from 'lucide-react'
import { MatchupBadges } from '../TeamBadge'
import { formatBs, formatPct, getTrafficLight } from '../../utils/format'

const SPORT_GROUPS = [
  { key: 'futbol', match: (d) => d.toLowerCase().includes('fút') || d.toLowerCase().includes('fut'), label: 'FÚTBOL · EUROPA', bar: 'bg-gradient-to-r from-[#00B4FF] via-[#00C8FF] to-[#0EA5E9]', border: 'border-[#00C8FF]/55', titleText: 'text-white' },
  { key: 'nba', match: (d) => d.toLowerCase().includes('nba'), label: 'NBA · ESTADOS UNIDOS', bar: 'bg-gradient-to-r from-[#16A34A] via-[#22C55E] to-[#16A34A]', border: 'border-[#22C55E]/55', titleText: 'text-white' },
  { key: 'lvbp', match: (d) => d.toLowerCase().includes('lvbp') || d.toLowerCase().includes('mlb'), label: 'LVBP · VENEZUELA', bar: 'bg-gradient-to-r from-[#F59E0B] via-[#FBBF24] to-[#F59E0B]', border: 'border-[#F59E0B]/60', titleText: 'text-[#07131F]' },
]

export function ParleySonadorTab({ sonador, bankroll, trampaIds, onSelectMatch }) {
  const units = Math.min(0.25, Number(sonador.unidades) || 0.25)
  const montoBs = bankroll * 0.01 * units

  const { probConjunta, hasTrampaConflict, grouped } = useMemo(() => {
    const product = sonador.selecciones.reduce((acc, sel) => acc * (Number(sel.probabilidad) / 100), 1)
    const conflict = sonador.selecciones.some((sel) => trampaIds.has(sel.partidoId))
    const groups = SPORT_GROUPS.map((g) => ({ ...g, items: sonador.selecciones.filter((s) => g.match(s.deporte || '')) })).filter((g) => g.items.length > 0)
    const knownKeys = new Set(groups.flatMap((g) => g.items.map((i) => `${i.partidoId}-${i.mercado}`)))
    const extras = sonador.selecciones.filter((s) => !knownKeys.has(`${s.partidoId}-${s.mercado}`))
    if (extras.length > 0) groups.push({ key: 'otros', label: 'OTRAS SELECCIONES', bar: 'bg-gradient-to-r from-[#7C3AED] to-[#9333EA]', border: 'border-[#9333EA]/55', titleText: 'text-white', items: extras })
    return { probConjunta: product * 100, hasTrampaConflict: conflict, grouped: groups }
  }, [sonador.selecciones, trampaIds])

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold uppercase tracking-wide text-white sm:text-xl">Parley <span className="text-[#00C8FF]">Soñador</span></h2>
          <p className="text-xs text-slate-400">Probabilidad conjunta real: <strong className="font-mono-num text-[#38BDF8]">{formatPct(probConjunta)}</strong></p>
        </div>
        <div className="gq-pill-glow rounded-full px-4 py-1.5 font-mono-num text-xs font-extrabold text-white">{units.toFixed(2)} U · {formatBs(montoBs)}</div>
      </div>
      <div className="gq-card overflow-hidden rounded-2xl border border-[#9333EA]/65">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-[#7C3AED] via-[#8B5CF6] to-[#9333EA] px-4 py-2.5">
          <span className="text-xs font-extrabold uppercase tracking-wide text-white sm:text-sm">PARLEY SOÑADOR · {sonador.cintillo}</span>
          <span className="gq-dark-pill font-mono-num rounded-full px-3 py-1 text-[11px] font-extrabold text-white">MONTO MÍNIMO · {units.toFixed(2)} U</span>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-5 bg-[#0E1F30]/95 px-4 py-2.5 text-xs font-medium text-slate-200">
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />Alta (70%+)</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-amber-400 shadow-[0_0_8px_#fbbf24]" />Media (55-69%)</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-orange-400 shadow-[0_0_8px_#fb923c]" />Valor (45-54%)</span>
        </div>
      </div>
      {hasTrampaConflict && (
        <div className="flex items-center gap-2 rounded-xl border border-[#F43F5E]/55 bg-[#F43F5E]/15 px-4 py-2.5 text-xs font-semibold text-rose-200">
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" /> Advertencia: Se detectó un partido de &quot;No Tocar · Trampa&quot; dentro del boleto.
        </div>
      )}
      <div className="space-y-4">
        {grouped.map((group) => (
          <section key={group.key} className={`gq-card overflow-hidden rounded-2xl border ${group.border}`}>
            <div className={`flex items-center justify-between gap-2 px-4 py-2.5 ${group.bar}`}>
              <h3 className={`text-sm font-extrabold uppercase tracking-wide sm:text-base ${group.titleText}`}>{group.label}</h3>
              <span className="gq-dark-pill font-mono-num rounded-full px-3 py-0.5 text-[11px] font-extrabold text-white">{group.items.length} {group.items.length === 1 ? 'SELECCIÓN' : 'SELECCIONES'}</span>
            </div>
            <div className="divide-y divide-slate-700/45 bg-[#0E1F30]/95">
              {group.items.map((sel, idx) => {
                const light = getTrafficLight(sel.probabilidad)
                return (
                  <button key={`${sel.partidoId}-${idx}`} type="button" onClick={() => onSelectMatch?.(sel.partidoId)} className="flex w-full cursor-pointer flex-col gap-2 px-4 py-3 text-left transition hover:bg-[#00C8FF]/8 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${light.dot}`} title={`${light.label} (${sel.probabilidad}%)`} />
                      <MatchupBadges local={sel.local} visitante={sel.visitante} size="sm" />
                      <p className="text-sm font-semibold text-white">{sel.mercado} <span className="font-normal text-slate-300/85">({sel.local.nombre} vs {sel.visitante.nombre})</span></p>
                    </div>
                    <span className="shrink-0 pl-5 text-xs font-semibold text-slate-300 sm:pl-0">{light.label} {light.range} · <span className={`font-mono-num ${light.text}`}>{sel.probabilidad}%</span></span>
                  </button>
                )
              })}
            </div>
          </section>
        ))}
      </div>
      <div className="rounded-xl border border-slate-700/60 bg-[#0B1826]/90 px-4 py-2.5 text-center font-mono-num text-[11px] font-semibold uppercase tracking-wide text-slate-300">
        MONTO MÍNIMO: {units.toFixed(2)} U ({formatBs(montoBs)}) · {sonador.selecciones.length} SELECCIONES · {hasTrampaConflict ? 'REVISAR CONFLICTO TRAMPA' : 'CERO PARTIDOS TRAMPA'}
      </div>
    </div>
  )
}
