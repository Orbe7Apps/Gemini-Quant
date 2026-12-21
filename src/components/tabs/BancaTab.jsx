import React, { useState, useMemo } from 'react'
import { Calculator, PieChart, CheckCircle2, XCircle } from 'lucide-react'
import {
  americanToImplied,
  americanToDecimal,
  formatBs,
  formatPct,
} from '../../utils/format'

export function BancaTab({ bankroll, modoExposicion, onModoChange }) {
  const [cuotaA, setCuotaA] = useState('-110')
  const [cuotaB, setCuotaB] = useState('-110')
  const [probReal, setProbReal] = useState('56')

  const unit = bankroll * 0.01

  const rows = useMemo(() => {
    if (modoExposicion === 'unico') {
      return [
        { label: 'Doble Segura · 2 Jugadas', u: 1.5, color: 'text-[#00C8FF]', dot: 'bg-[#00C8FF]' },
        { label: 'Combinada 1 · La Más Segura', u: 1.0, color: 'text-emerald-400', dot: 'bg-emerald-400' },
        { label: 'Combinada 2 · Mejor Pago', u: 0.5, color: 'text-amber-400', dot: 'bg-amber-400' },
        { label: 'Parley Soñador (tope estricto)', u: 0.25, color: 'text-purple-400', dot: 'bg-purple-400' },
      ]
    }
    return [
      { label: 'Fútbol · Doble Segura', u: 1.0, color: 'text-[#00C8FF]', dot: 'bg-[#00C8FF]' },
      { label: 'Fútbol · Combinada 1', u: 0.5, color: 'text-emerald-400', dot: 'bg-emerald-400' },
      { label: 'Fútbol · Combinada 2', u: 0.25, color: 'text-amber-400', dot: 'bg-amber-400' },
      { label: 'NBA · Doble Segura', u: 0.75, color: 'text-[#00C8FF]', dot: 'bg-[#00C8FF]' },
      { label: 'NBA · Combinada 1', u: 0.5, color: 'text-emerald-400', dot: 'bg-emerald-400' },
      { label: 'NBA · Combinada 2', u: 0.25, color: 'text-amber-400', dot: 'bg-amber-400' },
      { label: 'Parley Soñador Multi-Deporte', u: 0.25, color: 'text-purple-400', dot: 'bg-purple-400' },
    ]
  }, [modoExposicion])

  const totalU = rows.reduce((s, r) => s + r.u, 0)

  const calc = useMemo(() => {
    const impA = americanToImplied(cuotaA)
    const impB = americanToImplied(cuotaB)
    const decA = americanToDecimal(cuotaA)
    const realPct = Number(probReal)

    if (!impA || !impB) return null
    const overround = impA + impB
    const vig = (overround - 1) * 100
    const fairA = (impA / overround) * 100
    const fairB = (impB / overround) * 100
    const ev =
      Number.isFinite(realPct) && decA
        ? ((realPct / 100) * decA - 1) * 100
        : null

    return {
      impA: impA * 100,
      impB: impB * 100,
      vig,
      fairA,
      fairB,
      ev,
      decA,
      isPosEV: ev !== null && ev > 0,
    }
  }, [cuotaA, cuotaB, probReal])

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="gq-card rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <PieChart className="h-5 w-5 shrink-0 text-[#00C8FF]" />
            <div className="min-w-0">
              <h2 className="whitespace-nowrap text-base font-extrabold text-white">
                Asignación de Bankroll
              </h2>
              <p className="whitespace-nowrap text-xs text-slate-400">
                1 U = <span className="font-mono-num text-[#00C8FF] font-semibold">{formatBs(unit)}</span>
              </p>
            </div>
          </div>

          <div className="inline-flex w-fit flex-nowrap rounded-xl border border-slate-700 bg-[#0A1624] p-1">
            <button
              onClick={() => onModoChange('unico')}
              className={`whitespace-nowrap rounded-lg px-2.5 py-1 text-[11px] font-semibold transition sm:text-xs ${
                modoExposicion === 'unico'
                  ? 'bg-[#00C8FF] text-[#0A1624]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              1 Deporte (3.25 U)
            </button>
            <button
              onClick={() => onModoChange('dividida')}
              className={`whitespace-nowrap rounded-lg px-2.5 py-1 text-[11px] font-semibold transition sm:text-xs ${
                modoExposicion === 'dividida'
                  ? 'bg-[#00C8FF] text-[#0A1624]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Dividida (3.50 U)
            </button>
          </div>
        </div>

        <div className="mt-4 divide-y divide-slate-800/80 rounded-xl border border-slate-800 bg-[#0A1624]/60">
          {rows.map((r) => (
            <div key={r.label} className="flex items-center justify-between gap-2 px-3 py-2.5 text-xs sm:px-3.5 sm:text-sm">
              <div className="flex min-w-0 items-center gap-2">
                <span className={`h-2 w-2 shrink-0 rounded-full sm:h-2.5 sm:w-2.5 ${r.dot}`} />
                <span className="truncate whitespace-nowrap text-slate-200">{r.label}</span>
              </div>
              <div className="flex shrink-0 items-center gap-2 whitespace-nowrap font-mono-num sm:gap-3">
                <span className={`text-[11px] font-bold sm:text-xs ${r.color}`}>{r.u.toFixed(2)} U</span>
                <span className="min-w-[4.5rem] text-right text-[11px] font-bold text-white sm:min-w-[5.25rem] sm:text-xs">
                  {formatBs(r.u * unit)}
                </span>
              </div>
            </div>
          ))}
          <div className="flex items-center justify-between gap-2 bg-[#0E1F33]/80 px-3 py-3 text-xs font-bold sm:px-3.5 sm:text-sm">
            <span className="whitespace-nowrap text-white">Exposición Total Diaria</span>
            <div className="flex shrink-0 items-center gap-2 whitespace-nowrap font-mono-num sm:gap-3">
              <span className="text-[11px] text-[#00C8FF] sm:text-xs">{totalU.toFixed(2)} U</span>
              <span className="min-w-[4.5rem] text-right text-xs text-white sm:min-w-[5.25rem] sm:text-sm">
                {formatBs(totalU * unit)}
              </span>
            </div>
          </div>
        </div>

        <p className="mt-3 text-[11px] text-slate-400">
          Cambiar el modo aquí también ajusta automáticamente las unidades mostradas en las pestañas{' '}
          <strong className="text-slate-200">Fútbol Europeo</strong> y{' '}
          <strong className="text-slate-200">NBA</strong>.
        </p>
      </section>

      <section className="gq-card rounded-2xl p-5">
        <div className="flex items-center gap-2">
          <Calculator className="h-5 w-5 text-[#00C8FF]" />
          <div>
            <h2 className="text-base font-extrabold text-white">
              Calculadora Vig y Valor Esperado (+EV)
            </h2>
            <p className="text-xs text-slate-400">
              Convierte cuotas americanas (+/-) a probabilidad implícita y elimina el margen.
            </p>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <label className="block">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Lado A (Tu jugada)
            </span>
            <input
              type="text"
              value={cuotaA}
              onChange={(e) => setCuotaA(e.target.value)}
              placeholder="-110 o +150"
              className="font-mono-num mt-1 w-full rounded-xl border border-slate-700 bg-[#0A1624] px-3 py-2 text-sm font-bold text-white outline-none focus:border-[#00C8FF]"
            />
          </label>

          <label className="block">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Lado B (Rival)
            </span>
            <input
              type="text"
              value={cuotaB}
              onChange={(e) => setCuotaB(e.target.value)}
              placeholder="-110 o -170"
              className="font-mono-num mt-1 w-full rounded-xl border border-slate-700 bg-[#0A1624] px-3 py-2 text-sm font-bold text-white outline-none focus:border-[#00C8FF]"
            />
          </label>

          <label className="block">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Tu Prob. Real (%)
            </span>
            <input
              type="number"
              min="1"
              max="99"
              step="0.5"
              value={probReal}
              onChange={(e) => setProbReal(e.target.value)}
              className="font-mono-num mt-1 w-full rounded-xl border border-slate-700 bg-[#0A1624] px-3 py-2 text-sm font-bold text-white outline-none focus:border-[#00C8FF]"
            />
          </label>
        </div>

        {calc ? (
          <div className="mt-4 space-y-3">
            <div className="grid gap-2.5 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-800 bg-[#0A1624]/70 p-3">
                <p className="text-[10px] font-semibold uppercase text-slate-400">Implícita Lado A</p>
                <p className="font-mono-num mt-0.5 text-lg font-extrabold text-white">
                  {formatPct(calc.impA)}
                </p>
                <p className="font-mono-num text-[10px] text-slate-500">
                  Dec: {calc.decA?.toFixed(2)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#0A1624]/70 p-3">
                <p className="text-[10px] font-semibold uppercase text-slate-400">Margen (Vig)</p>
                <p className="font-mono-num mt-0.5 text-lg font-extrabold text-amber-400">
                  {formatPct(calc.vig, 2)}
                </p>
                <p className="text-[10px] text-slate-500">Comisión de la casa</p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#0A1624]/70 p-3">
                <p className="text-[10px] font-semibold uppercase text-slate-400">Prob. Justa A / B</p>
                <p className="font-mono-num mt-0.5 text-sm font-extrabold text-[#00C8FF]">
                  {formatPct(calc.fairA)} / {formatPct(calc.fairB)}
                </p>
                <p className="text-[10px] text-slate-500">Sin Vig</p>
              </div>
            </div>

            {calc.ev !== null && (
              <div
                className={`flex items-center justify-between rounded-xl border px-4 py-3 ${
                  calc.isPosEV
                    ? 'border-[#16A34A]/50 bg-[#16A34A]/15'
                    : 'border-[#F43F5E]/50 bg-[#F43F5E]/15'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  {calc.isPosEV ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                  ) : (
                    <XCircle className="h-5 w-5 text-rose-400" />
                  )}
                  <div>
                    <p
                      className={`text-sm font-bold ${
                        calc.isPosEV ? 'text-emerald-300' : 'text-rose-300'
                      }`}
                    >
                      {calc.isPosEV ? 'Valor Esperado Positivo (+EV)' : 'Sin Valor (-EV)'}
                    </p>
                    <p className="text-[11px] text-slate-300">
                      {calc.isPosEV
                        ? 'Tu probabilidad real supera a la implícita de la línea.'
                        : 'La cuota exige una probabilidad mayor que tu proyección.'}
                    </p>
                  </div>
                </div>
                <span
                  className={`font-mono-num text-xl font-extrabold ${
                    calc.isPosEV ? 'text-emerald-300' : 'text-rose-300'
                  }`}
                >
                  {calc.ev > 0 ? '+' : ''}
                  {calc.ev.toFixed(2)}%
                </span>
              </div>
            )}
          </div>
        ) : (
          <p className="mt-4 rounded-xl border border-slate-800 bg-[#0A1624]/60 p-3 text-xs text-slate-400">
            Ingresa cuotas americanas válidas (distintas de 0), por ejemplo <code className="text-[#00C8FF]">-115</code> y <code className="text-[#00C8FF]">-105</code>.
          </p>
        )}
      </section>
    </div>
  )
}
