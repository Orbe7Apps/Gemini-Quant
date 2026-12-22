import React, { useState, useMemo } from 'react'
import { Calculator, PieChart, CheckCircle2, XCircle, HelpCircle, ChevronDown } from 'lucide-react'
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
  const [showHelp, setShowHelp] = useState(false)

  const unit = bankroll * 0.01

  const rows = useMemo(() => {
    if (modoExposicion === 'unico') {
      return [
        { label: 'Doble Segura · 2 Jugadas', u: 1.5, color: 'text-[#00C8FF]', dot: 'bg-[#00C8FF]' },
        { label: 'Combinada 1 · La Más Segura', u: 1.0, color: 'text-emerald-400', dot: 'bg-emerald-400' },
        { label: 'Combinada 2 · Mejor Pago', u: 0.5, color: 'text-amber-400', dot: 'bg-amber-400' },
        { label: 'Parley Soñador (tope estricto)', u: 0.25, color: 'text-purple-400', dot: 'bg-purple-400' },
        { label: 'Parley Combinado SGP (alto riesgo)', u: 0.1, color: 'text-rose-400', dot: 'bg-rose-400' },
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
      { label: 'Parley Combinado SGP (alto riesgo)', u: 0.1, color: 'text-rose-400', dot: 'bg-rose-400' },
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
    <div className="space-y-4">
      {/* Apartado desplegable de Ayuda / Guía rápida */}
      <section className="gq-card overflow-hidden rounded-[22px]">
        <button
          type="button"
          onClick={() => setShowHelp((v) => !v)}
          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-white/[0.03] sm:px-5"
          aria-expanded={showHelp}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/12 bg-white/[0.06] text-[#38BDF8]">
              <HelpCircle className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-bold text-white">
                ¿Cómo funciona Banca / +EV?
              </p>
              <p className="truncate text-[10.5px] text-slate-400">
                Guía rápida de unidades (U), modos y calculadora de valor
              </p>
            </div>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-1 text-[10.5px] font-semibold text-slate-300">
            {showHelp ? 'Ocultar' : 'Ver guía'}
            <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-300 ${showHelp ? 'rotate-180' : ''}`} />
          </span>
        </button>

        {showHelp && (
          <div className="gq-fade-up grid gap-2.5 border-t border-white/8 bg-black/15 p-4 text-[11.5px] leading-relaxed text-slate-300 sm:grid-cols-2 sm:p-5">
            <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-3">
              <p className="font-bold text-white">1. ¿Qué es el Bankroll y 1 U?</p>
              <p className="mt-1 text-slate-300/90">
                El <strong className="text-white">Bankroll</strong> es el monto total que reservas para apostar. <strong className="text-[#7DD3FC]">1 Unidad (1 U) = 1%</strong> de ese total (hoy <span className="font-mono-num font-semibold text-white">{formatBs(unit)}</span>). Usar unidades evita apostar de más en un solo juego.
              </p>
            </div>

            <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-3">
              <p className="font-bold text-white">2. ¿1 Deporte o Dividida?</p>
              <p className="mt-1 text-slate-300/90">
                Usa <strong className="text-white">1 Deporte (3.35 U)</strong> cuando solo vas a jugar Fútbol <em>o</em> solo NBA. Usa <strong className="text-white">Dividida (3.60 U)</strong> cuando juegas ambos deportes el mismo día para repartir mejor el riesgo.
              </p>
            </div>

            <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-3">
              <p className="font-bold text-white">3. Reparto por riesgo</p>
              <p className="mt-1 text-slate-300/90">
                La <strong className="text-[#7DD3FC]">Doble Segura</strong> lleva más peso porque exige mayor probabilidad. Las <strong className="text-emerald-300">Combinadas</strong> bajan progresivamente y el <strong className="text-purple-300">Soñador (0.25 U)</strong> y <strong className="text-rose-300">SGP (0.10 U)</strong> tienen tope estricto por ser alto riesgo.
              </p>
            </div>

            <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-3">
              <p className="font-bold text-white">4. Calculadora Vig y +EV</p>
              <p className="mt-1 text-slate-300/90">
                Escribe la cuota americana de tu jugada (<strong className="text-white">Lado A</strong>), la del rival (<strong className="text-white">Lado B</strong>) y la probabilidad real que proyecta tu análisis. El <strong className="text-amber-300">Vig</strong> es la comisión de la casa; si sale <strong className="text-emerald-300">+EV</strong>, la cuota paga mejor de lo que exige tu probabilidad.
              </p>
            </div>
          </div>
        )}
      </section>

      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        <section className="gq-card min-w-0 overflow-hidden rounded-[22px] p-4 sm:p-5">
          <div className="flex flex-col items-center gap-2.5 text-center sm:flex-row sm:items-center sm:justify-between sm:text-left">
            <div className="min-w-0">
              <h2 className="flex items-center justify-center gap-2 whitespace-nowrap text-base font-extrabold text-white sm:justify-start">
                <PieChart className="h-4.5 w-4.5 shrink-0 text-[#00C8FF]" />
                <span>Asignación de Bankroll</span>
              </h2>
              <p className="whitespace-nowrap text-xs text-slate-400">
                1 U = <span className="font-mono-num text-[#00C8FF] font-semibold">{formatBs(unit)}</span>
              </p>
            </div>

            <div className="inline-flex w-fit flex-nowrap self-center rounded-full border border-white/12 bg-white/5 p-1 backdrop-blur-xl sm:self-auto">
              <button
                onClick={() => onModoChange('unico')}
                className={`whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-semibold transition sm:text-xs ${
                  modoExposicion === 'unico'
                    ? 'bg-[#00C8FF]/22 text-[#7DD3FC] ring-1 ring-[#38BDF8]/35'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                1 Deporte (3.35 U)
              </button>
              <button
                onClick={() => onModoChange('dividida')}
                className={`whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-semibold transition sm:text-xs ${
                  modoExposicion === 'dividida'
                    ? 'bg-[#00C8FF]/22 text-[#7DD3FC] ring-1 ring-[#38BDF8]/35'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Dividida (3.60 U)
              </button>
            </div>
          </div>

          <div className="mt-4 divide-y divide-white/6 rounded-2xl border border-white/8 bg-black/20">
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
            <div className="flex items-center justify-between gap-2 bg-white/[0.05] px-3 py-3 text-xs font-bold sm:px-3.5 sm:text-sm">
              <span className="whitespace-nowrap text-white">Exposición Total Diaria</span>
              <div className="flex shrink-0 items-center gap-2 whitespace-nowrap font-mono-num sm:gap-3">
                <span className="text-[11px] text-[#00C8FF] sm:text-xs">{totalU.toFixed(2)} U</span>
                <span className="min-w-[4.5rem] text-right text-xs text-white sm:min-w-[5.25rem] sm:text-sm">
                  {formatBs(totalU * unit)}
                </span>
              </div>
            </div>
          </div>
        </section>

        <section className="gq-card min-w-0 overflow-hidden rounded-[22px] p-4 sm:p-5">
          <div className="flex flex-col items-center text-center sm:items-start sm:text-left">
            <h2 className="flex items-center justify-center gap-2 text-base font-extrabold text-white sm:justify-start">
              <Calculator className="h-4.5 w-4.5 shrink-0 text-[#00C8FF]" />
              <span>Calculadora Vig y Valor (+EV)</span>
            </h2>
            <p className="text-xs text-slate-400">
              Convierte cuotas americanas (+/-) a probabilidad implícita sin margen.
            </p>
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
                className="font-mono-num mt-1 w-full rounded-xl border border-white/12 bg-white/5 px-3 py-2 text-base font-bold text-white outline-none backdrop-blur-xl focus:border-[#38BDF8]"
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
                className="font-mono-num mt-1 w-full rounded-xl border border-white/12 bg-white/5 px-3 py-2 text-base font-bold text-white outline-none backdrop-blur-xl focus:border-[#38BDF8]"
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
                className="font-mono-num mt-1 w-full rounded-xl border border-white/12 bg-white/5 px-3 py-2 text-base font-bold text-white outline-none backdrop-blur-xl focus:border-[#38BDF8]"
              />
            </label>
          </div>

          {calc ? (
            <div className="mt-4 space-y-3">
              <div className="grid gap-2.5 sm:grid-cols-3">
                <div className="rounded-2xl border border-white/8 bg-black/20 p-3">
                  <p className="text-[10px] font-semibold uppercase text-slate-400">Implícita Lado A</p>
                  <p className="font-mono-num mt-0.5 text-lg font-extrabold text-white">
                    {formatPct(calc.impA)}
                  </p>
                  <p className="font-mono-num text-[10px] text-slate-500">
                    Dec: {calc.decA?.toFixed(2)}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/8 bg-black/20 p-3">
                  <p className="text-[10px] font-semibold uppercase text-slate-400">Margen (Vig)</p>
                  <p className="font-mono-num mt-0.5 text-lg font-extrabold text-amber-400">
                    {formatPct(calc.vig, 2)}
                  </p>
                  <p className="text-[10px] text-slate-500">Comisión de la casa</p>
                </div>
                <div className="rounded-2xl border border-white/8 bg-black/20 p-3">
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
    </div>
  )
}
